"use strict";
const RIDE_PRICE_DISCOVERY = (function () {
  const consultationDirtyVisits = new Set();
  const CONSULTATION_KEEPS = ["heatedSeats", "carPlay", "blindSpot", "powerLiftgate", "sunroof"];
  window.addEventListener("ride-price:store-saved", () => {
    consultationDirtyVisits.clear();
    const line = document.querySelector("#discoveryConsultation .rp-voice__label");
    if (line) line.textContent = line.dataset.ready || "";
  });
  window.addEventListener("beforeunload", e => {
    if (consultationDirtyVisits.size) { e.preventDefault(); e.returnValue = ""; }
  });
  route("discovery/:id", ({ id }) => {
    const deal = Store.deal(id); if (!deal) return redirect("#/deals");
    const customer = Store.customer(deal.customerId);
    const discovery = deal.discovery;
    const TOPICS = 6;
    const replies = [
      "Keeps: heated seats, CarPlay, blind spot warning.",
      "Mainly cargo. The dogs take the back. Extra passenger space would be a bonus.",
      "Usually four. Five when my sister visits. Two dogs every weekend.",
      "Must. We go upstate in winter and I do not want to think about it.",
      "It matters. My wife does the Midtown run every day — that would help her.",
      "Yes. Warnings are fine but I want it to stop if it has to."
    ];
    const state = discovery.consultation || {
      accepted: {}, skipped: {}, position: 0, intro: true, confirmed: false,
      selections: { heatedSeats: true, carPlay: true, blindSpot: true, powerLiftgate: false, sunroof: false, secondRow: true, thirdRow: false, captainsChairs: false, laneCentering: true, reverseBraking: true }
    };
    const isUnsaved = () => consultationDirtyVisits.has(deal.id);
    let redo = false;
    const used = i => !state.skipped[i] && !!state.accepted[i];
    const kept = () => CONSULTATION_KEEPS.filter(k => state.selections[k]);
    const outstanding = () => { for (let i = 0; i < TOPICS; i++) if (!state.accepted[i] && !state.skipped[i]) return i; return undefined; };
    const filters = () => {
      const must = [], keep = [], nice = [];
      if (used(0)) {
        if (state.selections.blindSpot) must.push("blindSpot");
        ["heatedSeats", "carPlay", "powerLiftgate", "sunroof"].forEach(k => { if (state.selections[k]) keep.push(k); });
      }
      if (used(1)) must.push("cargoRoom");
      if (used(3)) must.push("awd");
      if (used(4) && state.selections.laneCentering) nice.push("laneCentering");
      if (used(5) && state.selections.reverseBraking) nice.push("reverseBraking");
      if (used(2)) ["thirdRow", "captainsChairs"].forEach(k => { if (state.selections[k]) nice.push(k); });
      return { version: 2, source: "consultation-confirmed", must, keep, nice, minSeats: used(2) ? 5 : null, dogsWeekly: used(2) };
    };
    const invalidate = () => { state.confirmed = false; discovery.done = false; delete discovery.consultationFilters; };
    function save() {
      discovery.consultation = state;
      try { Store.save(); }
      catch { consultationDirtyVisits.add(deal.id); }
      const line = $("#discoveryConsultation .rp-voice__label");
      if (line) line.textContent = isUnsaved() ? "Not saved · tap ✓ to retry" : line.dataset.ready;
      return !isUnsaved();
    }
    function change(fn) {
      const active = document.activeElement;
      const feature = active && active.dataset.feature;
      fn();
      save();
      render();
      const target = feature ? Array.from(document.querySelectorAll("[data-feature]")).find(b => b.dataset.feature === feature) : $("#dcQuestion");
      if (target) target.focus({ preventScroll: true });
    }
    function frameIndex() {
      if (state.position === TOPICS) return 7;
      if (state.position === 0) return state.intro ? 1 : 2;
      return [2, 3, 4, 5, 6, 6][state.position] || 2;
    }
    function advance() {
      const next = outstanding();
      change(() => { state.position = next === undefined ? TOPICS : next; state.intro = next === 0 && !state.accepted[0]; redo = false; });
    }
    function accept() {
      if (isUnsaved()) { if (save()) render(); return; }
      if (state.position === 0 && state.intro) { change(() => { state.intro = false; }); return; }
      if (state.position === TOPICS) {
        const missing = outstanding();
        if (missing !== undefined) { change(() => { state.position = missing; state.intro = false; }); return; }
        const previous = { confirmed: state.confirmed, done: discovery.done, filters: discovery.consultationFilters, stage: deal.stage };
        state.confirmed = true; discovery.done = true; discovery.consultationFilters = filters();
        if (deal.stage === "discovery") deal.stage = "vehicle";
        if (!save()) { state.confirmed = previous.confirmed; discovery.done = previous.done; discovery.consultationFilters = previous.filters; deal.stage = previous.stage; return; }
        navigate(`#/vehicles/${deal.id}`); return;
      }
      const position = state.position;
      const transcript = position === 0 ? "Keeps: " + kept().map(consultationLabel).join(", ") + "."
        : position === 4 && !state.selections.laneCentering ? "Lane centering not selected."
        : position === 5 && !state.selections.reverseBraking ? "Reverse braking not selected."
        : replies[position];
      state.accepted[position] = { transcript, simulated: true };
      delete state.skipped[position];
      invalidate();
      if (!save()) return;
      advance();
    }
    function skip() {
      if (isUnsaved()) { if (save()) render(); return; }
      state.skipped[state.position] = true; delete state.accepted[state.position];
      invalidate();
      if (!save()) return;
      advance();
    }
    function render() {
      renderChrome("Discovery", "", "");
      document.body.dataset.canvas = "kit";
      document.body.dataset.screen = "discovery";
      view().innerHTML = RIDE_PRICE_DISCOVERY_V031[frameIndex()];
      const screen = $(".rp-screen"); screen.id = "discoveryConsultation";
      const end = document.createElement("span"); end.className = "dc-top-end"; end.setAttribute("aria-hidden", "true");
      const role = $(".rp-role"); if (role) role.replaceWith(end); else $(".rp-topbar").lastElementChild.replaceWith(end);
      $(".rp-topbar__title").textContent = `${customer.first} ${customer.last}`;
      const close = $(".rp-topbar__close"); close.type = "button"; close.setAttribute("aria-label", "Return to visits");
      close.onclick = () => { if (save()) navigate("#/deals"); };
      const q = $(".rp-stage__q"); q.id = "dcQuestion"; q.tabIndex = -1; q.setAttribute("role", "heading"); q.setAttribute("aria-level", "1");
      const ai = $(".rp-ai__text"); ai.id = "dcAssistant"; ai.setAttribute("role", "status"); ai.setAttribute("aria-live", "polite");
      const heard = (labels) => labels.map(l => /^[A-Z][a-z]+(\s|$)/.test(l) ? l[0].toLowerCase() + l.slice(1) : l).join(", ");
      if (state.position === 0 && !state.intro) {
        const keeps = kept().map(consultationLabel);
        ai.textContent = redo ? "What do you have today that you would not give up?" : keeps.length ? `Heard: ${heard(keeps)}.` : "Nothing to keep.";
      }
      if (state.position === 4) ai.textContent = state.selections.laneCentering ? "Heard: lane centering would help the commute." : "Lane centering not selected.";
      if (state.position === 5) ai.textContent = state.selections.reverseBraking ? "Heard: braking, not just warnings, in reverse." : "Reverse braking not selected.";
      const chipKeys = state.position === 0 ? CONSULTATION_KEEPS : state.position === 2 ? ["secondRow", "thirdRow", "captainsChairs"] : ["laneCentering", "reverseBraking"];
      if (state.position !== TOPICS) $$(".rp-chipf").forEach((chip, i) => {
        const key = chipKeys[i]; if (!key) return;
        const button = document.createElement("button"); button.type = "button"; button.className = "rp-chipf" + (state.selections[key] ? " rp-chipf--on" : "");
        button.innerHTML = (state.selections[key] ? rpGlyph("check") : "") + esc(consultationLabel(key));
        button.setAttribute("aria-pressed", String(!!state.selections[key])); button.dataset.feature = key;
        if (state.position === 4 && key === "reverseBraking" || state.position === 5 && key === "laneCentering") button.disabled = true;
        button.onclick = () => change(() => { state.selections[key] = !state.selections[key]; delete state.accepted[state.position]; invalidate(); });
        chip.replaceWith(button);
      });
      if (state.position === TOPICS) {
        const labelBox = $(".rp-stage__labels"); labelBox.replaceChildren();
        const f = filters();
        [...f.must, ...f.keep, ...f.nice].forEach(key => { const chip = document.createElement("span"); chip.className = "rp-chipf rp-chipf--on"; chip.innerHTML = rpGlyph("check") + esc(consultationLabel(key)); labelBox.append(chip); });
        if (f.minSeats) { const chip = document.createElement("span"); chip.className = "rp-chipf rp-chipf--on"; chip.innerHTML = rpGlyph("check") + `Seats ${esc(f.minSeats)}+`; labelBox.append(chip); }
        ai.textContent = "Does that sound right?";
      }
      const play = $(".rp-stage__play");
      if (play) { const button = document.createElement("button"); button.type = "button"; button.className = play.className; button.innerHTML = play.innerHTML; button.setAttribute("aria-label", "View sample slide; no video supplied"); play.replaceWith(button); }
      if (state.position !== TOPICS && !(state.position === 0 && state.intro)) {
        const skipBtn = document.createElement("button"); skipBtn.type = "button"; skipBtn.className = "rp-link"; skipBtn.id = "dcSkip"; skipBtn.textContent = "Skip this topic";
        skipBtn.onclick = skip; $(".rp-ai").after(skipBtn);
      }
      const wireVoice = (selector, label, action) => {
        const old = $(selector); const button = document.createElement("button"); button.type = "button"; button.className = old.className; button.innerHTML = old.innerHTML;
        button.setAttribute("aria-label", label); button.onclick = action; old.replaceWith(button);
      };
      const profile = state.position === TOPICS;
      wireVoice(".rp-voice__accept", profile ? "Confirm the profile and find vehicles" : "Confirm sample reply and advance", accept);
      wireVoice(".rp-voice__cancel", profile ? "Change something" : "Retry this sample reply", () => {
        if (isUnsaved()) { if (save()) render(); return; }
        if (profile) { change(() => { state.position = 0; state.intro = false; invalidate(); }); return; }
        change(() => { delete state.accepted[state.position]; invalidate(); redo = true; });
      });
      const line = $(".rp-voice__label");
      line.dataset.ready = profile ? "Tap ✓ to see the options" : state.position === 0 && state.intro ? "Tap ✓ when they’re done, × to redo" : "Tap ✓ to keep, × to redo";
      line.textContent = isUnsaved() ? "Not saved · tap ✓ to retry" : line.dataset.ready;
      line.setAttribute("role", "status");
      $(".rp-voice__dots").setAttribute("aria-hidden", "true");
    }
    render();
  });
  function consultationLabel(key) {
    return ({ awd: "AWD", cargoRoom: "Cargo room", blindSpot: "Blind spot warning", heatedSeats: "Heated seats", carPlay: "CarPlay", powerLiftgate: "Power liftgate", sunroof: "Sunroof", laneCentering: "Lane centering", reverseBraking: "Reverse braking", secondRow: "Second row space", thirdRow: "Third row access", captainsChairs: "Captain’s chairs" })[key] || key;
  }
  function consultationMatch(vehicle, profile) {
    const facts = vehicle.consultationFeatures || {};
    const has = key => key === "awd" ? vehicle.drive === "AWD" : facts[key] === true;
    return {
      matches: profile.must.every(has) && (!profile.minSeats || vehicle.seats >= profile.minSeats),
      score: profile.keep.filter(has).length * 2 + profile.nice.filter(has).length
    };
  }
  return { label: consultationLabel, match: consultationMatch };
})();
