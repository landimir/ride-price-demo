const RIDE_PRICE_PRESENT = (function () {
  const PRESENT_ICON = {
    rate: "percent", term: "calendar", vsc10: "shield", vsc7: "shield",
    ppm8: "wrench", ppm3: "wrench", gap: "umbrella", multi: "box",
    appear: "sparkle", lep: "key", wind: "windshield", roadhaz: "wheel", tw5: "wheel",
    keyrep: "key", tlp: "carplus", recovery: "radar"
  };

  function tileInfo(key) {
    const p = RIDE_PRICE_CALC.productById(key);
    const pres = RIDE_PRICE_DATA.presentations[key] || {};
    const label = pres.label || (p ? p.name : key);
    return {
      key,
      label,
      short: pres.short || label,
      icon: PRESENT_ICON[key] || "shield",
      headline: pres.headline || "",
      body: pres.body || "",
      tag: p ? `<span class="rp-tag" style="background:#ECECF1;display:inline-block;margin-bottom:10px">${esc(p.detail)}</span>` : "",
      para: `<p class="rp-card__line" style="line-height:1.5">${esc(pres.body || "")}</p>`,
      benefits: pres.benefits || [],
      product: p || null
    };
  }

  function mdBudget(p, term = 1) {
    const monthly = p.price / term;
    const daily = monthly * 12 / 365;
    return { monthly, daily };
  }

  function mileCopy(sel = "vsc7", miles = 15000) {
    const factoryMonths = Math.round(Math.min(36, 36000 / miles * 12));
    const vscYears = sel === "vsc10" ? 10 : 7;
    const vscMiles = sel === "vsc10" ? 120000 : 100000;
    const end = new Date();
    end.setMonth(end.getMonth() + Math.round(Math.min(vscYears * 12, vscMiles / miles * 12)));
    return `At <b>${esc(miles.toLocaleString())} miles a year</b>, the factory comprehensive coverage expires in <b>${factoryMonths} months</b>. This benefit mirrors the manufacturer for up to <b>${vscYears} years or ${vscMiles.toLocaleString()} miles</b> — through <b>${esc(end.toLocaleDateString("en-US", { month: "long", year: "numeric" }))}</b>.`;
  }

  route("present/:id", ({ id }) => {
    const deal = Store.deal(id); if (!deal || !deal.stock) return redirect("#/deals");
    const v = Store.vehicle(deal.stock);
    const c = Store.customer(deal.customerId);
    const name = c.first + " " + c.last;
    const isLease = deal.dealType === "lease" || deal.dealType === "onepay";
    const isCash = deal.dealType === "cash";
    const progSet = RIDE_PRICE_DATA.programs[isLease ? "lease" : isCash ? "cash" : "finance"];
    const prog = progSet.preferred;
    const term = isLease ? deal.desk.leaseTerm : deal.desk.term;

    const tileKeys = [...(isCash ? [] : ["rate", "term"]), ...prog.products];
    let sel = tileKeys[0];
    const visited = new Set([sel]);
    let miles = deal.desk.milesPerYear || 15000;

    migrateMenuV5(deal);
    const M2 = deal.menu;
    const reach = (step = 2) => { M2.step = step; M2.maxStep = Math.max(M2.maxStep || 1, step); };
    reach(2); saveSoft();
    const toOptions = () => {
      M2.presented = true; reach(3); Store.save();
      navigate(`#/menu/${deal.id}`);
    };
    const backToTerms = () => { M2.step = 1; Store.save(); navigate(`#/menu/${deal.id}`); };

    renderChrome("Product Presentation", dealTitle(deal), "");
    document.body.dataset.screen = "present";
    document.body.dataset.canvas = "kit";

    /** @param {string} b */
    const benefitHtml = (b) => `<div class="rp-product" style="padding:6px 0"><span class="rp-product__tick">${rpGlyph("check")}</span><span class="rp-product__name" style="font-weight:600">${esc(b)}</span></div>`;

    function rateRows() {
      const q = deal.creditApp || {};
      if (!creditLive(deal)) return `<p class="rp-fine" style="text-align:left">Submit the credit application to present the qualified rate.</p>`;
      return `<div class="rp-kv"><div class="rp-kv__row"><span>Agreed rate (structure)</span><span>${esc(String(deal.desk.apr))}%</span></div>
        <div class="rp-kv__row"><span>Qualified rate (${esc(q.lender)})</span><span class="rp-delta">${esc(String(q.approvedApr != null ? q.approvedApr : q.qualifiedApr))}%</span></div></div>`;
    }

    function cardHtml(t) {
      const vsc = sel === "vsc10" || sel === "vsc7";
      return `<section class="rp-card">
        <div class="rp-eyebrow">${esc(t.label)}</div>
        <div class="rp-card__title" role="heading" aria-level="2" style="font-size:22px;letter-spacing:-.02em;margin:6px 0 10px">${esc(t.headline)}${t.key === "rate" && creditLive(deal) ? ` <span class="rp-tag rp-tag--match">Approved</span>` : ""}</div>
        ${t.tag}
        ${t.para}
        ${t.benefits.length ? `<div style="margin-top:8px">${t.benefits.map(benefitHtml).join("")}</div>` : ""}
        ${t.key === "rate" ? rateRows() : ""}
        ${vsc ? `<div class="rp-field" style="margin-top:14px">
          <div class="rp-question" style="display:flex;justify-content:space-between;gap:12px;margin-top:0"><span>Your driving changes the warranty timeline</span><span style="flex:none;white-space:nowrap" id="mpMileVal">${esc(miles.toLocaleString())} mi/yr</span></div>
          <input class="rp-range" id="mpMiles" type="range" min="5000" max="25000" step="2500" value="${esc(String(miles))}" aria-label="Annual mileage">
          <p class="rp-card__line" style="color:var(--rp-muted)" id="mpMileCopy">${mileCopy(sel, miles)}</p>
        </div>` : ""}
        ${t.product ? `<div style="margin-top:14px"><button type="button" class="rp-button-navy" id="mpBudget">Budget impact</button></div>` : ""}
        <button type="button" class="rp-link" id="mpMore">${t.key === "rate" ? "See why this rate is credible" : "More product details"}</button>
      </section>`;
    }

    let buyers = null, buyersOpen = false;
    const sheets = chSheetOpener("fpScrim", "fpSheet", () => { buyersOpen = false; });

    function render() {
      if (!buyersOpen) sheets.close();
      const t = tileInfo(sel);
      const i = tileKeys.indexOf(sel);
      const last = i === tileKeys.length - 1;
      const rail = `<div class="rp-chips rp-chips--rail" role="group" aria-label="Products">${tileKeys.map(k => {
        const ti = tileInfo(k), on = k === sel;
        return `<button type="button" class="rp-chip${on ? " rp-chip--on" : ""}" data-tile="${esc(k)}" aria-pressed="${on}">${rpIconGlyph(ti.icon)}${esc(ti.short)}${visited.has(k) && !on ? `<span class="fp-seen" style="color:var(--rp-green);display:inline-grid" role="img" aria-label="Presented">${rpGlyph("check")}</span>` : ""}</button>`;
      }).join("")}</div>`;
      const dock = chGateDock(`Now presenting ${visited.size} of ${tileKeys.length} · ${esc(t.label)}`,
        `<button type="button" class="rp-primary" id="mpNext">${last ? "Next: Choose a package" : `Next: ${esc(tileInfo(tileKeys[i + 1]).short)}`}</button>`);
      view().innerHTML = chShell({ template: "task", title: name, closeId: "fpClose", closeLabel: "Back to the deal terms", cls: "rp-screen--present rp-screen--gate" },
        `<div class="rp-eyebrow">F&amp;I · ${esc(prog.label)}</div><h1 class="rp-title">Present the protection</h1>
        <div class="rp-filter"><span><b>${esc(name)}</b> &middot; ${esc(v.year + " " + v.make + " " + v.model)}</span><button type="button" class="rp-filter__control ch-hit" id="fpBuyers">${rpIconGlyph("user")}<b>Buyer</b></button></div>
        ${rail}${cardHtml(t)}`, dock, { scrim: "fpScrim", sheet: "fpSheet" });
      chFitDock(".rp-dock");

      $("#fpClose").onclick = backToTerms;
      $("#fpBuyers").onclick = () => { buyersOpen = true; buyers = null; render(); };

      $$("[data-tile]").forEach(b => b.onclick = () => { sel = b.dataset.tile; visited.add(sel); render(); });
      const railEl = $("#view .rp-chips--rail"), onChip = railEl && $(".rp-chip--on", railEl);
      if (railEl && onChip && railEl.scrollWidth > railEl.clientWidth) {
        const r = railEl.getBoundingClientRect(), tr = onChip.getBoundingClientRect();
        railEl.scrollLeft += (tr.left - r.left) - (r.width - tr.width) / 2;
      }

      $("#mpNext").onclick = () => {
        if (last) return toOptions();
        sel = tileKeys[i + 1]; visited.add(sel); render();
      };

      const mpMiles = $("#mpMiles");
      if (mpMiles) mpMiles.oninput = () => {
        miles = parseInt(mpMiles.value, 10);
        $("#mpMileVal").textContent = miles.toLocaleString() + " mi/yr";
        $("#mpMileCopy").innerHTML = mileCopy(sel, miles);
      };

      const budgetBtn = $("#mpBudget");
      if (budgetBtn) budgetBtn.onclick = () => {
        const b = mdBudget(t.product, term);
        sheets.open(`${chSheetHead("Monthly / daily budget")}
          <div class="rp-kv"><div class="rp-kv__row"><span>Monthly</span><span>${esc(money(b.monthly))}</span></div><div class="rp-kv__row"><span>Daily</span><span>${esc(money(b.daily))}</span></div></div>
          <p class="rp-fine">≈ ${esc(money(b.daily))} a day over ${esc(String(term))} months.</p>
          <button type="button" class="rp-primary" data-sheet-close>Back to product</button>`);
      };

      $("#mpMore").onclick = () => sheets.open(`${chSheetHead(t.label)}
        ${t.tag}
        ${t.para}
        <div style="margin:8px 0 14px">${t.benefits.map(benefitHtml).join("")}</div>
        <button type="button" class="rp-primary" data-sheet-close>${t.key === "rate" || t.key === "term" ? "Done" : "Back to product"}</button>`);

      if (buyersOpen) { if (buyers) buyers.open(); else buyers = buyersKitSheet(deal, sheets, reopen => { if (reopen) buyersOpen = true; render(); }); }
    }

    render();
  });

  return { tileInfo, mdBudget, mileCopy };
})();
