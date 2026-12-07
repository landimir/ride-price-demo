const RIDE_PRICE_DOCREVIEW = (function () {
  const VERIFIED_BY = new Map([["sort", "Simulated"], ["scan", "Marker read"], ["esign", "Signed in the app"], ["client", "Reviewed"], ["app", "Recorded by the app"]]);
  const verifiedBy = (how = "") => VERIFIED_BY.get(how) || "Marked received";

  function sidesOf(m = { minPages: 1, sub: "" }, pages = 1) {
    return m.minPages === 2 && /front and back/i.test(m.sub || "")
      ? ["Front", "Back"]
      : Array.from({ length: Math.max(pages, m.minPages || 1) }, (_, i) => `Page ${i + 1}`);
  }

  function sourceOf(via = [""]) {
    const adv = via.filter(x => x === "advisor").length;
    if (adv === 0) return "Customer upload";
    if (adv === via.length) return "Advisor capture";
    return "Customer upload + advisor capture";
  }

  async function drReviewLicense(deal, customerId, expected) {
    const sameContext = () => licenseContextValid(deal, customerId, expected);
    if (!sameContext()) { toast("The buyer or receipt changed. Reopen the document."); return null; }
    const record = clientRecord(deal, "form-license", customerId);
    const photos = clientPhotos(deal.id, "form-license", customerId).slice();
    if (record?.state !== "received" || !record?.sides?.front || !record?.sides?.back || !record.receiptRevision || photos.length !== 2 || photos.some(u => !u)) {
      toast("Capture both sides before reviewing the license."); return null;
    }
    const usable = await Promise.all(photos.map(url => {
      const img = new Image(); img.src = url;
      return img.decode().then(() => img.naturalWidth > 0 && img.naturalHeight > 0, () => false);
    }));
    if (!usable.every(Boolean)) { toast("Capture both sides again before reviewing the license."); return null; }
    if (!sameContext() || photos.some((u,i) => clientPhotos(deal.id,"form-license",customerId)[i] !== u)) { toast("The buyer or receipt changed. Reopen the document."); return null; }
    const previous = JSON.parse(JSON.stringify(deal.jacket));
    try {
      const at = new Date().toISOString();
      record.review = { customerId, receiptRevision: record.receiptRevision, reviewedAt: at, by: roleName() };
      record.state = "accepted"; record.acceptedAt = at; record.rejectedReason = null;
      syncLicenseReceipt(deal); Store.save();
      if (["Upload was not saved. Try again.", "Review was not saved. Try again.",
        "License received — awaiting review.", "License sides received. Review needed.",
        "Batch saved. License review pending."
      ].includes($("#toast")?.textContent)) { clearTimeout(toastTimer); $("#toast").remove(); }
      return { ok: true };
    } catch { deal.jacket = previous; const restored = clientRecord(deal,"form-license",customerId); Object.keys(record).forEach(k=>delete record[k]);Object.assign(record,restored);setClientRecord(deal,"form-license",customerId,record);toast("Review was not saved. Try again.");return null; }
  }

  route("docreview/:id/:docId", documentReviewView);
  route("docreview/:id/:docId/:customerId", documentReviewView);
  function documentReviewView({ id, docId, customerId }) {
    const deal = Store.deal(id); if (!deal) return redirect("#/deals");
    const d = docMeta(docId); const m = clientMeta(docId);
    if (!d || !m) return redirect("#/jacket/" + id);
    const license = docId === "form-license";
    const subjectId = customerId || deal.customerId;
    const c = Store.customer(subjectId);
    if (license && (!c || !licenseBuyerIds(deal).includes(subjectId))) return redirect("#/jacket/" + id);
    const viewerPrimaryId = deal.customerId, viewerCoBuyerId = deal.coBuyerId || null;
    function requireViewerSubject() {
      if (!license || (Store.deal(id) === deal && Store.customer(subjectId) === c && deal.customerId === viewerPrimaryId && (deal.coBuyerId || null) === viewerCoBuyerId && licenseBuyerIds(deal).includes(subjectId))) return true;
      toast("The buyer changed. Reopen the document.");
      return false;
    }

    const st = { side: 0, zoom: 1, reviewing: false, dead: false, filing: null, filingSince: 0, fileProblem: null, redraw: false };
    const sheets = chSheetOpener("drvScrim", "drvSheet", () => { if (st.redraw && live()) render(); });
    let mine = null;
    const live = () => !st.dead && !!mine && document.contains(mine);
    const sheetUp = () => { const sh = $("#drvSheet"); return !!sh && !sh.hidden; };

    const rec = () => clientRecord(deal, docId, subjectId) || null;
    const urls = () => clientPhotos(deal.id, docId, subjectId);
    const captured = () => {
      const r = rec();
      if (!r || r.state === "requested") return 0;
      return (r.pages || r.draftPages) || urls().length || 0;
    };
    const pageCount = () => Math.max(1, captured(), m.minPages || 1);
    const sideNames = () => sidesOf(m, pageCount());
    const missingIdx = () => {
      const r = rec(); if (!r || r.state === "requested") return license ? 0 : -1;
      const need = m.minPages || 1;
      return captured() < need ? captured() : -1;
    };

    const closeSheet = () => sheets.close();
    const contextChanged = () => toast("The license context changed. Reopen the document.");
    const toggleZoom = () => { st.zoom = st.zoom > 1 ? 1 : 1.6; };
    const paused = new AbortController();
    document.addEventListener("animationend", (ev) => {
      if (ev.animationName !== "rp-later" || !live()) return;
      if (ev.target instanceof Element && ev.target.id === "drvFiling") { if (st.filing) show(); return; }
      const n = $("#drvSlow"); if (n && !$("#drvSheet").hidden) n.hidden = false;
    }, { signal: paused.signal });
    const teardown = () => {
      if (KEPT_SCREEN === teardown) KEPT_SCREEN = null;
      st.dead = true; lockSheet(false); closeSheet(); window.removeEventListener("hashchange", teardown);
      window.removeEventListener("ride-price:kept", onKept);
      paused.abort();
      if (st.fileProblem) { const p = st.fileProblem; st.fileProblem = null; keepAway(p); }
    };
    window.addEventListener("hashchange", teardown);
    keptScreen(teardown);
    const openSheet = (html, onMount) => sheets.open(html, onMount);

    function status() {
      const r = rec(), done = jacketState(deal, docId), miss = missingIdx();
      if (license) {
        if (licenseReviewValid(r, subjectId)) return { kind: "good", title: "License reviewed", body: "Review recorded for this buyer." };
        if (miss >= 0) return { kind: "warn", title: `${sideNames()[miss] || "Front"} needed`, body: captured() ? "One side received." : "No license images received." };
        if (r?.state === "rejected") return { kind: "warn", title: r.rejectedReason || "New capture needed", body: "Review has not been recorded." };
        if (urls().filter(Boolean).length < 2) return { kind: "warn", title: "Recapture to review", body: "Receipt retained. Preview unavailable in this session." };
        return { kind: "warn", title: "Ready for review", body: "Both sides received. Review pending." };
      }
      if (done) {
        if ((done.note || "").startsWith(DR_EXCEPTION)) return { kind: "warn", title: "Exception accepted", body: ((why) => why + (/[.!?]$/.test(why) ? "" : "."))(done.note.slice(DR_EXCEPTION.length)) + (done.how === "sort" ? " Demo result only. No image data was read." : "") };
        return done.how === "sort"
          ? { kind: "good", title: "System verified (simulated)", body: "Demo result only. No image data was read." }
          : { kind: "good", title: `Accepted${done.how === "client" ? " by " + done.by : ""}`, body: `In the jacket since ${jacketStamp(done.at)}.${done.note ? " Note: " + done.note : ""}` };
      }
      if (r && r.state === "rejected" && miss < 0) {
        return { kind: "warn", title: r.rejectedReason || "Needs a new photo", body: "The client link and the jacket queue both offer the retake." };
      }
      if (miss >= 0) {
        const names = sideNames();
        const first = r && r.receivedAt ? `${names[0]} received. ` : "";
        return { kind: "warn", title: `${names[miss]} of ${d.label.toLowerCase()} needed`, body: `${first}Add the ${names[miss].toLowerCase()} to complete this document.` };
      }
      if (!r || r.state === "requested") {
        return { kind: "warn", title: "Nothing on file yet", body: "The customer has not sent this document." };
      }
      return { kind: "good", title: `${d.label} capture complete`, body: `${captured() > 1 ? "Both sides are" : "It is"} stored in the Deal Jacket.` };
    }

    const sideVia = (r) => drSideVia(r, captured());
    function sourceLine() {
      if (!captured()) return "&mdash;";
      return sourceOf(sideVia(rec()));
    }
    function verificationLine() {
      if (license) return "Not verified";
      const done = jacketState(deal, docId); if (!done) return null;
      return verifiedBy(done.how);
    }

    function render() {
      if (!requireViewerSubject()) return;
      adoptKept();
      st.redraw = false;
      renderChrome(d.label, "", "");
      document.body.dataset.canvas = "kit";
      document.body.dataset.screen = "docreview";

      const names = sideNames();
      const have = captured();
      st.side = Math.min(st.side, Math.max(0, names.length - 1));
      const u = urls()[st.side];
      const s = status();
      const miss = missingIdx();
      const r0 = rec();
      const reviewed = license && licenseReviewValid(r0, subjectId);
      const reviewReady = license && !reviewed && r0?.state === "received" && have === 2 && urls().filter(Boolean).length === 2;
      const recapture = license && !reviewed && miss < 0 && !reviewReady;
      const hasDock = miss >= 0 || reviewReady || recapture;
      const reviewContext = license ? licenseCaptureContext(deal, subjectId) : null;
      const waiting = miss >= 0 && !!(r0 && r0.linkSentAt);
      const vc = Store.customer(deal.customerId);
      const visitName = vc ? `${vc.first} ${vc.last}` : "";
      const owner = subjectId !== deal.customerId && c ? `${c.first} ${c.last}` : null;
      const ctx = [owner, deal.dealNo ? `Deal #${deal.dealNo}` : null].filter(Boolean).join(" · ");

      const detail = (label, valueHtml) => `<div class="rp-kv__row"><span>${esc(label)}</span><span>${valueHtml}</span></div>`;
      view().innerHTML = chShell({ template: "task", title: visitName, closeId: "drvBack", closeLabel: "Back to Deal Jacket", cls: st.filing ? "rp-screen--gate" : "" }, `
        <h1 class="rp-title" id="drvTitle">${esc(d.label)}</h1>
        ${ctx ? `<div class="rp-section">${esc(ctx)}</div>` : ""}
        <button type="button" class="rp-link" id="drvMore">Document actions</button>
        ${license && licenseBuyerIds(deal).length > 1 ? `<div class="rp-chiprow" aria-label="License owner">${licenseBuyerIds(deal).map(cid => {
          const buyer = Store.customer(cid);
          return `<button type="button" class="rp-chip${cid === subjectId ? " rp-chip--on" : ""}" aria-pressed="${cid === subjectId}" data-license-buyer="${esc(cid)}">${esc(buyer ? `${buyer.first} ${buyer.last}` : "Unavailable buyer")}</button>`;
        }).join("")}</div>` : ""}
        ${fileHtml()}
        ${waiting ? `<div class="rp-notice" id="drvWaiting">Link sent · waiting for customer upload</div>` : ""}
        <div class="rp-capture"><div class="document-review-preview" id="drvViewer">
          ${u ? `<img class="document-review-image" src="${esc(u)}" alt="${esc(d.label)} — ${esc(names[st.side] || "page")}" style="transform:scale(${esc(st.zoom)})">`
            : `<div class="rp-empty"><strong>Preview unavailable</strong>${esc(d.label)} · ${esc(names[st.side] || "page")}<p>Only the receipt record is saved between sessions.</p></div>`}
        </div></div>
        <div class="rp-chiprow" aria-label="Document pages">
          ${names.map((n, i) => {
            const need = i >= have;
            return `<button type="button" class="rp-chip${!need && i === st.side ? " rp-chip--on" : ""}" aria-pressed="${!need && i === st.side}" data-side="${esc(i)}">${esc(n)} · ${need ? (st.filing && st.filing.side === i ? "Filing…" : "Needed") : "Received"}</button>`;
          }).join("")}
        </div>
        <section class="rp-group" aria-label="Document status">
          <div class="rp-row"><span class="rp-row__body"><span class="rp-row__title">${esc(s.title)}</span><span class="rp-row__sub">${esc(s.body)}</span></span></div>
        </section>
        <div class="rp-kv">
          ${detail("Source", sourceLine())}
          ${reviewed ? detail("Reviewed by", esc(r0.review.by) + " · " + esc(jacketStamp(r0.review.reviewedAt))) : ""}
          ${verificationLine() ? detail("Verification", esc(verificationLine())) : ""}
        </div>`,
        hasDock ? chDock(reviewReady ? `<button type="button" class="rp-primary" id="drvReview"${st.reviewing ? " disabled" : ""}>${st.reviewing ? "Saving review…" : "Mark reviewed"}</button>`
          : `<button type="button" class="rp-primary" id="drvAdd"${st.filing || heldElsewhere() ? " disabled" : ""}>${recapture ? "Recapture license" : `${waiting ? "Manage" : "Add"} missing ${esc((names[miss] || "page").toLowerCase())}`}</button>`) : "",
        { scrim: "drvScrim", sheet: "drvSheet" });
      mine = view().firstElementChild;
      chFitDock();

      $("#drvBack").onclick = () => navigate("#/jacket/" + deal.id);
      $("#drvMore").onclick = moreSheet;
      const add = $("#drvAdd"); if (add) add.onclick = addSideSheet;
      const again = $("#drvFileAgain");
      if (again) again.onclick = () => { const p = st.fileProblem; if (!p) return; if (p.kind === "session") RIDE_PRICE_SERVICES.signIn(); p.again(); };
      const keptGo = $("#drvKeptGo"); if (keptGo) keptGo.onclick = () => navigate(keptGo.dataset.href);
      $$("[data-license-buyer]").forEach(button => button.onclick = () => navigate(`#/docreview/${deal.id}/${docId}/${button.dataset.licenseBuyer}`));
      const review = $("#drvReview");
      if (review) review.onclick = async () => {
        if (!requireViewerSubject()) return;
        if (st.reviewing) return;
        st.reviewing = true; review.disabled = true;
        try { await drReviewLicense(deal, subjectId, reviewContext); }
        finally { st.reviewing = false; if (!st.dead) render(); }
      };
      $$("[data-side]").forEach(b => b.onclick = () => {
        const i = Number(b.dataset.side);
        if (i >= captured()) { if (!st.filing && !heldElsewhere()) addSideSheet(); return; }
        st.side = i; st.zoom = 1; render();
      });
      const stage = $("#drvViewer");
      stage.ondblclick = () => { toggleZoom(); render(); };
      drPinchZoom(stage, st, render);
    }

    function addSideSheet() {
      if (!requireViewerSubject()) return;
      if (st.filing || heldElsewhere()) return;
      const captureContext = license ? licenseCaptureContext(deal, subjectId) : null;
      const replacing = license && captured() >= 2;
      const names = sideNames();
      const miss = Math.max(0, missingIdx());
      const what = (names[miss] || "page").toLowerCase();
      const choice = (icon, title, sub, attr) => `<button type="button" class="rp-row" ${attr}>
        <span class="rp-tile">${rpGlyph(icon)}</span>
        <span class="rp-row__body"><span class="rp-row__title">${esc(title)}</span><span class="rp-row__sub">${esc(sub)}</span></span>
        <span class="rp-row__chevron" aria-hidden="true"></span></button>`;
      openSheet(`
        ${chSheetHead(replacing ? "Replace license images" : `Add ${what} of ${d.label.toLowerCase()}`)}
        <section class="rp-group">
          ${choice("scan", replacing ? "Capture license" : "Scan " + what + " now", replacing ? "New front and back images" : "Capture the missing side", `id="drvScan"`)}
          ${choice("upload", "Send secure upload link", "Customer uploads directly into Ride Price.", `id="drvLink"`)}
        </section>
        <input id="drvFile" class="drv-file" type="file" accept="image/*" capture="environment"${license ? " multiple" : ""} hidden>
        ${(rec() || {}).linkSentAt
          ? `<p class="rp-sheet__sub">Link already sent &mdash; demo: <a href="#/clientlink/${esc(deal.id)}/landing/${esc(subjectId)}">open the customer view</a> on this device.</p>` : ""}`, (sh) => {
        const file = $("#drvFile", sh);
        $("#drvScan", sh).onclick = () => { file.value = ""; file.click(); };
        file.onchange = () => {
          if (!file.files || !file.files.length) return;
          if (!requireViewerSubject()) { file.value = ""; return; }
          const files = [...file.files];
          file.value = "";
          closeSheet();
          addSide(files, captureContext, replacing ? "the new license images" : "the " + what, replacing ? -1 : miss);
        };
        $("#drvLink", sh).onclick = () => {
          if (!requireViewerSubject()) return;
          if (license && !licenseContextValid(deal, subjectId, captureContext)) { contextChanged(); return; }
          sendLink(captureContext);
        };
      });
    }

    let sendLock = null;
    function lockSheet(on) {
      const sc = $("#drvScrim");
      if (on) {
        if (sc) sc.onclick = null;
        sendLock = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); } };
        document.addEventListener("keydown", sendLock, true);
      } else {
        if (sc) sc.onclick = closeSheet;
        if (sendLock) { document.removeEventListener("keydown", sendLock, true); sendLock = null; }
      }
    }
    function sendLink(captureContext) {
      const sh = $("#drvSheet"); if (!sh) return;
      const first = c ? c.first : "the customer";
      sh.innerHTML = `<div class="rp-sheet__grab"></div><div class="rp-sheet__head"><h2 class="rp-sheet__title rp-later">Sending the secure link…</h2></div><div class="rp-gatenote" id="drvSlow" hidden>Still sending. Texts usually arrive within a minute.</div>`;
      lockSheet(true);
      const alive = () => live() && document.contains(sh) && !sh.hidden;
      RIDE_PRICE_SERVICES.call("links").then(() => {
        lockSheet(false);
        if (!alive()) return;
        recordLink(captureContext, first);
      }, (err) => {
        lockSheet(false);
        if (!alive()) return;
        linkProblem(captureContext, (err && err.kind) || "failed", first);
      });
    }
    function recordLink(captureContext, first) {
      if (license && !licenseContextValid(deal, subjectId, captureContext)) { closeSheet(); contextChanged(); return; }
      try { jacketSendRequest(deal, [docId], license ? subjectId : undefined, { linkSent: true }); }
      catch (e) { return linkProblem(captureContext, isStorageError(e) ? "storage" : e && e.name === "DraftConflictError" ? "conflict" : "unsaved", first); }
      closeSheet(); render();
    }
    function linkProblem(captureContext, kind, first) {
      const sh = $("#drvSheet"); if (!sh) return;
      const head = kind === "session" ? "Your session ended" : "Send secure upload link";
      const went = (title, rest) => `<div class="rp-alert" role="alert" id="drvSendProblem"><div class="rp-alert__title">${title}</div><div class="rp-alert__body">${esc(first)} has the link, but it isn’t marked sent here yet. ${rest}</div></div>`;
      const alert = kind === "failed"
        ? `<div class="rp-alert" role="alert" id="drvSendProblem"><div class="rp-alert__title">The text didn’t go out</div><div class="rp-alert__body">${esc(first)}’s phone wasn’t reached, and nothing was sent. Try again.</div></div>`
        : kind === "storage" ? went("The text went out, but this phone didn’t save it", "Try saving again — the text isn’t sent twice. If it keeps happening, the phone’s storage is full or private browsing is on.")
        : kind === "conflict" ? went("The text went out, but this deal changed in another tab", "Try saving again — the text isn’t sent twice. If it keeps failing, reload the page.")
        : kind === "unsaved" ? went("The text went out, but it wasn’t saved here", "Try saving again — the text isn’t sent twice.")
          : kind === "session" ? `<p class="rp-sheet__sub">Sign in again to send the link. Nothing is lost.</p>` : "";
      const actions = kind === "offline"
        ? `<div class="rp-gatenote" id="drvSendWait">It sends by itself when you are back online.</div><button type="button" class="rp-primary" disabled>Waiting for a connection</button><button type="button" class="rp-link ch-hit" data-sheet-close>Not now</button>`
        : kind === "session"
          ? `<button type="button" class="rp-primary" id="drvSignIn">Sign in again</button><button type="button" class="rp-link ch-hit" data-sheet-close>Not now</button>`
        : kind === "storage" || kind === "conflict" || kind === "unsaved"
          ? `<button type="button" class="rp-primary" id="drvSaveAgain">Try saving again</button><button type="button" class="rp-link ch-hit" data-sheet-close>Not now</button>`
          : `<button type="button" class="rp-primary" id="drvSendAgain">Try again</button><button type="button" class="rp-link ch-hit" data-sheet-close>Not now</button>`;
      sh.innerHTML = `<div class="rp-sheet__grab"></div>${chSheetHead(head)}${alert}${actions}`;
      $$("[data-sheet-close]", sh).forEach((b) => b.onclick = closeSheet);
      const again = $("#drvSendAgain", sh); if (again) again.onclick = () => sendLink(captureContext);
      const saveAgain = $("#drvSaveAgain", sh); if (saveAgain) saveAgain.onclick = () => recordLink(captureContext, first);
      const signIn = $("#drvSignIn", sh); if (signIn) signIn.onclick = () => { RIDE_PRICE_SERVICES.signIn(); sendLink(captureContext); };
      if (kind === "offline") {
        whenBackOnline("links", () => live() && document.contains(sh) && !sh.hidden && !!$("#drvSendWait", sh), () => sendLink(captureContext));
      }
    }

    function fileHtml() {
      const b = st.filing, p = st.fileProblem, wait = 3000 - (Date.now() - st.filingSince);
      if (b) return `<div class="rp-notice rp-notice--working${wait > 0 ? " rp-later" : ""}" role="status" id="drvFiling"${wait > 0 ? ` style="animation-delay:${wait}ms"` : ""}><strong>Filing ${esc(b.what)}</strong>${wait <= 0 ? "Still filing. It usually takes less than a minute." : "One moment."}</div>`;
      if (!p) {
        const h = heldElsewhere();
        return h ? `<div class="rp-notice rp-notice--working" id="drvOneAtATime"><strong>One photo at a time</strong>Your photo of the ${esc(h.label)} is kept and not filed yet. Adding a side is back here once it files.<button type="button" class="rp-link" id="drvKeptGo" data-href="${esc(h.href)}">Open the kept photo</button></div>` : "";
      }
      const one = p.n === 1, kept = one ? `Your photo of ${esc(p.what)} is kept` : `Your ${p.n} photos are kept`;
      const T = p.kind === "offline" ? ["Waiting for a connection", `${kept}. ${one ? "It’s filed by itself" : "They’re filed by themselves"} when you’re back online.`, ""]
        : p.kind === "session" ? ["Your session ended", `Sign in again to file ${one ? "it" : "them"}. ${kept}.`, "Sign in again"]
        : p.kind === "storage" ? [one ? "This phone didn’t save the photo" : "This phone didn’t save the photos", `${kept}, and nothing was filed. Try again — if it keeps happening, the phone’s storage is full or private browsing is on.`, "Try again"]
        : [one ? "The photo didn’t go through" : "The photos didn’t go through", `${kept}, and nothing was filed. Try again.`, "Try again"];
      return `<div class="rp-alert" role="alert" id="drvFileProblem" data-up-kind="${p.kind}"><div class="rp-alert__title">${T[0]}</div><div class="rp-alert__body">${T[1]}</div>${T[2] ? `<button type="button" class="rp-alert__action" id="drvFileAgain">${T[2]}</button>` : ""}</div>`;
    }
    const reviewCommit = (files, captureContext) => () => {
      const dl = Store.deal(deal.id);
      if (dl !== deal) return { ok: false, issue: "This deal was reset. Nothing was filed." };
      return drCommitClientUpload(dl, docId,
        () => drAddShots(dl, docId, files, true, subjectId),
        from => {
          const cr = clientRecord(dl, docId, subjectId);
          if (cr) {
            drStampSides(dl, docId, drSidesFrom(dl, docId, from, subjectId), "advisor", false, subjectId);
            delete cr.linkSentAt;
          }
        }, subjectId, captureContext, true);
    };
    const keptSide = (p) => Object.assign(p, { origin: "review", dealId: deal.id, deal, docId, customerId: subjectId, label: d.label,
      href: `#/docreview/${deal.id}/${docId}${customerId ? `/${encodeURIComponent(customerId)}` : ""}`,
      commit: reviewCommit(p.files, p.captureContext),
      again: () => addSide(p.files, p.captureContext, p.what, p.side) });
    const mineKept = (p) => p.origin === "review" && p.docId === docId && (p.customerId || "") === (subjectId || "");
    const heldElsewhere = () => keptAway(deal.id).find((p) => !mineKept(p)) || null;
    function whenBackOnline(service = "uploads", wanted = () => false, go = () => {}) {
      const back = () => {
        if (!wanted()) return off();
        if (RIDE_PRICE_SERVICES.reallyOffline() || RIDE_PRICE_SERVICES.mode(service) === "offline") return;
        off(); go();
      };
      const off = () => { window.removeEventListener("ride-price:switches", back); window.removeEventListener("online", back); };
      window.addEventListener("ride-price:switches", back); window.addEventListener("online", back);
    }
    const watchBack = (problem) => whenBackOnline("uploads", () => live() && st.fileProblem === problem, () => problem.again());
    const onKept = (e) => { if (live() && e.detail && e.detail.dealId === deal.id && !st.filing) show(); };
    window.addEventListener("ride-price:kept", onKept);
    function adoptKept() {
      if (st.filing || st.fileProblem) return;
      const p = keptAway(deal.id).find((x) => mineKept(x) && !x.busy);
      if (!p) return;
      takeBack(p); p.again = () => addSide(p.files, p.captureContext, p.what, p.side);
      st.fileProblem = p;
      if (p.kind === "offline") watchBack(p);
    }
    function addSide(files, captureContext, what, side) {
      const busy = st.filing = { what, side }; st.filingSince = Date.now(); st.fileProblem = null; show();
      RIDE_PRICE_SERVICES.call("uploads", reviewCommit(files, captureContext)).then((result) => {
        if (st.filing !== busy) return;
        st.filing = null;
        if (result && result.refused) {
          const p = keptSide({ files, captureContext, what, side, n: files.length, kind: "storage" });
          if (!live()) return keepAway(p);
          st.fileProblem = p; return show();
        }
        if (!live()) return;
        if (result) { st.side = Math.max(0, captured() - 1); st.zoom = 1; }
        show();
      }, (error) => {
        if (st.filing !== busy) return;
        st.filing = null;
        if (!error || error.name !== "ServiceError") { if (live()) show(); throw error; }
        const problem = keptSide({ files, captureContext, what, side, n: files.length, kind: error.kind });
        if (!live()) return keepAway(problem);
        st.fileProblem = problem;
        if (problem.kind === "offline") watchBack(problem);
        show();
      });
    }
    function show() {
      if (!sheetUp()) return render();
      st.redraw = true;
      const at = $("#drvFiling") || $("#drvFileProblem") || $("#drvOneAtATime"), html = fileHtml();
      if (at) at.outerHTML = html;
      else if (html) { const viewer = $("#view .rp-capture"); if (viewer) viewer.insertAdjacentHTML("beforebegin", html); }
    }

    function moreSheet() {
      openSheet(`
        ${chSheetHead("Document actions")}
        <section class="rp-group">
          ${license ? `<button type="button" class="rp-row" id="drvRetake"><span class="rp-row__body"><span class="rp-row__title">Replace license images</span></span></button>` : ""}
          <button type="button" class="rp-row" id="drvZoom">
            <span class="rp-tile">${rpGlyph("search")}</span>
            <span class="rp-row__body"><span class="rp-row__title">${st.zoom > 1 ? "Reset zoom" : "Zoom document"}</span><span class="rp-row__sub">Double-tap or pinch the document</span></span>
            <span class="rp-row__chevron" aria-hidden="true"></span></button>
        </section>`, (sh) => {
        $("#drvZoom", sh).onclick = () => { toggleZoom(); closeSheet(); render(); };
        const retake = $("#drvRetake", sh); if (retake) retake.onclick = () => { closeSheet(); addSideSheet(); };
      });
    }

    render();
  }

  return { sidesOf, sourceOf, verifiedBy };
})();
