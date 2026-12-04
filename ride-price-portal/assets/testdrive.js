"use strict";
const RIDE_PRICE_TESTDRIVE = (function () {
  function licenseOf(p) {
    const lic = p.license;
    if (!lic || !lic.number) return { ok: false, meta: "No license on file", short: "No license on file", need: "license needed" };
    if (p.onboard && p.onboard.secondSide === "pending") return { ok: false, meta: "License incomplete · another side or review needed", short: "License review pending", need: "license review pending" };
    if (lic.kind === "permit") return { ok: false, meta: "Learner permit · can’t test drive on it", short: "Learner permit", need: "learner permit" };
    if (lic.kind === "id") return { ok: false, meta: "Non-driver ID · can’t test drive on it", short: "Non-driver ID", need: "non-driver ID" };
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lic.expires || "");
    const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    const real = d && !isNaN(d.getTime()) && d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
    if (!real) return { ok: false, meta: "Expiration date not on file", short: "License expiry missing", need: "license expiry missing" };
    const t = new Date(); t.setHours(0, 0, 0, 0);
    if (d < t) return { ok: false, meta: `Expired ${dateUS(lic.expires)}`, short: "License expired", need: "license expired" };
    const last4 = String(lic.number).replace(/\W/g, "").slice(-4);
    return { ok: true, meta: `${lic.state || "—"} · ending ${last4} · expires ${dateUS(lic.expires)}` };
  }
  route("testdrive/:id", ({ id }) => {
    const deal = Store.deal(id); if (!deal) return redirect("#/deals");
    const v = deal.stock ? Store.vehicle(deal.stock) : null;
    const c = Store.customer(deal.customerId);
    const td = deal.testDrive = deal.testDrive || { done: false };
    const custName = `${c.first} ${c.last}`;
    const vehName = v ? vehicleName(v) : "";
    const LIMIT = td.miles || 20;
    const drivers = () => (td.addlDriverIds || []).map(cid => Store.customer(cid)).filter(Boolean);
    const people = () => [c].concat(drivers()).filter((p, i, all) => all.findIndex(q => q.id === p.id) === i);
    const driverNames = () => people().map(p => `${p.first} ${p.last}`);
    function licenseState() {
      const bad = people().map(p => ({ p, l: licenseOf(p) })).find(x => !x.l.ok);
      if (!bad) return Object.assign({ who: c }, licenseOf(c));
      return Object.assign({}, bad.l, { who: bad.p, short: bad.p.id === c.id ? bad.l.short : `${bad.p.first}’s ${bad.l.need}` });
    }
    const stateOf = () => td.signed || td.done ? "signed" : licenseState().ok ? "ready" : "attention";
    const contextRow = () => { const jkc = jacketCounts(deal); return `<div class="rp-filter" id="tdContext">
    <button type="button" class="ch-hit" id="tdDeal"><b>${esc(custName)}</b>${v ? ` &middot; ${esc(vehName)}` : ""}</button>
    <a class="rp-filter__control ch-hit" id="tdJacket" href="#/jacket/${esc(deal.id)}" aria-label="Deal Jacket — ${esc(jacketChipText(deal))} required documents complete${jkc.missing ? `, ${esc(jkc.missing)} still outstanding` : ""}">${rpIconGlyph("folder")}<b>${esc(jacketChipText(deal))}</b></a>
  </div>`; };
    const row = (icon, title, meta, right) => `<div class="rp-row">
    <span class="rp-tile">${rpIconGlyph(icon)}</span>
    <span class="rp-row__body"><span class="rp-row__title">${title}</span><span class="rp-row__sub">${meta}</span></span>
    ${right}
  </div>`;
    const status = (kind, label) => `<span class="rp-tag ${kind === "ok" ? "rp-tag--match" : "rp-tag--required"}">${label}</span>`;
    const sheets = chSheetOpener("tdScrim", "tdSheet");
    const closeSheet = () => sheets.close();
    const teardown = () => { closeSheet(); window.removeEventListener("hashchange", teardown); };
    window.addEventListener("hashchange", teardown);
    const openSheet = (html, onMount) => sheets.open(html, onMount);
    const sheetHead = (title, sub) => `${chSheetHead(title)}${sub ? `<p class="rp-sheet__sub">${sub}</p>` : ""}`;
    const licenseRows = () => people().map((p, i) => { const l = licenseOf(p);
      return row("idcard", i ? `${esc(`${p.first} ${p.last}`)}&rsquo;s license` : "Driver&rsquo;s license", esc(l.meta), status(l.ok ? "ok" : "warn", l.ok ? "Ready" : "Incomplete")); }).join("");
    function readyBody() {
      return `<section class="rp-group" aria-label="Before the drive">
      ${licenseRows()}
      ${row("umbrella", "Insurance company", td.insurance ? esc(td.insurance) : "Not on file",
        `<button type="button" class="rp-row__action" id="tdInsurance">${td.insurance ? "Edit" : "Add"}</button>`)}
      ${row("user", "Drivers", esc(driverNames().join(", ")),
        `<button type="button" class="rp-row__action" id="tdAddDriver">Add driver</button>`)}
    </section>
    <section class="rp-kv" aria-label="Test drive terms">
      <div class="rp-kv__head">Test drive terms</div>
      ${v ? `<div class="rp-kv__row"><span>Vehicle</span><span>${esc(vehName)}</span></div>` : ""}
      <div class="rp-kv__row"><span>Maximum distance</span><span>${esc(LIMIT)} miles</span></div>
      <div class="rp-kv__row"><span>Return condition</span><span>Return at agreed time</span></div>
      <div class="rp-kv__row"><span>Agreement storage</span><span>Deal Jacket</span></div>
    </section>`;
    }
    const signedBody = () => `<div class="rp-hero">
      <div class="rp-hero__mark">${rpGlyph("check")}</div>
      <div class="rp-hero__title">Thank you, ${esc(c.first)}</div>
      <div class="rp-hero__sub">${!td.signed ? "Test drive recorded." : jacketState(deal, "testdrive") ? "Test drive agreement signed and stored in the Deal Jacket." : "Test drive agreement signed."}</div>
    </div>`;
    function render() {
      const st = stateOf();
      renderChrome("Test Drive Agreement", "", "");
      document.body.dataset.canvas = "kit";
      document.body.dataset.screen = "testdrive";
      const title = { ready: "Ready to test drive", attention: "License needs attention" }[st];
      const body = { ready: readyBody, attention: readyBody, signed: signedBody }[st]();
      const dockOf = (label, state, btnId, text) => `<div class="rp-signoff" id="tdDock"><div><div class="rp-signoff__label">${label}</div><div class="rp-signoff__state">${state}</div></div><button type="button" class="rp-signoff__btn rp-signoff__btn--on" id="${btnId}">${text}</button></div>`;
      const dock = st === "ready" ? dockOf("Next", "Agreement review", "tdSign", "Review &amp; sign")
        : st === "attention" ? dockOf("Required before drive", esc(licenseState().short), "tdFixLicense", "Complete license")
        : st === "signed" ? chDock(`<button type="button" class="rp-primary" id="tdDone">Done</button>`)
        : "";
      view().innerHTML = chShell({ template: "task", title: custName, closeId: "tdBack", closeLabel: "Close test drive", cls: dock ? "rp-screen--gate" : "" }, `
        ${st === "signed" ? "" : `<div class="rp-eyebrow">Test drive</div>
        <h1 class="rp-title">${title}</h1>
        ${contextRow()}`}
        ${body}`, dock, { scrim: "tdScrim", sheet: "tdSheet" });
      if (dock) chFitDock(st === "signed" ? undefined : ".rp-signoff");
      $("#tdBack").onclick = () => history.back();
      const deal0 = $("#tdDeal"); if (deal0) deal0.onclick = dealSheet;
      const dn = $("#tdDone"); if (dn) dn.onclick = () => navigate(launcherOf(`#/vehicles/${deal.id}`));
      const ins = $("#tdInsurance"); if (ins) ins.onclick = insuranceSheet;
      const ad = $("#tdAddDriver"); if (ad) ad.onclick = driverSheet;
      const sg = $("#tdSign"); if (sg) sg.onclick = signSheet;
      const fx = $("#tdFixLicense"); if (fx) fx.onclick = completeLicense;
    }
    function driverDoor(open, subjectId = null) {
      resolverMission = { kind: "driver", dealId: deal.id, back: location.hash, open: open === "search" ? null : open, ...(subjectId ? { subjectId } : {}) };
      closeSheet(); navigate(NEW_VISIT);
    }
    function completeLicense() {
      const who = licenseState().who;
      if (who.id !== c.id) return driverDoor("scan", who.id);
      openScanFlow({
        mode: "testdrive", deal,
        onDone: (cust, p) => {
          const matched = !!(p && p.samePerson === true && cust && cust.license && p.license && cust.license.number === p.license.number);
          if (!matched) toast("The card reads a different name — this customer's license was not changed");
          if (location.hash === `#/testdrive/${deal.id}`) { teardown(); router(); }
        }
      });
    }
    function insuranceSheet() {
      openSheet(`${sheetHead("Insurance company", "One field, carried onto the agreement.")}
      <div class="rp-field"><label class="rp-field__label" for="tdInsInput">Company</label>
        <input type="text" class="rp-field__input" id="tdInsInput" value="${esc(td.insurance || "")}" placeholder="Ask for the auto insurance company" autocomplete="off" autofocus></div>
      <button type="button" class="rp-primary" id="tdInsSave">Save</button>
      <button type="button" class="rp-link ch-hit" data-sheet-close>Cancel</button>`, (sh) => {
        const inp = $("#tdInsInput", sh);
        const save = () => { td.insurance = inp.value.trim(); Store.save(); closeSheet(); render(); };
        $("#tdInsSave", sh).onclick = save;
        inp.onkeydown = (e) => { if (e.key === "Enter") save(); };
      });
    }
    function driverSheet() {
      const added = drivers();
      const door = (icon, title, sub, open) => `<button type="button" class="rp-row" data-open="${open}">
      <span class="rp-tile">${rpIconGlyph(icon)}</span>
      <span class="rp-row__body"><span class="rp-row__title">${title}</span><span class="rp-row__sub">${sub}</span></span>
      <span class="rp-row__chevron" aria-hidden="true"></span>
    </button>`;
      openSheet(`${sheetHead("Add another driver", "Identify the driver through the Customer Resolver.")}
      <section class="rp-group" aria-label="Add a driver">
        ${door("user", "Find existing customer", "Search by name, phone, email, or license.", "search")}
        ${door("idcard", "Scan physical license", "Scan, then confirm.", "scan")}
        ${door("upload", "Send secure upload link", "The customer uploads directly into Ride Price.", "sendlink")}
      </section>
      ${added.length ? `<div class="rp-section">Added drivers</div><section class="rp-group" aria-label="Added drivers">${added.map(d => `<div class="rp-row">
          <span class="rp-row__body"><span class="rp-row__title">${esc(`${d.first} ${d.last}`)}</span><span class="rp-row__sub">Additional driver</span></span>
          <button type="button" class="rp-row__action" data-remove="${esc(d.id)}">Remove</button></div>`).join("")}</section>` : ""}`, (sh) => {
        $$("[data-open]", sh).forEach(b => b.onclick = () => driverDoor(b.dataset.open));
        $$("[data-remove]", sh).forEach(b => b.onclick = () => {
          const gone = b.dataset.remove;
          td.addlDriverIds = (td.addlDriverIds || []).filter(x => x !== gone);
          (td.driverRemovals = td.driverRemovals || []).push({ customerId: gone, at: new Date().toISOString(), by: roleName() });
          Store.save(); render(); driverSheet();
        });
      });
    }
    function signSheet() {
      openSheet(`${sheetHead("Review & sign", `${esc(custName)}${v ? ` &middot; ${esc(vehName)}` : ""}`)}
      <div class="rp-agreement"><h4>Test Drive Agreement</h4>
        <p>I have requested that the Dealership permit me to test drive its vehicles for demonstration purposes, subject to the following terms and conditions:</p>
        <ol>${RIDE_PRICE_DATA.testDriveTerms.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
        <a class="rp-link" href="#/print/${esc(deal.id)}/testdrive">View full agreement</a>
      </div>
      <label class="rp-check"><input type="checkbox" id="tdEsign" ${td.authSigned ? "checked" : ""}>
        <span>I agree to use an electronic signature for this Test Drive Agreement.</span></label>
      <div class="rp-field__label">Customer signature</div>
      <div class="rp-signature" id="tdSig">${esc(custName)}</div>
      <button type="button" class="rp-primary" id="tdSignGo">Sign agreement</button>`, (sh) => {
        $("#tdEsign", sh).onchange = (e) => { td.authSigned = e.target.checked; Store.save(); };
        $("#tdSignGo", sh).onclick = () => {
          if (!$("#tdEsign", sh).checked) { toast("Confirm the electronic signature authorization first"); return; }
          const lic = licenseState();
          if (!lic.ok) { closeSheet(); render(); return toast("The license needs attention before the drive"); }
          const now = new Date().toISOString();
          Object.assign(td, {
            authSigned: true, signed: true, sigName: custName, signedAt: now,
            party: partyOf(c),
            license: c.license.number, issuingState: c.license.state || "", expDate: c.license.expires || "",
            insurance: td.insurance || "", addlDriver: people().slice(1).map(d => `${d.first} ${d.last}`).join(", "),
            miles: LIMIT, vehicle: v ? `${v.year} ${v.make} ${v.model} ${v.trim} · Stock ${v.stock} · VIN ${v.vin}` : ""
          });
          jacketReceive(deal, "testdrive", "esign", null, false);
          Store.save();
          closeSheet();
          render();
        };
      });
    }
    function dealSheet() {
      openSheet(`${chSheetHead("Deal details")}
      <div class="rp-kv">
        <div class="rp-kv__row"><span>Customer</span><span>${esc(custName)}</span></div>
        ${v ? `<div class="rp-kv__row"><span>Vehicle</span><span>${esc(`${vehName} ${v.trim || ""}`.trim())} &middot; stock ${esc(v.stock)}</span></div>` : ""}
        <div class="rp-kv__row"><span>Deal</span><span>#${esc(deal.dealNo || "—")} &middot; ${esc((STAGES[deal.stage] || {}).label || deal.stage)}</span></div>
      </div>
      <button type="button" class="rp-link ch-hit" data-sheet-close>Done</button>`);
    }
    render();
  });
  return { licenseOf };
})();
