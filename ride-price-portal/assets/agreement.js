const RIDE_PRICE_AGREEMENT = (function () {
  const PARTY_LABELS = { name: "Name", dob: "Date of birth", license: "Driver's license", address: "Address", phone: "Phone", email: "Email" };
  const signsAgainAs = (x) => x.key === "name" ? `as ${(x.said || x).now}` : `with ${x.now}`;
  function summaryOf(dealType = "finance", r = { payment: 0, totalDue: 0, onePayTotal: 0, term: 0, miles: 0, apr: 0 }) {
    const isCash = dealType === "cash", onePay = dealType === "onepay", isLease = dealType === "lease" || onePay;
    return {
      label: isCash ? "Estimated total due" : onePay ? "Due at signing — One Pay" : "Base monthly payment",
      amount: isCash ? money(r.totalDue) : onePay ? money(r.onePayTotal) : money(r.payment),
      unit: isCash || onePay ? "total" : "/ mo",
      meta: isCash ? "Cash purchase"
        : onePay ? `${esc(String(r.term))} months · ${esc(r.miles.toLocaleString())} mi/yr · One-Pay Lease`
        : isLease ? `${esc(String(r.term))} months · ${esc(r.miles.toLocaleString())} mi/yr · Lease`
        : `${esc(String(r.term))} months · ${esc(String(r.apr))}% APR · Finance`
    };
  }
  route("agreement/:id", ({ id }) => {
    const deal = Store.deal(id); if (!deal || !deal.stock) return redirect("#/deals");
    const signed = !!(deal.basePayment && deal.basePayment.signedAt);
    if (!signed) {
      if (settleDeskChoice(deal)) saveSoft();
      const k = deal.desk || {};
      if ((k.customerChose && deskApproval(deal) !== "approved") || (k.approvalRequestedAt && !k.approvedAt) || k.sentBack || k.choiceCleared) return redirect(`#/desk/${deal.id}`);
    }
    const v = Store.vehicle(deal.stock);
    const c = Store.customer(deal.customerId);
    const snap = signed && deal.basePayment.snapshot ? deal.basePayment.snapshot : null;
    const r = snap || RIDE_PRICE_CALC.calc(deal, v);
    const frozen = (k, live) => (snap && snap[k] != null ? snap[k] : live);
    const dealType = frozen("dealType", deal.dealType);
    const isLease = dealType === "lease" || dealType === "onepay";
    const isCash = dealType === "cash";
    const leadFirst = RIDE_PRICE_DATA.dealership.teamLead.split(" ")[0];
    const locked = !signed && deskApproval(deal) !== "approved";
    const nextStep = isCash ? "Finance Menu" : "Credit application unlocked";

    renderChrome("Base Payment Agreement", "", "");
    document.body.dataset.screen = "desk";
    document.body.dataset.canvas = "kit";

    const { label: sumLabel, amount: sumAmt, unit, meta: sumMeta } = summaryOf(dealType, r);
    const custName = c.first + " " + c.last, buyerLabel = buyerName(deal, c);
    const sigName = signed ? (deal.basePayment.sigName || custName) : custName;
    const shown = snap && snap.buyer ? snap.buyer : partyOf(c);
    const changes = signed ? signedChanges(deal) : [];
    const again = signed ? mustSignAgain(deal) : [];
    const buyers = 1 + (deal.coBuyerId && Store.customer(deal.coBuyerId) ? 1 : 0);
    const signedOn = new Date(signed ? deal.basePayment.signedAt : Date.now());
    const kv = (label, val, strong, attrs) => `<div class="rp-kv__row"${attrs ? " " + attrs : ""}><span>${label}</span><span${strong ? ` style="font-weight:760"` : ""}>${val}</span></div>`;
    const tile = (glyph) => `<span class="rp-tile">${rpIconGlyph(glyph)}</span>`;
    const script = `font-family:'Brush Script MT','Segoe Script',cursive;font-size:30px;color:var(--rp-ink)`;
    const status = signed ? (again.length ? ["rp-status--warn", "Sign again"] : ["rp-status--positive", "Signed"]) : locked ? ["rp-status--warn", "Needs approval"] : ["", "Ready to sign"];
    const hero = `<div class="rp-price" id="bpHero"><div class="rp-price__label">${esc(sumLabel)}</div>
      <div class="rp-price__amount" id="bpAmount">${esc(sumAmt)}<small>${esc(unit)}</small></div>
      <div class="rp-price__terms">${sumMeta}</div>
      ${signed ? "" : `<button type="button" class="rp-price__action" id="bpRedesk">Redesk payment</button>`}</div>`;
    const vehLine = `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:-6px 0 16px">
      <span class="rp-card__line" style="margin:0">${esc(v.year + " " + v.make + " " + v.model)}</span>
      <span class="rp-status${status[0] ? " " + status[0] : ""}" id="bpStatus">${status[1]}</span></div>`;
    const partyDay = dayWords(signedOn);
    const biz = dealBusiness(deal);
    const parties = `<h2 class="rp-section">Agreement between</h2><div class="rp-group" id="bpParties">
      <div class="rp-row">${tile("user")}<span class="rp-row__body"><span class="rp-row__title">${esc(biz ? biz.name : partyName(shown))}</span>
        <span class="rp-row__sub">${biz ? esc(signedByLine(deal, c)) + "<br>" : ""}${[shown.phone, shown.email].filter(Boolean).map(esc).join(" · ")}<br>${esc(shown.address)}, ${esc(shown.city)}, ${esc(shown.state)} ${esc(shown.zip)}</span></span></div>
      <div class="rp-row">${tile("bank")}<span class="rp-row__body"><span class="rp-row__title">${esc(Store.s.advisor)} — ${esc(RIDE_PRICE_DATA.dealership.name)}</span>
        <span class="rp-row__sub">${esc(RIDE_PRICE_DATA.dealership.phone)}<br>${esc(RIDE_PRICE_DATA.dealership.address)} · ${esc(partyDay)}</span></span></div></div>`;
    const changedHtml = changes.length ? changedCard("bpChanged", `Changed since ${c.first} signed`,
      changes.map((x) => ({ label: PARTY_LABELS[x.key], now: x.now, src: `Signed as ${x.was}` }))) : "";
    const rebates = frozen("rebates", deal.trade.rebates || 0), tradeValue = frozen("tradeValue", deal.trade.value || 0);
    const payRow = (label, val) => kv(label, val, true, "data-pay");
    const atSigning = r.taxes && r.taxes.atSigning ? leaseTaxAt(r) : null;
    const taxRow = atSigning ? kv(esc(atSigning.label), money(atSigning.amount)) : "";
    const terms = `<h2 class="rp-section">The terms</h2><div class="rp-kv" id="bpTerms">
      ${kv("Deal type", esc(DEAL_TYPES[dealType]))}
      ${!isCash && !isLease ? kv("Term / APR", `${esc(String(r.term))} months / ${esc(String(r.apr))}%`) : ""}
      ${isLease ? kv("Term / Miles", `${esc(String(r.term))} months / ${esc(r.miles.toLocaleString())} mi-yr`) : ""}
      ${kv("MSRP", money(frozen("msrp", v.msrp)))}
      ${kv("Your price", money(frozen("selling", v.selling + v.includedOptions)))}
      ${kv("Accessories", money(r.accessories))}
      ${kv("Your price with accessories", money(r.yourPrice), true)}
      ${rebates ? kv("Rebates", "−" + money(rebates)) : ""}
      ${tradeValue ? kv("Trade value / payoff", `${money(tradeValue)} / ${money(frozen("tradePayoff", deal.trade.payoff || 0))}`) : ""}
      ${isLease ? kv("Residual (lease end value)", money(r.residual)) : ""}
      ${kv("Total taxes &amp; fees", money((r.taxes.total || 0) + (r.fees != null ? r.fees : RIDE_PRICE_CALC.totalFees())))}
      ${!isCash && !isLease ? kv("Down payment", money(frozen("downPayment", deal.desk.downPayment)))
        + kv("Total amount financed", money(r.amountFinanced), true)
        + payRow(`${esc(String(r.term))} monthly payments (inc. taxes)`, money(r.payment)) : ""}
      ${dealType === "lease" ? kv("Due at signing", money(frozen("dueAtSigning", deal.desk.dueAtSigning)))
        + taxRow
        + payRow(`${esc(String(r.term))} monthly payments${atSigning ? "" : " (inc. taxes)"}`, money(r.payment)) : ""}
      ${dealType === "onepay" ? taxRow + payRow("One-pay total due at signing", money(r.onePayTotal)) : ""}
      ${isCash ? payRow("Total due", money(r.totalDue)) : ""}
      ${r.owedToCustomer > 0 ? kv("Owed to you", money(r.owedToCustomer), true, `id="bpOwed"`) : ""}</div>`;
    const ack = `<div class="rp-agreement" id="bpAck" style="max-height:none">I/We have agreed to an approximate base payment structure per the terms above. I/We understand these payment terms are based on a standard rate and are subject to the dealership's ability to obtain approval of the lending institution — the rate may be higher or lower based on my credit score and other factors lenders use in approving financing. <strong>This is a ballpark structure, not a purchase.</strong></div>`;
    const sign = signed
      ? `<div class="rp-hero" id="bpSigned"><div class="rp-hero__mark">${rpGlyph("check")}</div>
          <div class="rp-hero__title">${esc(partyName(shown))} acknowledged the base terms</div>
          <div class="rp-hero__sub">Signed ${esc(dayWords(signedOn) + " · " + signedOn.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }))}</div></div>
        <div class="rp-signature" id="bpSigShown" style="${script}">${esc(sigName)}</div>
        <div class="rp-group" style="margin-top:14px">
          <a class="rp-row" id="bpPrintRow" href="#/print/${esc(deal.id)}/agreement">${tile("page")}<span class="rp-row__body"><span class="rp-row__title">Print for deal folder</span><span class="rp-row__sub">Open the printable agreement</span></span><span class="rp-row__chevron"></span></a>
          <button type="button" class="rp-row" id="bpRedeskRow" style="width:100%">${tile("swap")}<span class="rp-row__body"><span class="rp-row__title">Redesk payment</span><span class="rp-row__sub">Voids this signature and reopens desking</span></span><span class="rp-row__chevron"></span></button>
        </div>`
      : `<h2 class="rp-section">Sign agreement</h2>${locked ? `
        <div class="rp-notice rp-notice--working" id="bpNeedsApproval" role="status"><strong>Needs ${esc(leadFirst)}&rsquo;s approval</strong>${esc(leadFirst)} approves the numbers before ${esc(c.first)} signs. On the pencil, present them to ${esc(c.first)} and submit ${esc(c.first)}&rsquo;s choice.</div>
        <button type="button" class="rp-link" id="bpToPencil">Open the pencil</button>` : ""}
        <div class="rp-field" id="bpSigField"><label class="rp-field__label" for="bpSig">Type name to sign</label>
          <input class="rp-field__input" type="text" id="bpSig" value="${esc(sigName)}" autocomplete="off"${locked ? " disabled" : ""}></div>
        <div class="rp-signature" id="bpPreview" style="${script}">${esc(sigName)}</div>
        <p class="rp-fine" style="text-align:left">The typed name is recorded as the acknowledgement signature for this base payment structure.</p>`;
    const figure = `Base payment · ${esc(sumAmt)} ${esc(unit)} · `;
    const note = signed && again.length ? figure + esc(signedWords(again[0]))
      : signed ? `Next step · ${esc(nextStep)}`
      : figure + `${locked ? `Needs ${esc(leadFirst)}&rsquo;s approval` : "Ready for acknowledgement"}`;
    const dock = chGateDock(note, signed && again.length ? `<button type="button" class="rp-primary" id="bpSignAgain">Sign again</button>`
      : `<button type="button" class="rp-primary" id="bpDockGo"${locked ? " disabled" : ""}>${signed ? "Continue" : "Sign agreement"}</button>`);

    view().innerHTML = chShell({ template: "task", title: buyerLabel, closeId: "bpClose", closeLabel: "Back to the pencil", cls: "rp-screen--gate" },
      `<div class="rp-eyebrow">Desking</div><h1 class="rp-title">Base payment agreement</h1>
      <div class="rp-chiprow"><button type="button" class="rp-chip" data-buyers="${esc(deal.id)}">${rpGlyph("customers")}Buyers · ${buyers}</button>${chJacketChip(deal)}</div>
      ${hero}${vehLine}${changedHtml}${parties}${terms}${ack}${sign}`, dock, { scrim: "bpScrim", sheet: "bpSheet" });
    chFitDock(".rp-dock");
    const sheets = chSheetOpener("bpScrim", "bpSheet");
    $("#bpClose").onclick = () => navigate(`#/desk/${deal.id}`);
    const toPencil = $("#bpToPencil");
    if (toPencil) toPencil.onclick = () => navigate(`#/desk/${deal.id}`);

    const sig = $("#bpSig");
    const sigErr = (on) => {
      const f = $("#bpSigField");
      f.classList.toggle("rp-field--error", on);
      const e = $("#bpSigErr", f);
      if (on && !e) f.insertAdjacentHTML("beforeend", `<div class="rp-field__err" id="bpSigErr">Type the name to sign</div>`);
      if (!on && e) e.remove();
    };
    if (sig) sig.oninput = (e) => { $("#bpPreview").textContent = e.target.value; if (e.target.value.trim()) sigErr(false); };

    const signAgain = $("#bpSignAgain");
    if (signAgain) signAgain.onclick = () => {
      const x = mustSignAgain(deal)[0];
      if (!x) { router(); return; }
      const who = c.first, M = deal.menu || {};
      const menuDone = !!(deal.signoff || M.approvalRequestedAt || M.termsPresented || M.selectedProgram || M.ackSigned);
      chDialog(sheets, `Sign ${who}’s agreement again?`,
        `${who} signed ${signedAs(x)}. ${who} signs again ${signsAgainAs(x)}, at the same ${sumAmt}${unit === "total" ? "" : " / mo"}${menuDone ? ", and the Finance Menu is done again" : ""}.`,
        "Sign again", () => {
          if (!mustSignAgain(deal).length) { router(); return; }
          setAsideSignature(deal, x.key);
          Store.save(); router();
        }, "Not now");
    };
    const dockGo = $("#bpDockGo");
    if (dockGo) dockGo.onclick = () => {
      if (signed) return navigate(isCash ? `#/menu/${deal.id}` : `#/credit/${deal.id}`);
      if (deskApproval(deal) !== "approved") return;
      const name = sig.value.trim();
      if (!name) { sigErr(true); sig.focus(); return; }
      deal.basePayment = { signedAt: new Date().toISOString(), sigName: name, snapshot: agreementSnapshot(deal, v, r) };
      deal.stage = isCash || creditLive(deal) ? "menu" : "credit"; Store.save(); router();
    };

    const redesk = () => sheets.open(`${chSheetHead(signed ? "Void signature and redesk?" : "Return to desking?")}
      <p class="rp-sheet__sub">${signed
        ? `Redesking voids the signed base payment agreement. ${esc(c.first)} will need to review and sign the new structure before ${isCash ? "the Finance Menu" : "the credit application"} can continue.`
        : "Return to Calculate Payments to change the base structure before the customer signs."}</p>
      <div class="rp-value"><div class="rp-value__eyebrow">${esc(sumLabel)}</div><div class="rp-value__amount">${esc(sumAmt)}</div><div class="rp-value__sub">${sumMeta}</div></div>
      <button type="button" class="rp-dialog__button rp-dialog__button--destructive" id="bpRedeskGo" style="width:100%;height:52px;border-radius:15px;margin-top:14px">${signed ? "Void &amp; redesk" : "Redesk payment"}</button>
      <button type="button" class="rp-link ch-hit" id="bpSheetCancel" data-sheet-close>Cancel</button>`, (sh) => {
      $("#bpRedeskGo", sh).onclick = () => {
        if (signed) setAsideSignature(deal, "redesk");
        else { deal.basePayment = null; if (["signed", "credit"].includes(deal.stage)) deal.stage = "desking"; }
        Store.save(); navigate(`#/desk/${deal.id}`);
      };
    });
    const redeskBtn = $("#bpRedesk"); if (redeskBtn) redeskBtn.onclick = redesk;
    const redeskRow = $("#bpRedeskRow"); if (redeskRow) redeskRow.onclick = redesk;
  });
  return { summaryOf, signsAgainAs };
})();
