"use strict";
const RIDE_PRICE_VEHICLES = (function () {
  /** @param {ReturnType<typeof Store.deal>} deal */
  function profileOf(deal) {
    const candidateProfile = deal && deal.discovery && deal.discovery.consultationFilters;
    return candidateProfile && ["must", "keep", "nice"].every(k => Array.isArray(candidateProfile[k])) ? candidateProfile : null;
  }
  /** @param {typeof RIDE_PRICE_DATA.inventory} inventory @param {{ type: string, make: string, body: string, maxPrice: number | null, sort: string, search: string, discovery: boolean }} ui @param {ReturnType<typeof profileOf>} profile */
  function pick(inventory, ui, profile) {
    let list = inventory.slice();
    if (ui.type !== "All") list = list.filter(v => v.type === ui.type);
    if (ui.make !== "All") list = list.filter(v => v.make === ui.make);
    if (ui.body !== "All") list = list.filter(v => v.body === ui.body);
    if (ui.maxPrice) list = list.filter(v => v.selling <= ui.maxPrice);
    const q = ui.search.trim().toLowerCase();
    if (q) list = list.filter(v => [v.make, v.model, v.trim, v.stock, v.vin].join(" ").toLowerCase().includes(q));
    if (ui.discovery && profile) list = list.filter(v => RIDE_PRICE_DISCOVERY.match(v, profile).matches);
    list.sort((a, b) => ui.sort === "match" && ui.discovery && profile
      ? RIDE_PRICE_DISCOVERY.match(b, profile).score - RIDE_PRICE_DISCOVERY.match(a, profile).score || a.selling - b.selling
      : ui.sort === "hi" ? b.selling - a.selling : a.selling - b.selling);
    return list;
  }
  /** @param {ReturnType<typeof Store.deal>} deal */
  function carLocked(deal) { return !!deal && (deal.stage === "complete" || dealFinalized(deal)); }
  /** @param {ReturnType<typeof Store.deal>} deal @param {string} stock */
  function stockChip(deal, stock) {
    return carLocked(deal) ? `<span class="rp-chip">${esc(stock)}</span>` : `<a class="rp-chip" href="#/vehicles/${esc(deal.id)}">${esc(stock)}</a>`;
  }
  function noteWorking(stock, deal) {
    workingDeals(stock, deal.id).filter(o => dealAdvisor(o) !== dealAdvisor(deal)).forEach(o => pushAlert({ kind: "working", stock, dealId: o.id, advisor: dealAdvisor(o), title: "Also selected",
      body: `${dealAdvisor(deal)} also selected ${vehicleLabel(stock)} · ${stock}, for ${custOf(deal)}. Your deal for ${custOf(o)} stays open.` }));
  }
  route("vehicles/:id", ({ id }) => {
    const home = location.hash;
    const deal = id === "browse" ? null : Store.deal(id);
    if (id !== "browse" && !deal) return redirect("#/deals");
    const toJacket = () => redirect(`#/jacket/${deal.id}`);
    if (carLocked(deal)) return toJacket();
    renderChrome(deal ? "Vehicle Selection" : "Inventory", "", "");
    document.body.dataset.canvas = "kit";
    document.body.dataset.screen = "vehicles";
    const makes = [...new Set(RIDE_PRICE_DATA.inventory.map(v => v.make))];
    const bodies = [...new Set(RIDE_PRICE_DATA.inventory.map(v => v.body))];
    const cust = deal ? Store.customer(deal.customerId) : null;
    const profile = profileOf(deal);
    const ui = { type: "All", make: "All", body: "All", maxPrice: null, sort: profile ? "match" : "hi", search: "", sheet: null, discovery: !!profile };
    const sheets = chSheetOpener("vsScrim", "vsSheet", () => { ui.sheet = null; });
    const filtered = () => pick(RIDE_PRICE_DATA.inventory, ui, profile);
    const filterCount = () => (ui.make !== "All" ? 1 : 0) + (ui.body !== "All" ? 1 : 0) + (ui.maxPrice ? 1 : 0);
    const clearAll = () => { ui.type = "All"; ui.make = "All"; ui.body = "All"; ui.maxPrice = null; ui.search = ""; ui.discovery = false; ui.sort = "hi"; };
    const JOURNEY = [
      { act: "test", icon: "car", t: "Test drive", d: "Start the customer test-drive flow" },
      { act: "trade", icon: "swap", t: "Trade appraisal", d: "Evaluate a trade and proof of ownership" },
      { act: "calc", icon: "dollar", t: "Calculate payment", d: "Open desking with this vehicle" },
      { act: "quote", icon: "page", t: "Quote", d: "Follow-up only during a visit" },
      { act: "savequote", icon: "check", t: "Save quote", d: "Save this structure for follow-up" }
    ];
    const vMeta = (v) => `Stock ${v.stock} · ${v.miles.toLocaleString()} mi · ${v.ext} · ${v.drive}`;
    const vehicleHtml = (v, inSheet) => {
      const body = `<div class="rp-vehicle__media" style="${vehicleTint(v)}"><span class="rp-vehicle__tag">${esc(v.type.toUpperCase())}</span>${mCarSvg(v, "rp-icon")}</div>
        <div class="rp-vehicle__body">
          <div class="rp-vehicle__name">${esc(vehicleName(v))}</div>
          <div class="rp-vehicle__trim">${esc(v.trim)}</div>
          <div class="rp-vehicle__meta">${esc(vMeta(v))}</div>
          <div class="rp-vehicle__price"><strong>${money0(v.selling)}</strong>${v.msrp !== v.selling ? `<span class="rp-vehicle__msrp">MSRP ${money0(v.msrp)}</span>` : ""}</div>
        </div>`;
      return inSheet ? `<div class="rp-vehicle rp-vehicle--sheet">${body}</div>`
        : `<button type="button" class="rp-vehicle" data-detail="${esc(v.stock)}" aria-label="${esc(vehicleName(v))} details">${body}</button>`;
    };
    const choiceHtml = (v) => `<div class="rp-choice"><span class="rp-choice__thumb" style="${vehicleTint(v)}">${mCarSvg(v, "rp-icon")}</span><span><div class="rp-choice__title">${esc(vehicleName(v) + " " + v.trim)}</div><div class="rp-choice__sub">${money0(v.selling)} · Stock ${esc(v.stock)} · on the deal</div></span></div>`;
    const kvRow = (labelHtml, valueHtml) => `<div class="rp-kv__row"><span>${labelHtml}</span><span>${valueHtml}</span></div>`;
    function sheetHtml() {
      const sh = ui.sheet;
      if (sh.kind === "details") {
        const v = Store.vehicle(sh.stock);
        return `${chSheetHead("Vehicle details")}
          ${vehicleHtml(v, true)}
          <div class="rp-kv">${kvRow("MSRP", money0(v.msrp))}${kvRow("Selling price", money0(v.selling))}${v.includedOptions ? kvRow("Included options", money0(v.includedOptions)) : ""}</div>
          <div class="rp-kv">${kvRow("VIN", esc(v.vin))}${kvRow("Engine", esc(v.engine + " · " + v.mpg + " MPG"))}${kvRow("Interior", esc(v.int))}</div>
          ${deal ? `<button type="button" class="rp-primary" data-choose="${esc(v.stock)}">Choose this vehicle</button>` : ""}`;
      }
      if (sh.kind === "next") {
        const v = Store.vehicle(sh.stock);
        return `${chSheetHead("What’s next?")}${choiceHtml(v)}
          <div class="rp-group">${JOURNEY.map(j => `<button type="button" class="rp-row" data-act="${j.act}" data-stock="${esc(v.stock)}"><span class="rp-tile">${rpIconGlyph(j.icon)}</span><span class="rp-row__body"><span class="rp-row__title">${j.t}</span><span class="rp-row__sub">${j.d}</span></span><span class="rp-row__chevron"></span></button>`).join("")}</div>`;
      }
      if (sh.kind === "quote") {
        const v = Store.vehicle(sh.stock);
        return `${chSheetHead("Quote")}<p class="rp-sheet__sub">Quotes are sent after the visit, from the deal.</p>${choiceHtml(v)}
          <button type="button" class="rp-primary" data-act="savequote" data-stock="${esc(v.stock)}">Save quote for follow-up</button>
          <button type="button" class="rp-link" data-back-next="${esc(v.stock)}">Back to next steps</button>`;
      }
      const chip = (group, val, label) => `<button type="button" class="rp-chip${ui[group] === val ? " rp-chip--on" : ""}" data-opt="${esc(group)}" data-val="${esc(val)}">${esc(label)}</button>`;
      const n = filtered().length;
      return `${chSheetHead("Filters")}
        <div class="rp-section">Make</div><div class="rp-chips">${chip("make", "All", "All")}${makes.map(m => chip("make", m, m)).join("")}</div>
        <div class="rp-section">Body style</div><div class="rp-chips">${chip("body", "All", "All")}${bodies.map(b => chip("body", b, b)).join("")}</div>
        <div class="rp-field"><label class="rp-field__label" for="mMaxPrice">Max price</label><input class="rp-field__input" id="mMaxPrice" type="number" inputmode="numeric" step="1000" placeholder="No limit" value="${esc(ui.maxPrice || "")}"></div>
        <div class="rp-section">Sort</div><div class="rp-chips">${ui.discovery ? chip("sort", "match", "Discovery match") : ""}${chip("sort", "hi", "Price: high to low")}${chip("sort", "lo", "Price: low to high")}</div>
        <div style="height:8px"></div>
        <button type="button" class="rp-primary" data-sheet-close>Show ${n} vehicle${n === 1 ? "" : "s"}</button>
        <button type="button" class="rp-link" id="mClearAll">Clear all</button>`;
    }
    function render() {
      if (location.hash !== home) return;
      const list = filtered();
      const fc = filterCount();
      const content = `
        <div class="rp-eyebrow">${deal ? "Vehicle selection" : "Inventory"}</div>
        <h1 class="rp-title">${deal ? "Choose a vehicle" : "Browse inventory"}</h1>
        ${deal ? `<div class="rp-group"><button type="button" class="rp-row" id="vsTestDrive"><span class="rp-tile">${rpIconGlyph("car")}</span><span class="rp-row__body"><span class="rp-row__title">Test drive agreement</span><span class="rp-row__sub">${deal.testDrive && deal.testDrive.signed ? "Signed" : "Not signed"}</span></span><span class="rp-row__chevron"></span></button></div>` : ""}
        ${profile ? `<div class="rp-notice">${ui.discovery ? `Discovery musts: ${esc(profile.must.map(RIDE_PRICE_DISCOVERY.label).join(" · ") || "None")}${profile.minSeats ? ` · ${esc(profile.minSeats)}+ seats` : ""}` : "Discovery filters off"} <button type="button" class="rp-link" id="vsDiscovery">${ui.discovery ? "Turn off Discovery filters" : "Turn on Discovery filters"}</button></div>` : ""}
        <div class="rp-search">${rpGlyph("search")}<input class="rp-search__input" id="vsSearch" placeholder="Make, model, stock or VIN" value="${esc(ui.search)}" aria-label="Search inventory"></div>
        <div class="rp-chips rp-chips--rail" role="group" aria-label="Vehicle type">
          ${["All", "New", "Used", "CPO"].map(t => `<button type="button" class="rp-chip${ui.type === t ? " rp-chip--on" : ""}" data-type="${t}" aria-pressed="${ui.type === t}">${t}</button>`).join("")}
          <button type="button" class="rp-chip" id="vsFilters" aria-label="More filters">Filters${fc ? `<span class="rp-chip__count">${fc}</span>` : ""}</button>
        </div>
        <div class="rp-listhead"><div><div class="rp-section">Available vehicles</div><div class="rp-listhead__meta">${list.length} vehicle${list.length === 1 ? "" : "s"}</div></div>
          <button type="button" class="rp-sort" id="vsSort">${ui.sort === "match" ? "Discovery match" : `Price: ${ui.sort === "hi" ? "high to low" : "low to high"}`}${rpGlyph("chevron-down")}</button></div>
        ${list.length ? list.map(v => vehicleHtml(v, false)).join("") : `<div class="rp-empty"><strong>No vehicles match</strong>Nothing in stock fits those filters.<div style="height:12px"></div><button type="button" class="rp-button-navy" id="vsClearEmpty">Clear all filters</button></div>`}`;
      const ids = { scrim: "vsScrim", sheet: "vsSheet" };
      if (!ui.sheet) sheets.close();
      view().innerHTML = deal
        ? chShell({ template: "task", title: `${cust.first} ${cust.last}`, closeId: "vsClose" }, content, null, ids)
        : chShell({ template: "destination", active: "inventory" }, content, null, ids);
      wire();
      if (ui.sheet) sheets.open(sheetHtml(), wireSheet);
    }
    function wire() {
      const close = $("#vsClose"); if (close) close.onclick = () => navigate(launcherOf(`#/discovery/${deal.id}`));
      const tdRow = $("#vsTestDrive"); if (tdRow) tdRow.onclick = () => navigate(`#/testdrive/${deal.id}`);
      const more = $("#dqMore"); if (more) more.onclick = () => chMoreSheet(sheets);
      chWireRole(sheets, render);
      const search = $("#vsSearch");
      search.oninput = () => {
        ui.search = search.value;
        const pos = search.selectionStart;
        render();
        const s2 = $("#vsSearch"); s2.focus(); s2.setSelectionRange(pos, pos);
      };
      $$(".rp-chip[data-type]").forEach(b => b.onclick = () => { ui.type = b.dataset.type; render(); });
      $("#vsFilters").onclick = () => { ui.sheet = { kind: "filters" }; render(); };
      $("#vsSort").onclick = () => { ui.sort = ui.sort === "hi" ? "lo" : "hi"; render(); };
      const discoveryToggle = $("#vsDiscovery");
      if (discoveryToggle) discoveryToggle.onclick = () => { ui.discovery = !ui.discovery; ui.sort = ui.discovery ? "match" : "hi"; render(); };
      $$("[data-detail]").forEach(el => el.onclick = () => { ui.sheet = { kind: "details", stock: el.dataset.detail }; render(); });
      const clearEmpty = $("#vsClearEmpty");
      if (clearEmpty) clearEmpty.onclick = () => { clearAll(); render(); };
    }
    function wireSheet(sheet) {
      $$("[data-opt]", sheet).forEach(b => b.onclick = () => { ui[b.dataset.opt] = b.dataset.opt === "sort" ? b.dataset.val : (ui[b.dataset.opt] === b.dataset.val ? "All" : b.dataset.val); render(); });
      const mp = $("#mMaxPrice", sheet);
      if (mp) mp.onchange = () => { ui.maxPrice = parseFloat(mp.value) || null; render(); };
      const clearAllBtn = $("#mClearAll", sheet);
      if (clearAllBtn) clearAllBtn.onclick = () => { clearAll(); render(); };
      $$("[data-choose]", sheet).forEach(b => b.onclick = () => {
        if (carLocked(deal)) return toJacket();
        const stock = b.dataset.choose;
        const vsel = Store.vehicle(stock);
        deal.stock = stock;
        deal.vehicle = vsel ? { vin: vsel.vin, stock: vsel.stock, year: vsel.year, make: vsel.make, model: vsel.model } : { vin: null, stock };
        noteWorking(stock, deal);
        Store.save();
        ui.sheet = { kind: "next", stock };
        render();
      });
      const backNext = $("[data-back-next]", sheet);
      if (backNext) backNext.onclick = () => { ui.sheet = { kind: "next", stock: backNext.dataset.backNext }; render(); };
      $$("[data-act]", sheet).forEach(btn => btn.onclick = () => {
        const stock = btn.dataset.stock, act = btn.dataset.act;
        if (!deal) return;
        if (carLocked(deal)) return toJacket();
        if (act === "quote") { ui.sheet = { kind: "quote", stock }; render(); return; }
        if (act === "test") { deal.stage = "testdrive"; Store.save(); navigate(`#/testdrive/${deal.id}`); }
        else if (act === "trade") navigate(`#/trade/${deal.id}`);
        else if (act === "calc") { deal.stage = deal.basePayment ? deal.stage : "desking"; Store.save(); navigate(`#/desk/${deal.id}`); }
        else if (act === "savequote") {
          const vv = Store.vehicle(stock);
          const r = RIDE_PRICE_CALC.calc(deal, vv);
          (deal.quotes = deal.quotes || []).push({
            at: new Date().toISOString(), stock, dealType: deal.dealType,
            summary: deal.dealType === "cash" ? r.totalDue : (deal.dealType === "onepay" ? r.onePayTotal : r.payment)
          });
          Store.save();
          const quoteTo = Store.customer(deal.customerId);
          toast(`Quote saved in Ride Price — structure ${quoteTo.email ? "emailed to " + quoteTo.email : "kept on the deal"} (demo)`);
          ui.sheet = { kind: "next", stock };
          render();
        }
      });
    }
    render();
  });
  return { profileOf, pick, stockChip };
})();
