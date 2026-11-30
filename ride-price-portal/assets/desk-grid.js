/* Ride Price Portal — the desk's Payment options grid (the maths only) */
"use strict";

/* Step 3 of the owner's Desking plan (2026-11-28): the grid's maths came out of app.js's desk route into this
   file, unchanged to the cent (harness/moneypin.mjs pins it). It works out which rows and terms the grid has, what
   each cell pays, which cells are offered and which one is Recommended. It draws nothing and saves nothing: app.js
   draws the grid from what these functions return.

   Every cell is the real calculator (RIDE_PRICE_CALC.finance, or .lease on a lease) run on a copy of the deal, so a
   cell can never drift from the pencil it sits under, and the deal itself is never changed.

   A lease has a grid of its own (the owner's answer B on Desking's DK-196, 2026-11-27): lease terms across, and what
   is due at signing down the side where a loan has cash down. Each function below answers for the deal it is handed:
   a lease deal gets the lease grid, every other deal the finance grid. Cash and One Pay keep one figure, and app.js
   draws no grid for them.

   The shapes, for reading (there is no build step and no type checker; these are notes):
     Deal     the deal as the Store keeps it; this file reads deal.dealType, deal.desk.downPayment and deal.desk.term
              (on a lease, deal.desk.dueAtSigning and deal.desk.leaseTerm), and the calculator reads the rest
     Vehicle  the car on the deal, as RIDE_PRICE_DATA lists it
     Result   what RIDE_PRICE_CALC.finance or .lease returns: { dealType, payment, cashBeyond, ... }
     Cell     { down: number, term: number, payment: number, beyond: boolean, bank: boolean }
              down:   the row's cash down; on a lease, the row's amount due at signing
              beyond: the row asks more cash than the deal can take, so the cell is not offered (DK-026)
              bank:   the loan is under RIDE_PRICE_DATA.bankApprovalUnder, so it is subject to bank approval */
const RIDE_PRICE_GRID = (function () {

  /* three terms across, three cash-down rows. Three columns, never four — three is a choice, four is a
     spreadsheet (§15). TERMS are the board's three, shown whenever the pencil's term is not one the store quotes */
  const TERMS = Object.freeze([48, 60, 72]);
  const DOWNS = Object.freeze([1000, 3000, 5000]);
  /* a lease's three rows, due at signing (DK-196 B): nothing, $1,000 and $3,000 */
  const LEASE_DOWNS = Object.freeze([0, 1000, 3000]);
  const isLease = (deal) => deal.dealType === "lease";

  /* the columns the grid shows: three of the finance terms the store quotes (RIDE_PRICE_DATA.financeTerms, 36 to 84),
     centred on the pencil's term (the owner's answer B on Desking's DK-204, 2026-11-27). At either end there is no
     term to centre on, so the three stop at the end (his answer A on DK-204b, 2026-11-28): Ashley pencils 84 months
     and John sees 60, 72 and 84; she pencils 36 and he sees 36, 48 and 60; 60 still shows 48, 60 and 72.
     @param {Deal} deal  @returns {ReadonlyArray<number>} */
  function terms(deal) {
    if (isLease(deal)) return leaseTerms(deal);
    const all = RIDE_PRICE_DATA.financeTerms, at = all.indexOf(deal.desk.term);
    if (at < 0 || all.length < 3) return TERMS;
    const from = Math.min(Math.max(at - 1, 0), all.length - 3);
    return Object.freeze(all.slice(from, from + 3));
  }

  /* a lease's columns: the first three terms the store quotes, 24, 36 and 39 months (DK-196 B). A lease pencilled
     past them moves the three along so its own term is the last: at 48 months John sees 36, 39 and 48, never a
     fourth column (the owner's answer A on DK-205b, 2026-11-28).
     @param {Deal} deal  @returns {ReadonlyArray<number>} */
  function leaseTerms(deal) {
    const all = RIDE_PRICE_DATA.leaseTerms, at = all.indexOf(deal.desk.leaseTerm);
    const from = at > 2 ? at - 2 : 0;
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
    /* a lease keeps the same rule on what is due at signing: $0, $1,000 and $3,000, or the pencil's own amount in
       the middle */
    const board = isLease(deal) ? LEASE_DOWNS : DOWNS;
    const down = (isLease(deal) ? deal.desk.dueAtSigning : deal.desk.downPayment) || 0;
    if (board.includes(down)) return board;
    return down >= 2000 ? [down - 2000, down, down + 2000] : [down, down + 2000, down + 4000];
  }

  /* one cell: the deal financed at this cash down and term, on a copy; a lease, leased at this amount due at signing
     and this term, with its miles and the way its New York tax is paid left as pencilled.
     @param {Deal} deal  @param {Vehicle} v  @param {number} down  @param {number} term  @returns {Result} */
  function cell(deal, v, down, term) {
    const clone = JSON.parse(JSON.stringify(deal));
    if (isLease(deal)) {
      clone.desk.dueAtSigning = down; clone.desk.leaseTerm = term;
      return RIDE_PRICE_CALC.lease(clone, v);
    }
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
     Otherwise $1,000 down over 60 months ($1,000 due at signing over 36 on a lease), else the first cell offered;
     none at all when every row asks more cash than the deal can take, and the pencil says so first.
     @param {Deal} deal  @param {Vehicle} v  @returns {Cell|null} */
  function recommended(deal, v) {
    const offered = cells(deal, v).filter((x) => !x.beyond);
    if (!offered.length) return null;
    const lease = isLease(deal);
    const down = lease ? deal.desk.dueAtSigning : deal.desk.downPayment, term = lease ? deal.desk.leaseTerm : deal.desk.term;
    return offered.find(x => x.down === down && x.term === term)
      || offered.find(x => x.down === 1000 && x.term === (lease ? 36 : 60)) || offered[0];
  }

  return { TERMS, DOWNS, LEASE_DOWNS, bankApproval, terms, downs, cell, cells, recommended };
})();
