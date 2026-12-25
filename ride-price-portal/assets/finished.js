"use strict";
const RIDE_PRICE_FINISHED = (function () {
  const BUYERS_KEPT = "This deal is finalized, so its buyers can’t change";
  const CLOSED_SCREENS = ["vehicles", "desk", "agreement", "credit", "trade", "payoff"];
  /** @param {ReturnType<typeof Store.deal>} deal */
  function isFinished(deal) { return !!deal && (deal.stage === "complete" || dealFinalized(deal)); }
  function errandOver(/** @type {any} */ errand) { return errand?.kind === "cobuyer" && isFinished(Store.deal(errand.dealId)); }
  /** @param {any} drafts */
  function coBuyerScans(drafts) {
    return Object.keys(drafts || {}).filter((key) => errandOver(key.startsWith("cobuyer:") ? { kind: "cobuyer", dealId: key.slice(8) } : key === "unassigned" ? drafts[key]?.mission : null));
  }
  /** @param {string} hash */
  function isClosed(hash) {
    const [, screen = "", id = ""] = hash.split("/");
    return CLOSED_SCREENS.includes(screen) && isFinished(Store.deal(decodeURIComponent(id)));
  }
  /** @param {string} hash */
  function leave(hash) {
    if (!isClosed(hash)) return false;
    redirect(`#/jacket/${hash.split("/")[2]}`);
    return true;
  }
  /** @param {ReturnType<typeof Store.deal>} deal @param {() => void} redraw */
  function late(deal, redraw) {
    return (/** @type {Event} */ e) => {
      if (!isFinished(deal) || !(e.target instanceof Element) || !e.target.closest("button:not([data-sheet-close])")) return;
      e.stopImmediatePropagation();
      redraw();
    };
  }
  /** @param {any} buyer @param {any} coBuyer @param {any} removed */
  function buyers(buyer, coBuyer, removed) {
    const row = (/** @type {string} */ heading, /** @type {any} */ who, /** @type {string} */ role, /** @type {string[]} */ more = []) => who ? `<div class="rp-section">${heading}</div><div class="rp-buyer" role="group" aria-label="${esc(`${who.first} ${who.last}`)}"><span class="rp-row__body"><span class="rp-buyer__name">${esc(`${who.first} ${who.last}`)}</span>
      ${[contactLine(who) || "no contact on file", ...more].map(line => `<span class="rp-buyer__meta">${esc(line)}</span>`).join("")}</span>
      <span class="rp-buyer__role${role === "Primary" ? "" : " rp-buyer__role--co"}">${role}</span></div>` : "";
    return `${chSheetHead("Buyers on this deal")}<p class="rp-sheet__sub">${BUYERS_KEPT}</p>
      ${row("Primary buyer", buyer, "Primary")}${row("Co-buyer", coBuyer, "Co-buyer")}
      ${coBuyer || !removed ? "" : row("Removed from this deal", Store.customer(removed.customerId), "Removed", removed.withdrew)}`;
  }
  return { isFinished, errandOver, coBuyerScans, isClosed, leave, late, buyers, BUYERS_KEPT };
})();
