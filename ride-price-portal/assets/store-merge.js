"use strict";
/** @typedef {{ kind: "value" | "scan" | "record" | "field", path: string[], before: string | undefined, after: string | undefined, n: number }} RidePriceChange */
const RIDE_PRICE_MERGE = (function () {
  const UNSAFE = new Set(["__proto__", "constructor", "prototype"]);
  /** @param {unknown} v @returns {v is Record<string, unknown>} */
  const isMap = v => v !== null && typeof v === "object" && !Array.isArray(v);
  /** @param {unknown} v @returns {v is Record<string, unknown>[]} */
  const isRecords = v => Array.isArray(v) && v.every(x => isMap(x) && typeof x.id === "string" && x.id !== "") && new Set(v.map(x => x.id)).size === v.length;
  /** @param {unknown} v */
  const recordsOrAbsent = v => v === undefined || isRecords(v);
  /** @param {unknown} o @param {string} key */
  const own = (o, key) => isMap(o) && Object.hasOwn(o, key) ? o[key] : undefined;

  /** @param {unknown} base @param {unknown} mine @param {unknown} theirs @param {boolean} scan */
  function pick(base, mine, theirs, scan) {
    const m = JSON.stringify(mine), t = JSON.stringify(theirs);
    if (m === t) return mine;
    const b = JSON.stringify(base);
    if (m === b) return theirs;
    if (scan && t !== b) throw Object.assign(new Error("This scan changed in another tab. Reload before saving again."), { name: "DraftConflictError" });
    return mine;
  }
  /** @param {unknown} base @param {unknown} mine @param {unknown} theirs */
  const keep = (base, mine, theirs) => pick(base, mine, theirs, false);
  /** @param {unknown} base @param {unknown} mine @param {unknown} theirs */
  const scan = (base, mine, theirs) => pick(base, mine, theirs, true);

  /**
   * @param {unknown} base @param {unknown} mine @param {unknown} theirs
   * @param {(base: unknown, mine: unknown, theirs: unknown, key: string) => unknown} merge
   */
  function byKey(base, mine, theirs, merge) {
    /** @type {Record<string, unknown>} */
    const out = {};
    for (const key of new Set([mine, theirs, base].flatMap(o => isMap(o) ? Object.keys(o) : []))) {
      if (UNSAFE.has(key)) continue;
      const value = merge(own(base, key), own(mine, key), own(theirs, key), key);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  /** @param {Record<string, unknown>} record */
  const ownKeysOnly = record => byKey(record, record, record, keep);

  /** @param {unknown} base @param {unknown} mine @param {unknown} theirs @param {boolean} reset */
  function records(base, mine, theirs, reset) {
    /** @param {unknown} list */
    const index = list => new Map(isRecords(list) ? list.map(r => [r.id, r]) : []);
    const was = index(base), held = index(mine), now = index(theirs);
    const out = [];
    for (const id of new Set([...held.keys(), ...now.keys()])) {
      const b = was.get(id), m = held.get(id), t = now.get(id);
      if (reset && b && !t) continue;
      const whole = m && t ? m : keep(b, m, t);
      if (isMap(whole)) out.push(m && t ? byKey(b, m, t, keep) : ownKeysOnly(whole));
    }
    return out;
  }

  /** @param {unknown} base @param {unknown} mine @param {unknown} theirs @param {string} key @param {boolean} reset */
  function field(base, mine, theirs, key, reset) {
    if (key === "licenseDrafts" && (isMap(mine) || isMap(theirs))) return byKey(base, mine, theirs, scan);
    if (recordsOrAbsent(mine) && recordsOrAbsent(theirs) && (mine || theirs)) return records(base, mine, theirs, reset);
    return keep(base, mine, theirs);
  }

  /** @param {unknown} base @param {unknown} mine @param {unknown} theirs @param {boolean} [reset] */
  const mergeStore = (base, mine, theirs, reset = false) => byKey(base, mine, isMap(theirs) ? theirs : base, (b, m, t, key) => field(b, m, t, key, reset));

  const TAB = /^[0-9a-f]{32}$/;
  /** @param {unknown} v @returns {v is number} */
  const whole = v => Number.isSafeInteger(v) && Number(v) >= 0;
  /** @param {unknown} v @returns {string | undefined} */
  const text = v => JSON.stringify(v);
  /** @param {string | undefined} t @returns {string | undefined} */
  function seal(t) {
    if (t === undefined) return t;
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
    return t.length + ":" + (h >>> 0).toString(36);
  }
  /** @param {unknown[]} objects */
  const keysOf = (...objects) => [...new Set(objects.flatMap(o => isMap(o) ? Object.keys(o) : []))].filter(k => !UNSAFE.has(k));
  /** @param {unknown} list @param {string} id */
  const recordIn = (list, id) => isRecords(list) ? list.find(r => r.id === id) : undefined;

  /** @param {unknown} record @returns {{ data: any, epoch: number | null, clock: Record<string, number> }} */
  function stamps(record) {
    if (!isMap(record)) return { data: record, epoch: null, clock: {} };
    const { epoch, clock, ...data } = record;
    /** @type {Record<string, number>} */
    const seen = {};
    for (const id of keysOf(clock)) { const n = own(clock, id); if (TAB.test(id) && whole(n)) seen[id] = n; }
    return { data, epoch: whole(epoch) ? epoch : null, clock: seen };
  }

  /** @param {unknown} onto @param {unknown} next @param {number} n @returns {RidePriceChange[]} */
  function changes(onto, next, n) {
    /** @type {RidePriceChange[]} */
    const out = [];
    /** @param {RidePriceChange["kind"]} kind @param {string[]} path @param {unknown} a @param {unknown} b */
    const add = (kind, path, a, b) => { if (text(a) !== text(b)) out.push({ kind, path, before: seal(text(a)), after: text(b), n }); };
    for (const top of keysOf(onto, next)) {
      const a = own(onto, top), b = own(next, top);
      if (top === "licenseDrafts" && (isMap(a) || isMap(b))) for (const key of keysOf(a, b)) add("scan", [top, key], own(a, key), own(b, key));
      else if (recordsOrAbsent(a) && recordsOrAbsent(b) && (a || b)) {
        for (const id of new Set([a, b].flatMap(list => isRecords(list) ? list.map(r => String(r.id)) : []))) {
          const x = recordIn(a, id), y = recordIn(b, id);
          if (x && y) for (const f of keysOf(x, y)) add("field", [top, id, f], own(x, f), own(y, f));
          else add("record", [top, id], x, y);
        }
      } else add("value", [top], a, b);
    }
    return out;
  }

  /** @param {unknown} rec @param {RidePriceChange} c */
  function read(rec, c) {
    const [top, key, field] = c.path, at = own(rec, top);
    if (c.kind === "value") return at;
    if (c.kind === "scan") return own(at, key);
    const record = recordIn(at, key);
    return c.kind === "record" ? record : own(record, field);
  }
  /** @param {Record<string, unknown>} rec @param {RidePriceChange} c @param {unknown} value */
  function put(rec, c, value) {
    const [top, key, field] = c.path;
    /** @param {Record<string, unknown>} o @param {string} k */
    const set = (o, k) => { if (value === undefined) delete o[k]; else o[k] = value; };
    if (c.kind === "value") return set(rec, top);
    if (c.kind === "scan") { const scans = isMap(rec[top]) ? rec[top] : (rec[top] = {}); return set(scans, key); }
    const list = isRecords(rec[top]) ? rec[top] : (rec[top] = []), at = list.findIndex(r => r.id === key);
    if (c.kind === "field") { if (at >= 0) set(list[at], field); return; }
    if (at >= 0) list.splice(at, 1);
    if (isMap(value)) list.push(value);
  }
  /** @param {RidePriceChange} c @param {string | undefined} a @param {string | undefined} b */
  const same = (c, a, b) => c.kind === "record" ? (a === undefined) === (b === undefined) : a === b;
  /** @param {RidePriceChange} c */
  const where = c => c.kind + text(c.path);

  /**
   * @param {RidePriceChange[]} list @param {unknown} record @param {Record<string, number>} clock @param {string} tab
   * @returns {{ record: unknown, keep: RidePriceChange[], told: RidePriceChange[], back: boolean }}
   */
  function walk(list, record, clock, tab) {
    if (!isMap(record)) return { record: null, keep: list, told: [], back: false };
    const reached = Object.hasOwn(clock, tab) ? clock[tab] : -1;
    /** @type {RidePriceChange[]} */
    let keep = [];
    /** @type {RidePriceChange[]} */
    const told = [];
    const last = new Map(list.map((c, i) => [where(c), i]));
    let rec = record, back = false;
    list.forEach((c, i) => {
      const at = where(c), cur = text(read(rec, c)), settle = () => { keep = keep.filter(x => where(x) !== at); };
      if (last.get(at) !== i || same(c, cur, c.after)) { keep.push(c); return; }
      if (reached >= c.n) { settle(); return; }
      const first = list.find(x => where(x) === at && reached < x.n) || c;
      const gone = c.kind === "field" && !recordIn(own(rec, c.path[0]), c.path[1]) && !list.some((x, j) => j > i && x.kind === "record" && text(x.path) === text(c.path.slice(0, 2)));
      if (gone || !same(c, seal(cur), first.before)) { told.push(c); settle(); return; }
      if (!back) rec = JSON.parse(JSON.stringify(rec));
      put(rec, c, c.after === undefined ? undefined : JSON.parse(c.after));
      keep.push(c); back = true;
    });
    return { record: rec, keep, told, back };
  }
  /** @param {RidePriceChange[]} keep @param {RidePriceChange[]} made */
  const relist = (keep, made) => keep.map(c => made.some(m => where(m) === where(c)) ? { ...c, after: undefined } : c).concat(made);

  return Object.freeze({ mergeStore, stamps, changes, walk, relist });
})();
