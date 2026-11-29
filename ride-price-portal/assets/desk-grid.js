/* Ride Price Portal — the desk's Payment options grid (the maths only) */
"use strict";

/* Step 3 of the owner's Desking plan (2026-11-28): the grid's maths came out of app.js's desk route into this
   file, unchanged to the cent (harness/moneypin.mjs pins it). It works out which rows and terms the grid has, what
   each cell pays, which cells are offered and which one is Recommended. It draws nothing and saves nothing: app.js
   draws the grid from what these functions return.

   Every cell is the real calculator (RIDE_PRICE_CALC.finance) run on a copy of the deal, so a cell can never drift
   from the pencil it sits under, and the deal itself is never changed.

   The shapes, for reading (there is no build step and no type checker; these are notes):
     Deal     the deal as the Store keeps it; this file reads deal.desk.downPayment and deal.desk.term, and the
              calculator reads the rest
     Vehicle  the car on the deal, as RIDE_PRICE_DATA lists it
     Result   what RIDE_PRICE_CALC.finance returns: { dealType, payment, amountFinanced, cashBeyond, ... }
     Cell     { down: number, term: number, payment: number, beyond: boolean, bank: boolean }
              beyond: the row asks more cash down than the deal can take, so the cell is not offered (DK-026)
              bank:   the loan is under RIDE_PRICE_DATA.bankApprovalUnder, so it is subject to bank approval */
const RIDE_PRICE_GRID = (function () {

  /* three terms across, three cash-down rows. Three columns, never four — three is a choice, four is a
     spreadsheet (§15). TERMS are the board's three, shown whenever the pencil's term is not one the store quotes */
  const TERMS = Object.freeze([48, 60, 72]);
  const DOWNS = Object.freeze([1000, 3000, 5000]);

  /* the columns the grid shows: three of the finance terms the store quotes (RIDE_PRICE_DATA.financeTerms, 36 to 84),
     centred on the pencil's term (the owner's answer B on Desking's DK-204, 2026-11-27). At either end there is no
     term to centre on, so the three stop at the end (his answer A on DK-204b, 2026-11-28): Ashley pencils 84 months
     and John sees 60, 72 and 84; she pencils 36 and he sees 36, 48 and 60; 60 still shows 48, 60 and 72.
     @param {Deal} deal  @returns {ReadonlyArray<number>} */
  function terms(deal) {
    const all = RIDE_PRICE_DATA.financeTerms, at = all.indexOf(deal.desk.term);
    if (at < 0 || all.length < 3) return TERMS;
    const from = Math.min(Math.max(at - 1, 0), all.length - 3);
    return Object.freeze(all.slice(from, from + 3));
  }

  /* a loan under $10,000 is subject to bank approval: the owner's note of 2026-09-28, since each bank sets its own
     minimum by the term and the loan's value.
     @param {Result|null|undefined} r  @returns {boolean} */
  function bankApproval(r) {
    return !!r && r.dealType === "finance" && r.amountFinanced > 0 && r.amountFinanced < RIDE_PRICE_DATA.bankApprovalUnder;
  }

  /* the rows the grid shows: the board's three, unless the pencil's cash down is not one of them. Then it is the
     middle row, with $2,000 less and $2,000 more beside it, so three rows stay three (the owner's answer A of
     2026-09-28, Desking's DK-034: the $8,000 down Ashley pencilled became the grid's $1,000 when John chose). Under
     $2,000 it is the first row, since no row goes below $0.
     @param {Deal} deal  @returns {ReadonlyArray<number>} */
  function downs(deal) {
    const down = deal.desk.downPayment || 0;
    if (DOWNS.includes(down)) return DOWNS;
    return down >= 2000 ? [down - 2000, down, down + 2000] : [down, down + 2000, down + 4000];
  }

  /* one cell: the deal financed at this cash down and term, on a copy.
     @param {Deal} deal  @param {Vehicle} v  @param {number} down  @param {number} term  @returns {Result} */
  function cell(deal, v, down, term) {
    const clone = JSON.parse(JSON.stringify(deal));
    clone.dealType = "finance";
    clone.desk.downPayment = down; clone.desk.term = term;
    return RIDE_PRICE_CALC.finance(clone, v);
  }

  /* every cell, row by row, each of the grid's terms across. A row whose cash down is more than the deal can take is no choice at
     all: its cells are not offered (the owner's answer C of 2026-09-28, Desking's DK-026).
     @param {Deal} deal  @param {Vehicle} v  @returns {Cell[]} */
  function cells(deal, v) {
    const out = [];
    const across = terms(deal);
    downs(deal).forEach(down => across.forEach(term => { const r = cell(deal, v, down, term);
      out.push({ down, term, payment: r.payment, beyond: r.cashBeyond > 0, bank: bankApproval(r) }); }));
    return out;
  }

  /* The recommended cell is the one Ashley pencilled, as the kit draws it. It followed the payment the customer
     named until the owner's cut of 2026-10-05 took that field off the Game plan; the grid's rows already centre on
     the pencil's cash down (DK-034), so the pencilled cell is always on it unless the deal cannot take its cash.
     Otherwise $1,000 down over 60 months, else the first cell offered; none at all when every row asks more cash
     than the deal can take, and the pencil says so first.
     @param {Deal} deal  @param {Vehicle} v  @returns {Cell|null} */
  function recommended(deal, v) {
    const offered = cells(deal, v).filter((x) => !x.beyond);
    if (!offered.length) return null;
    return offered.find(x => x.down === deal.desk.downPayment && x.term === deal.desk.term)
      || offered.find(x => x.down === 1000 && x.term === 60) || offered[0];
  }

  return { TERMS, DOWNS, bankApproval, terms, downs, cell, cells, recommended };
})();
