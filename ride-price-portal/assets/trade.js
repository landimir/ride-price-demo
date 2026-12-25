"use strict";
const RIDE_PRICE_TRADE = (function () {
  const APPRAISAL_YEAR = 2026;
  const YEAR_MIN = 1981, YEAR_MAX = APPRAISAL_YEAR;
  const inWindow = (y) => y >= YEAR_MIN && y <= YEAR_MAX;
  const descYear = (desc) => {
    const m = String(desc || "").match(/^\s*((?:19|20)\d{2})\b/);
    const y = m ? +m[1] : 0;
    return inWindow(y) ? y : null;
  };
  function payoffExpired(iso) {
    if (!iso) return false;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const d = new Date(iso + "T00:00:00");
    return !isNaN(d.getTime()) && d < t;
  }
  function tradePayoffGap(o) {
    if (!o || o.lienOnTitle !== true || o.paidOff !== false) return null;
    if (o.payoffReceived === false) return "Lien on the title and the vehicle is not paid off — no valid payoff on file";
    if (o.payoffReceived !== true) return "Lien on the title and the vehicle is not paid off — not recorded whether a valid payoff was received";
    if (!o.payoffGoodThrough) return "Payoff on file with no good-through date";
    if (payoffExpired(o.payoffGoodThrough)) return "Payoff expired " + dateUS(o.payoffGoodThrough) + " — a fresh payoff is needed";
    return null;
  }
  function tradeOwnershipGaps(deal) {
    if (!deal.trade || !deal.trade.has) return [];
    const o = ownOf(deal), gaps = [];
    if (o.titleInHand === false) {
      if (o.duplicateStarted === true) gaps.push("Trade title not in hand — duplicate title process started, still outstanding");
      else if (o.duplicateStarted === false) gaps.push("Trade title not in hand, and the duplicate title process has not been started");
      else gaps.push("Trade title not in hand — not recorded whether the duplicate title process has been started");
    } else if (o.titleInHand !== true) {
      gaps.push("Not recorded whether the trade title is in hand");
    }
    if (o.lienOnTitle === true) {
      if (o.paidOff === true) {
        if (o.lienReleaseReceived === false) gaps.push("Lien on the title and the vehicle is paid off — no lien release on file");
        else if (o.lienReleaseReceived !== true) gaps.push("Lien on the title and the vehicle is paid off — not recorded whether a lien release was received");
      } else if (o.paidOff === false) {
        const p = tradePayoffGap(o);
        if (p) gaps.push(p);
      } else {
        gaps.push("Lien on the title — not recorded whether the vehicle is paid off");
      }
    } else if (o.lienOnTitle !== false) {
      gaps.push("Not recorded whether the title shows a lienholder");
    }
    if (o.isTitledOwner === false) {
      if (o.authorizationReceived === false) gaps.push("The person trading is not the titled owner — no trade authorization or power of attorney on file");
      else if (o.authorizationReceived !== true) gaps.push("The person trading is not the titled owner — not recorded whether trade authorization or power of attorney was received");
    } else if (o.isTitledOwner !== true) {
      gaps.push("Not recorded whether the person trading is the titled owner");
    }
    return gaps;
  }
  function signedTradeMove(d, next) {
    const bp = d && d.basePayment;
    if (!(bp && bp.signedAt) || (d.forms && d.forms.finalized)) return null;
    const v = Store.vehicle(d.stock); if (!v) return null;
    const t = d.trade || {}, cents = (x) => Math.round((x || 0) * 100);
    const value = "value" in next ? next.value : t.value, payoff = "payoff" in next ? next.payoff : t.payoff;
    if (cents(value) === cents(t.value) && cents(payoff) === cents(t.payoff)) return null;
    const after = Object.assign({}, d, { trade: Object.assign({}, t, { value, payoff }) });
    return { signed: dealFigure(d, bp.snapshot || RIDE_PRICE_CALC.calc(d, v)), now: dealFigure(d, RIDE_PRICE_CALC.calc(after, v)),
      unit: d.dealType === "cash" || d.dealType === "onepay" ? "" : " / mo" };
  }
  function stampPayoff(o) { o.payoffBy = roleName(); o.payoffAt = new Date().toISOString(); delete o.payoffSource; }
  function tradeView({ id, sheet }) {
    if (sheet) history.replaceState(null, "", "#/trade/" + id);
    const deal = Store.deal(id); if (!deal) return redirect("#/deals");
    const c = Store.customer(deal.customerId);
    const v = deal.stock ? Store.vehicle(deal.stock) : null;
    const jkc = jacketCounts(deal);
    const custName = buyerName(deal, c);
    const contextRow = () => `<div class="rp-filter" id="tvContext">
      <button type="button" class="ch-hit" id="tvDeal"><b>${esc(custName)}</b> &middot; ${v ? esc(vehicleName(v)) : "Trade-in"}</button>
      <a class="rp-filter__control ch-hit" id="tvJacket" href="#/jacket/${esc(deal.id)}" aria-label="Deal Jacket — ${esc(jacketChipText(deal))} required documents complete${jkc.missing ? `, ${esc(jkc.missing)} still outstanding` : ""}">${rpIconGlyph("folder")}<b>${esc(jacketChipText(deal))}</b></a>
    </div>`;
    const setGood = (o, typed) => {
      if (RIDE_PRICE_FINISHED.isFinished(deal)) return;
      const next = typed.trim() ? dateISO(typed.trim()) : "";
      if (next !== (o.payoffGoodThrough || "")) { o.payoffGoodThrough = next; stampPayoff(o); }
    };
    const flushDate = () => {
      const g = $("#oGood"); if (!g) return;
      const o = deal.trade.ownership; if (!o) return;
      setGood(o, g.value);
      Store.save();
    };
    const sheets = chSheetOpener("tvScrim", "tvSheet", flushDate);
    const teardown = () => { sheets.close(); window.removeEventListener("hashchange", teardown); };
    window.addEventListener("hashchange", teardown);
    function openQuestions() {
      const o = ownOf(deal); let n = 0;
      const un = (x) => x !== true && x !== false;
      if (un(o.titleInHand)) n++;
      if (o.titleInHand === false && un(o.duplicateStarted)) n++;
      if (un(o.lienOnTitle)) n++;
      if (o.lienOnTitle === true) {
        if (un(o.paidOff)) n++;
        if (o.paidOff === true && un(o.lienReleaseReceived)) n++;
        if (o.paidOff === false && un(o.payoffReceived)) n++;
      }
      if (un(o.isTitledOwner)) n++;
      if (o.isTitledOwner === false && un(o.authorizationReceived)) n++;
      return n;
    }
    const heroCard = () => {
      const equity = (deal.trade.value || 0) - (deal.trade.payoff || 0);
      return `<div class="rp-value" id="tvValue">
        <div class="rp-value__eyebrow">Evaluated trade value</div>
        <div class="rp-value__amount">${esc(money0(deal.trade.value || 0))}</div>
        <div class="rp-value__sub">Payoff ${esc(money0(deal.trade.payoff || 0))} &middot; ${equity >= 0 ? "positive" : "negative"} equity ${esc(money0(Math.abs(equity)))}</div>
      </div>`;
    };
    const shown = (key) => { const v = fld(key); return v == null || v === "" ? "" : v; };
    const yearBoxAttrs = () => {
      const rec = shown("year"), der = String(descYear(fld("desc")) || "");
      return rec === "" || String(rec) === der
        ? `value="${esc(der)}" data-derived="${esc(der)}"`
        : `value="${esc(rec)}"`;
    };
    const yearRecorded = () => {
      const el = $("#tYear");
      return el ? (el.value === el.dataset.derived ? "" : el.value) : shown("year");
    };
    const formCard = () => `<section class="rp-card" aria-label="Trade vehicle">
      ${fld("desc") ? `<div class="rp-eyebrow">Trade vehicle</div>` : ""}
      <div class="rp-card__title" role="heading" aria-level="2">${esc(fld("desc") || "Trade vehicle")}</div>
      <div class="rp-field"><label class="rp-field__label" for="tDesc">Vehicle (year make model)</label>
        <input type="text" class="rp-field__input" id="tDesc" value="${esc(fld("desc") || "")}"></div>
      <div class="rp-field"><label class="rp-field__label" for="tVin">VIN <span id="tVinHint"></span></label>
        <input type="text" class="rp-field__input" id="tVin" value="${esc(fld("vin") || "")}" placeholder="17 characters" maxlength="17" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
      <div class="rp-field"><label class="rp-field__label" for="tYear">Model year</label>
        <input type="number" class="rp-field__input" id="tYear" ${yearBoxAttrs()} placeholder="YYYY" min="${esc(YEAR_MIN)}" max="${esc(YEAR_MAX)}"></div>
      <div class="rp-field"><label class="rp-field__label" for="tMiles">Mileage</label>
        <input type="number" class="rp-field__input" id="tMiles" value="${esc(shown("miles"))}" placeholder="Odometer" min="0"></div>
      <div class="rp-field"><label class="rp-field__label" for="tPayoff">Payoff amount (if financed)</label>
        <input type="number" class="rp-field__input" id="tPayoff" value="${esc(shown("payoff"))}" step="100" min="0"></div>
      <div class="rp-field"><span class="rp-field__label" id="tCondLabel">Condition</span>
        <div class="rp-pkg" id="tCond" role="group" aria-labelledby="tCondLabel">${["Excellent", "Good", "Fair", "Rough"].map(x =>
          `<button type="button" data-cond="${x}" class="rp-pkg__item ch-hit${(fld("condition") || "Good") === x ? " rp-pkg__item--on" : ""}" aria-pressed="${(fld("condition") || "Good") === x}">${x}</button>`).join("")}</div>
      </div>
      ${deal.trade.has && deal.trade.value && !editing ? heroCard() : ""}
    </section>`;
    let editing = false;
    let draft = null;
    const stateOf = () => !deal.trade.has || !deal.trade.value || editing ? "details"
      : deal.trade.ownershipReviewedAt ? "result" : "value";
    const fld = (key) => draft && draft[key] != null ? draft[key] : deal.trade[key];
    const dockOf = (label, state, btn) => `<div class="rp-signoff" id="tvDock"><div><div class="rp-signoff__label">${label}</div><div class="rp-signoff__state">${state}</div></div>${btn}</div>`;
    const evalDock = () => dockOf("Trade", esc(shortTrade()), `<button type="button" class="rp-signoff__btn rp-signoff__btn--on" id="evalDock">Run evaluation</button>`);
    function render() {
      const st = stateOf();
      renderChrome("Trade-In Evaluation", "", "");
      document.body.dataset.canvas = "kit";
      document.body.dataset.screen = "trade";
      const gaps = tradeOwnershipGaps(deal);
      const openQ = openQuestions();
      const forms = requiredTradeForms(deal)
        .map(fid => (RIDE_PRICE_DATA.dealForms.find(f => f.id === fid) || {}).label).filter(Boolean);
      const head = (ok, title, sub, statusText) => `<div class="rp-card__head">
            <span class="rp-tile ${ok ? "rp-tile--ok" : "rp-tile--warn"}">${ok ? rpGlyph("check") : rpIconGlyph("alert")}</span>
            <span class="rp-row__body"><span class="rp-row__title">${title}</span>${sub ? `<span class="rp-row__sub">${sub}</span>` : ""}</span>
            <span class="rp-status ${ok ? "rp-status--positive" : "rp-status--warn"}">${statusText}</span>
          </div>`;
      let body, dock;
      if (st === "details") {
        body = formCard();
        dock = evalDock();
      } else if (st === "value") {
        body = formCard() + `
        <section class="rp-card" aria-label="Proof of ownership">
          <div class="rp-card__title" role="heading" aria-level="2">Proof of ownership</div>
          ${head(false, `${esc(openQ)} ownership answer${openQ === 1 ? "" : "s"} needed`, "Only relevant follow-ups will be shown.", "Review")}
          <button type="button" class="rp-link" id="ownBtn">Review ownership</button>
        </section>`;
        dock = dockOf("Evaluated value", esc(money0(deal.trade.value)), `<button type="button" class="rp-signoff__btn rp-signoff__btn--on" id="ownDock">Review ownership</button>`);
      } else {
        const done = gaps.length === 0;
        const own = ownOf(deal), payoffGap = tradePayoffGap(own), leadGaps = gaps.filter(g => g !== payoffGap);
        const payoffWhat = !payoffGap ? "" : own.payoffReceived === false ? "No valid payoff on file" : own.payoffReceived !== true ? "Payoff not recorded"
          : !own.payoffGoodThrough ? "Payoff has no good-through date" : "Payoff expired " + dateUS(own.payoffGoodThrough);
        const title = done ? "Ownership review complete" : leadGaps.length ? `${esc(leadGaps.length)} item${leadGaps.length === 1 ? "" : "s"} for Team Lead` : esc(payoffWhat);
        const src = own.payoffSource && own.payoffSource.kind === "statement" ? own.payoffSource : null;
        const sub = done ? (src ? `From payoff statement · ${src.lender} · good through ${dateUS(own.payoffGoodThrough)}` : "No unanswered ownership items.")
          : leadGaps.length ? "Advisor can continue." : "";
        const list = (items, id) => `<ul class="rp-gaps"${id ? ` id="${id}"` : ""}>${items.map(g => `<li>${esc(g)}</li>`).join("")}</ul>`;
        body = heroCard() + `
        <section class="rp-card" aria-label="Ownership review">
          <div class="rp-card__title" role="heading" aria-level="2">Ownership review</div>
          ${head(done, title, sub, done ? "Complete" : leadGaps.length ? "Sign-off" : "Update")}
          ${leadGaps.length ? list(leadGaps) : ""}
          ${payoffGap && leadGaps.length ? `<p class="rp-fine" id="tvPayoffLabel">Payoff to update</p>${list([payoffWhat], "tvPayoffGap")}` : ""}
          ${forms.length ? `<p class="rp-fine">Required paperwork: <b>${forms.map(esc).join(", ")}</b> — selected and locked on the deal forms step.</p>` : ""}
          <button type="button" class="rp-link" id="ownEdit"${!done && payoffGap && !leadGaps.length ? " data-payoff" : ""}>${done ? "View answers" : payoffGap && !leadGaps.length ? "Update the payoff" : "Edit ownership answers"}</button>
        </section>
        <button type="button" class="rp-link" id="apprEdit">Edit appraisal</button>`;
        dock = dockOf("Trade saved", esc(money0(deal.trade.value)), `<a class="rp-signoff__btn rp-signoff__btn--on" id="toDesk2" href="#/desk/${esc(deal.id)}">Calculate payment</a>`);
      }
      view().innerHTML = chShell({ template: "task", title: custName, closeId: "tvBack", closeLabel: "Close trade-in", cls: "rp-screen--gate" }, `
          <div class="rp-eyebrow">Trade-in</div>
          <h1 class="rp-title">${st === "details" ? "Evaluate the trade" : st === "value" ? "Trade value" : "Trade ready"}</h1>
          ${contextRow()}
          ${body}`, dock, { scrim: "tvScrim", sheet: "tvSheet" });
      chFitDock(".rp-signoff");
      $("#tvBack").onclick = () => history.back();
      $("#tvDeal").onclick = dealSheet;
      if (st !== "result") wireForm();
      const ob = $("#ownBtn"); if (ob) ob.onclick = ownershipSheet;
      const od = $("#ownDock"); if (od) od.onclick = ownershipSheet;
      const oe = $("#ownEdit"); if (oe) oe.onclick = oe.hasAttribute("data-payoff") ? payoffChoice : ownershipSheet;
      const ed = $("#evalDock"); if (ed) ed.onclick = runEval;
      const ae = $("#apprEdit"); if (ae) ae.onclick = () => { editing = true; render(); };
      const td = $("#toDesk2");
      if (td) td.onclick = () => { if (["vehicle", "testdrive"].includes(deal.stage)) { deal.stage = "desking"; Store.save(); } };
    }
    function shortTrade() {
      const d = ($("#tDesc") ? $("#tDesc").value : deal.trade.desc) || "";
      const parts = d.trim().split(/\s+/);
      return parts.length >= 2 ? `${parts[0]} ${parts[parts.length - 1]}` : (d || "Not entered");
    }
    function markStale() {
      editing = true;
      draft = {
        desc: ($("#tDesc") || {}).value, vin: ($("#tVin") || {}).value,
        year: yearRecorded(), miles: ($("#tMiles") || {}).value,
        payoff: ($("#tPayoff") || {}).value,
        condition: ($("#tCond .rp-pkg__item--on") || { dataset: {} }).dataset.cond,
      };
      const hero = $(".rp-card .rp-value");
      if (hero) hero.remove();
      const dock = $("#tvDock");
      if (dock && !$("#evalDock")) {
        dock.outerHTML = evalDock();
        $("#evalDock").onclick = runEval;
      }
    }
    function wireForm() {
      const vinHint = () => {
        const n = $("#tVin").value.length;
        $("#tVinHint").textContent = n === 0 || n === 17 ? "" : `(${n} of 17)`;
      };
      $("#tVin").oninput = () => {
        const el = $("#tVin");
        el.value = el.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
        vinHint();
      };
      vinHint();
      $$("#tCond button").forEach(b => b.onclick = () => {
        $$("#tCond button").forEach(x => { x.classList.toggle("rp-pkg__item--on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        markStale();
      });
      ["tDesc", "tVin", "tYear", "tMiles", "tPayoff"].forEach(fid => {
        const el = $("#" + fid); if (el) el.addEventListener("input", markStale);
      });
      const td2 = $("#tDesc");
      if (td2) td2.addEventListener("input", () => {
        const dm = $("#tvDock .rp-signoff__state");
        if (dm) dm.textContent = shortTrade();
        const y = $("#tYear");
        if (y && (y.value === y.dataset.derived || y.value === "")) {
          y.dataset.derived = String(descYear(td2.value) || ""); y.value = y.dataset.derived;
        }
      });
    }
    function runEval(ev, confirmed) {
      const typed = parseInt(yearRecorded(), 10);
      const year = typed || descYear($("#tDesc").value);
      const miles = Math.round(parseFloat($("#tMiles").value));
      const yearAbsent = !year && isNaN(typed);
      const need = [yearAbsent && "model year", !(isFinite(miles) && miles >= 0) && "mileage"].filter(Boolean);
      if (need.length) {
        toast(`Add the ${need.join(" and ")} — the evaluation is calculated from ${need.length > 1 ? "them" : "it"}`);
        (yearAbsent ? $("#tYear") : $("#tMiles")).focus();
        return;
      }
      if (!inWindow(year) || (!isNaN(typed) && !inWindow(typed))) {
        toast(`Check the model year — the evaluation only appraises ${YEAR_MIN} to ${YEAR_MAX}`);
        $("#tYear").focus();
        return;
      }
      const condBtn = $("#tCond .rp-pkg__item--on");
      const cond = condBtn ? condBtn.dataset.cond : "Good";
      const factor = { Excellent: 1.06, Good: 1.0, Fair: 0.9, Rough: 0.78 }[cond] || 1;
      const base = Math.max(1500, 30000 - (APPRAISAL_YEAR - year) * 2100 - miles * 0.055);
      const pricedBy = `${year}|${miles}|${cond}`;
      const was = deal.trade || {};
      const wasPricedBy = was.pricedBy || (was.has && was.value > 0 ? `${was.year || descYear(was.desc)}|${was.miles}|${was.condition || "Good"}` : "");
      const value = wasPricedBy === pricedBy && was.value > 0 ? was.value : Math.round(base * factor / 50) * 50;
      const payoffTyped = $("#tPayoff").value;
      const payoffNum = payoffTyped === "" ? 0 : parseFloat(payoffTyped);
      if (!(isFinite(payoffNum) && payoffNum >= 0)) {
        toast("Check the payoff — a payoff cannot be negative");
        $("#tPayoff").focus(); return;
      }
      const mv = confirmed === true ? null : signedTradeMove(deal, { value, payoff: payoffNum });
      if (mv) return signedChangeDialog(sheets, deal, mv, () => runEval(null, true));
      deal.trade = Object.assign(deal.trade, {
        has: true, desc: $("#tDesc").value, vin: $("#tVin").value, miles, condition: cond, value, pricedBy,
        rebates: deal.trade.rebates || 0, applyTaxCredit: true
      });
      if (typed) deal.trade.year = typed; else delete deal.trade.year;
      if (payoffTyped === "") delete deal.trade.payoff; else deal.trade.payoff = payoffNum;
      const setAside = confirmed === true && setAsideSignature(deal, "trade");
      Store.save();
      editing = false;
      draft = null;
      if (setAside) return navigate(`#/desk/${deal.id}`);
      toast("Trade value saved to the deal");
      render();
    }
    const triBtns = (key, val) => `<div class="rp-tri" data-key="${key}" role="group" aria-labelledby="tq-${key}">${[
      ["yes", "Yes", val === true], ["no", "No", val === false], ["unsure", "Not sure", val === null]]
      .map(([k, lab, on]) => `<button type="button" data-tri="${k}" class="rp-tri__opt${on ? " rp-tri__opt--on" : ""}" aria-pressed="${on}">${lab}</button>`).join("")}</div>`;
    function payoffChoice() {
      sheets.open(`${chSheetHead("Update the payoff")}
        <div class="rp-group">
          <a class="rp-row" href="#/payoff/${esc(deal.id)}" id="tvPayScan"><span class="rp-tile">${rpGlyph("scan")}</span><span class="rp-row__body"><span class="rp-row__title">Scan the new payoff statement</span><span class="rp-row__sub">The lender, the amount and the date</span></span><span class="rp-row__chevron"></span></a>
          <button type="button" class="rp-row" id="tvPayHand"><span class="rp-tile">${rpGlyph("document")}</span><span class="rp-row__body"><span class="rp-row__title">Enter the date by hand</span><span class="rp-row__sub">The ownership answers</span></span><span class="rp-row__chevron"></span></button>
        </div>`, (sh) => { $("#tvPayHand", sh).onclick = () => { sheets.close(); ownershipSheet(); }; });
    }
    function ownershipSheet() {
      const o = deal.trade.ownership = deal.trade.ownership || {};
      const row = (label, key) => `<div class="rp-field"><div class="rp-question" id="tq-${key}">${label}</div>${triBtns(key, o[key])}</div>`;
      let html = chSheetHead("Proof of ownership") + row("Title in hand?", "titleInHand");
      if (o.titleInHand === false) html += row("Duplicate title process started?", "duplicateStarted");
      html += row("Does the title show a lienholder?", "lienOnTitle");
      if (o.lienOnTitle === true) {
        html += row("Is the vehicle paid off?", "paidOff");
        if (o.paidOff === true) html += row("Lien release received?", "lienReleaseReceived");
        if (o.paidOff === false) {
          html += row("Valid payoff received?", "payoffReceived");
          if (o.payoffReceived === true) html += `<div class="rp-field"><div class="rp-question" id="tq-payoffGoodThrough">Payoff good through</div>
            <input type="text" class="rp-field__input" data-date inputmode="numeric" maxlength="10" placeholder="MM/DD/YYYY" id="oGood" aria-labelledby="tq-payoffGoodThrough" value="${esc(dateUS(o.payoffGoodThrough || ""))}"></div>`;
        }
      }
      html += row("Is the person trading the titled owner?", "isTitledOwner");
      if (o.isTitledOwner === false) html += row("Trade authorization / power of attorney received?", "authorizationReceived");
      html += `<button type="button" class="rp-primary" id="ownSave">Save ownership review</button>
        <button type="button" class="rp-link ch-hit" data-sheet-close>Close</button>`;
      sheets.open(html, (sh) => {
        $$(".rp-tri button", sh).forEach(b => b.onclick = () => {
          const key = b.closest(".rp-tri").dataset.key;
          const val = b.dataset.tri === "yes" ? true : b.dataset.tri === "no" ? false : null;
          if (key === "payoffReceived" && o[key] !== val) stampPayoff(o);
          o[key] = val;
          Store.save();
          ownershipSheet();
        });
        const g = $("#oGood", sh);
        if (g) g.onchange = () => { setGood(o, g.value); Store.save(); };
        $("#ownSave", sh).onclick = () => {
          flushDate();
          deal.trade.ownershipReviewedAt = new Date().toISOString();
          Store.save();
          sheets.close();
          render();
        };
      });
    }
    function dealSheet() {
      sheets.open(`${chSheetHead("Deal details")}
        <div class="rp-kv">
          <div class="rp-kv__row"><span>Customer</span><span>${esc(custName)}</span></div>
          <div class="rp-kv__row"><span>Selected vehicle</span><span>${v ? esc(vehicleName(v)) : "Not selected yet"}</span></div>
          <div class="rp-kv__row"><span>Deal</span><span>#${esc(deal.dealNo || "—")} &middot; ${esc((STAGES[deal.stage] || {}).label || deal.stage)}</span></div>
        </div>
        <button type="button" class="rp-link ch-hit" data-sheet-close>Done</button>`);
    }
    render();
    if (sheet === "ownership" && $("#ownEdit")) { chFocusScreen(); ownershipSheet(); }
  }
  route("trade/:id", tradeView);
  route("trade/:id/:sheet", tradeView);
  function payoffScanView({ id }) {
    const deal = Store.deal(id); if (!deal) return redirect("#/deals");
    if (!deal.trade || !deal.trade.has) return redirect(`#/trade/${deal.id}`);
    const c = Store.customer(deal.customerId);
    const custName = c ? `${c.first} ${c.last}` : "";
    const here = `#/payoff/${deal.id}`;
    const live = () => location.hash === here;
    const st = { stage: "capture", photo: null, prop: null };
    const drop = () => { if (st.photo) URL.revokeObjectURL(st.photo); st.photo = null; };
    const leave = () => { drop(); window.removeEventListener("hashchange", leave); };
    window.addEventListener("hashchange", leave);
    const sheets = chSheetOpener("chScrim", "chSheet");
    renderChrome("Payoff statement", "", "");
    function render() {
      document.body.dataset.canvas = "kit";
      document.body.dataset.screen = "payoffscan";
      const frame = st.photo
        ? `<img class="rp-capture__image" src="${esc(st.photo)}" alt="The payoff statement">`
        : `<div class="rp-capture__card" aria-hidden="true"><div class="rp-capture__portrait">${rpGlyph("document")}</div><div class="rp-capture__lines"><i></i><i></i><i></i></div></div>`;
      let content, dock;
      if (st.stage === "read") {
        const pp = st.prop, good = payoffGoodThrough(pp);
        const has = deal.trade.payoff;
        const differs = has != null && Math.round(has * 100) !== Math.round(pp.amount * 100);
        content = `<div class="rp-eyebrow">Trade-in</div><h1 class="rp-title">Payoff statement read</h1>
          <div class="rp-capture"><div class="rp-capture__frame">${frame}</div></div>
          <div class="rp-kv" id="pyRead"><div class="rp-kv__head">Read from the statement · 3</div>
            <div class="rp-kv__row"><span>Lienholder</span><span>${esc(pp.lender)}</span></div>
            <div class="rp-kv__row"><span>Payoff amount</span><span>${esc(money(pp.amount))}${differs ? ` · the Trade-In has ${esc(money(has))}` : ""}</span></div>
            <div class="rp-kv__row"><span>Good through</span><span>${esc(dateUS(good))}</span></div></div>`;
        dock = chDock(`<button type="button" class="rp-primary" id="pyUse">Use these</button>`, `<button type="button" class="rp-link" id="pyRetake">Retake</button>`);
      } else {
        const reading = st.stage === "reading", failed = st.stage === "failed";
        content = `<div class="rp-eyebrow">Trade-in</div><h1 class="rp-title">Scan the payoff statement</h1>
          ${failed ? `<div class="rp-alert" role="alert" id="pyFail"><div class="rp-alert__title">This statement couldn’t be read</div><div class="rp-alert__body">Take the whole letter, flat, or enter the date by hand.</div></div>` : ""}
          <div class="rp-capture"><div class="rp-capture__frame">${frame}</div><p class="rp-capture__hint">${reading ? "Reading the statement…" : "The whole letter, flat"}</p></div>`;
        dock = chDock(`<button type="button" class="rp-primary" id="pyCam"${reading ? " disabled" : ""}>Take photo</button>`,
          failed ? `<button type="button" class="rp-link" id="pyHand">Enter the date by hand</button>`
            : `<button type="button" class="rp-link" id="pyLib"${reading ? " disabled" : ""}>Choose from library</button>`);
      }
      view().innerHTML = chShell({ template: "task", title: custName, closeId: "pyClose", closeLabel: "Back to the Trade-In" }, content, dock)
        + `<input type="file" accept="image/*" capture="environment" id="pyCamIn" hidden><input type="file" accept="image/*" id="pyLibIn" hidden>`;
      chFitDock();
      $("#pyClose").onclick = () => navigate(`#/trade/${deal.id}`);
      const cam = $("#pyCam"), lib = $("#pyLib"), hand = $("#pyHand"), use = $("#pyUse"), retake = $("#pyRetake");
      if (cam) cam.onclick = () => $("#pyCamIn").click();
      if (lib) lib.onclick = () => $("#pyLibIn").click();
      if (hand) hand.onclick = () => navigate(`#/trade/${deal.id}/ownership`);
      if (retake) retake.onclick = () => { drop(); st.stage = "capture"; st.prop = null; render(); };
      if (use) use.onclick = useThese;
      ["#pyCamIn", "#pyLibIn"].forEach(sel => { const i = $(sel); i.onchange = () => { const file = i.files && i.files[0]; i.value = ""; if (file) readPhoto(file); }; });
    }
    async function readPhoto(file) {
      drop();
      st.photo = URL.createObjectURL(file); st.stage = "reading"; st.prop = null;
      render();
      const got = await RIDE_PRICE_DOCSCAN.readMarkerFile(file);
      if (!live()) return;
      const pp = got && got.found && got.code === PAYOFF_PROP_CODE ? (RIDE_PRICE_DATA.payoffProps || []).find(p => p.prop === got.token) : null;
      st.stage = pp ? "read" : "failed"; st.prop = pp || null;
      render();
    }
    function useThese(ev, confirmed) {
      const pp = st.prop; if (!pp) return;
      const mv = confirmed === true ? null : signedTradeMove(deal, { payoff: pp.amount });
      if (mv) return signedChangeDialog(sheets, deal, mv, () => useThese(null, true));
      const t = deal.trade, o = t.ownership = t.ownership || {};
      o.lienOnTitle = true; o.paidOff = false; o.payoffReceived = true;
      o.payoffGoodThrough = payoffGoodThrough(pp);
      stampPayoff(o);
      o.payoffSource = { kind: "statement", lender: pp.lender, account: pp.account, prop: pp.prop };
      if (t.payoff == null || Math.round(t.payoff * 100) !== Math.round(pp.amount * 100)) t.payoff = pp.amount;
      jacketReceive(deal, "form-payoff", "scan", `Read from the payoff statement, ${pp.lender}`, false);
      const setAside = confirmed === true && setAsideSignature(deal, "trade");
      Store.save();
      navigate(setAside ? `#/desk/${deal.id}` : `#/trade/${deal.id}`);
    }
    render();
  }
  route("payoff/:id", payoffScanView);
  return { descYear, stampPayoff, tradePayoffGap, tradeOwnershipGaps };
})();
