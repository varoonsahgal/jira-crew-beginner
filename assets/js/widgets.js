/* Crew Academy 101: small helpers shared by the module pages.
   Loaded after config.js and site.js. No dependencies. */
(function () {
  "use strict";
  const CA = window.CA;
  if (!CA) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- Seat-specific keys ----------
     Seat NN owns epic CRP-N and items CRP-(21 + (N-1) x 16 + offset).
     <span data-seat-key="0"></span>      -> CRP-21 for seat 01
     <a data-seat-key="1"></a>            -> link to /browse/CRP-22 for seat 01
     <span data-seat-epic></span>         -> CRP-1 for seat 01 */
  const seatNum = () => { const s = CA.seat(); return s ? Number(s) : 0; };
  const seatKey = off => { const n = seatNum(); return n ? "CRP-" + (21 + (n - 1) * 16 + Number(off)) : ""; };
  const epicKey = () => { const n = seatNum(); return n ? "CRP-" + n : ""; };
  const browse = k => CA.siteUrl() + "/browse/" + k;

  function fillSeat(root) {
    $$("[data-seat-key], [data-seat-epic]", root).forEach(el => {
      const k = el.hasAttribute("data-seat-epic") ? epicKey() : seatKey(el.dataset.seatKey);
      if (el.tagName === "A") {
        el.textContent = (k || "CRP-?") + " ↗";
        if (k) { el.href = browse(k); el.target = "_blank"; el.rel = "noopener"; }
        else {
          el.href = "#";
          el.title = "Pick your lab seat in the top bar first";
          el.addEventListener("click", e => { e.preventDefault(); CA.toast("Pick your lab seat in the top bar first 💺"); });
        }
      } else {
        el.textContent = k || "CRP-?";
        if (!k) el.title = "Pick your lab seat in the top bar to see your key";
      }
    });
  }
  fillSeat(document);

  /* ---------- Evidence helper: write into a module's learner-output card ---------- */
  function setEvidence(id, field, value) {
    const f = $('.evidence[data-evidence="' + id + '"] [data-field="' + field + '"]');
    if (f) { f.value = value; f.dispatchEvent(new Event("input", { bubbles: true })); return; }
    const s = CA.store.get("ev:" + id, {}); s[field] = value; s._at = new Date().toISOString(); CA.store.set("ev:" + id, s);
  }

  /* ---------- Clipboard ---------- */
  function copy(text, btn) {
    const done = () => { if (btn) { const t = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(() => { btn.textContent = t; }, 1400); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => CA.toast("Select the text and copy it manually"));
    else CA.toast("Select the text and copy it manually");
  }

  /* ---------- Vague-word detector (used by the Story builder, the Bug checker and the handoff builder) ---------- */
  const VAGUE = [
    ["asap", "Give a date or a deadline, for example “before the 4 Dec sprint review”."],
    ["as soon as possible", "Give a date or a deadline instead."],
    ["urgent", "Say what happens if it waits. Priority carries urgency; the text should carry facts."],
    ["fast", "Say how fast, for example “within 2 seconds”."],
    ["faster", "Faster than what? Give the current and the target time."],
    ["quick", "Say how quick, with a number."],
    ["quickly", "Say how quickly, with a number."],
    ["easy", "Easy for whom? Describe the steps or the outcome instead."],
    ["easily", "Describe the steps or the outcome instead."],
    ["simple", "Describe what the person does and sees instead."],
    ["user-friendly", "Describe what the person can do and see. “User-friendly” can't be tested."],
    ["user friendly", "Describe what the person can do and see. “User-friendly” can't be tested."],
    ["intuitive", "Describe the expected behaviour so a tester can check it."],
    ["better", "Better than what? Describe the new behaviour."],
    ["improve", "Say what changes and how you'll know it changed."],
    ["improved", "Say what changes and how you'll know it changed."],
    ["properly", "Describe what “properly” looks like on screen."],
    ["correctly", "Describe the correct result, so a tester can compare."],
    ["works", "Describe the observable result instead of “works”."],
    ["doesn't work", "Say what happens and what you expected instead."],
    ["didnt work", "Say what happens and what you expected instead."],
    ["fix", "Describe the expected behaviour, not just “fix”."],
    ["etc", "List the cases. A tester can't test “etc.”."],
    ["and so on", "List the cases."],
    ["seamless", "Describe the steps; “seamless” can't be tested."],
    ["robust", "Name the condition it must survive."],
    ["nice", "Describe what you would see."],
    ["some", "Say which ones or how many."],
    ["thing", "Name the screen, button or rule."],
    ["stuff", "Name the screen, button or rule."],
    ["tbd", "Find the fact or record it as an open question."],
    ["somehow", "Describe the method or leave it to the team; don't leave it hanging."],
    ["should work", "Describe the observable result."]
  ];
  function vagueHits(text) {
    const t = " " + String(text || "").toLowerCase() + " ";
    const hits = [];
    VAGUE.forEach(([w, tip]) => {
      const re = new RegExp("(^|[^a-z-])" + w.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&") + "(?=$|[^a-z-])", "i");
      if (re.test(t) && !hits.some(h => h.word.indexOf(w) > -1 || w.indexOf(h.word) > -1)) hits.push({ word: w, tip });
    });
    return hits;
  }
  /* Wrap vague words in <mark> for a preview (input must already be escaped) */
  function markVague(escaped) {
    let out = escaped;
    VAGUE.forEach(([w]) => {
      const re = new RegExp("(^|[^a-zA-Z-])(" + w.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&") + ")(?=$|[^a-zA-Z-])", "gi");
      out = out.replace(re, '$1<mark class="vague">$2</mark>');
    });
    return out;
  }
  /* An acceptance criterion is testable when it names an observable result. */
  const OBSERVABLE = /\b(show|shows|shown|display|displays|see|sees|appear|appears|receive|receives|send|sends|sent|return|returns|message|error|saved|save|saves|lists?|reads?|blocks?|prevents?|disabled|enabled|within|seconds?|minutes?|hours?|email|push|sms|notification|status|button|screen|field|label|reason|count|total|highlight|warns?|warning)\b|\d/i;
  function acCheck(text) {
    const t = String(text || "").trim();
    if (!t) return { ok: false, msg: "Empty." };
    const words = t.split(/\s+/).length;
    const hits = vagueHits(t);
    if (words < 6) return { ok: false, msg: "Too short to test. Say the situation, the action and the result." };
    if (hits.length) return { ok: false, msg: "Vague word: “" + hits[0].word + "”. " + hits[0].tip };
    if (!OBSERVABLE.test(t)) return { ok: false, msg: "Name something a tester can observe: what is shown, sent, saved or blocked." };
    return { ok: true, msg: "Testable: a colleague could check this without asking you." };
  }

  window.CAW = { seatNum, seatKey, epicKey, browse, fillSeat, setEvidence, copy, vagueHits, markVague, acCheck, esc: CA.esc };
})();
