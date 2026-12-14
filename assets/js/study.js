/* ==========================================================================
   Study guide: practice exam + flashcards. Reads the question bank that
   build_study_guide.py embeds in <script id="qbank">. Needs site.js first
   (window.CA on the courses, window.JFS on the Flight School).
   ========================================================================== */
(function () {
  "use strict";
  const A = window.CA || window.JFS || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const dataEl = $("#qbank");
  if (!dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  const bank = data.bank || [];
  const mods = data.mods || [];
  const SET = 10, PASS = 80, MILES = 100;
  const store = A.store || { get: (k, d) => { try { return JSON.parse(localStorage.getItem("sg:" + k)) ?? d; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem("sg:" + k, JSON.stringify(v)) };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- Practice exam ---------------- */
  const box = $("#exam");
  let filter = "all", set = [], pos = 0, results = [];

  function pool() { return bank.map((q, i) => i).filter(i => filter === "all" || bank[i].mod === filter); }
  function best() { return (store.get("practiceBest", {}))[filter]; }

  function start(indices) {
    const p = indices || pool();
    set = shuffle(p).slice(0, Math.min(SET, p.length));
    pos = 0; results = [];
    render();
  }

  function head() {
    const b = best();
    const chips = ['<button type="button" data-f="all" aria-pressed="' + (filter === "all") + '">All (' + bank.length + ")</button>"]
      .concat(mods.map(m => { const n = bank.filter(q => q.mod === m.code).length; return n ? '<button type="button" data-f="' + esc(m.code) + '" aria-pressed="' + (filter === m.code) + '" title="' + esc(m.title) + '">' + esc(m.code) + " (" + n + ")</button>" : ""; }));
    return '<div class="exam-head"><h2>Practice exam</h2><span>' + (filter === "all" ? "Ten questions from the whole course" : "Ten questions from " + esc((mods.find(m => m.code === filter) || {}).title || filter)) + '</span><span class="exam-best">' + (b != null ? "Best: " + b + "%" : "No score yet") + "</span></div>" +
      '<div class="exam-filters" role="group" aria-label="Choose what to practise"><span>Practise:</span>' + chips.join("") + "</div>";
  }

  function render() {
    if (!box) return;
    if (!set.length) { box.innerHTML = head() + '<div class="exam-body"><p>No questions here yet.</p></div>'; wire(); return; }
    if (pos >= set.length) { return renderResult(); }
    const q = bank[set[pos]];
    const opts = shuffle(q.o.map((o, i) => ({ o, i })));
    const pct = (pos / set.length) * 100;
    box.innerHTML = head() +
      '<div class="exam-body"><div class="exam-progress"><span>Question ' + (pos + 1) + " of " + set.length + '</span><div class="tp-bar"><i style="width:' + pct + '%"></i></div><span>' + results.filter(r => r.ok).length + " right</span></div>" +
      '<div class="q"><p class="prompt">' + q.q + '</p><div class="opts">' +
      opts.map(x => '<button class="opt" type="button" data-i="' + x.i + '">' + x.o.h + "</button>").join("") +
      '</div><div class="why"></div></div><div class="exam-nav"></div></div>';
    wire();
    const qEl = $(".q", box), nav = $(".exam-nav", box);
    $$("button.opt", qEl).forEach(btn => btn.addEventListener("click", () => {
      if (qEl.classList.contains("answered")) return;
      const o = q.o[+btn.dataset.i];
      const ok = !!o.r;
      qEl.classList.add("answered", ok ? "got" : "missed");
      $$("button.opt", qEl).forEach(b => { b.disabled = true; if (q.o[+b.dataset.i].r) b.classList.add("right"); });
      if (!ok) btn.classList.add("wrong");
      const why = $(".why", qEl);
      why.innerHTML = "<b>" + (ok ? "Right. " : "Not quite. ") + "</b>" + (!ok && o.hint ? esc(o.hint) + " " : "") + q.why +
        ' <a class="src" href="' + esc(q.page) + (q.anchor ? "#" + esc(q.anchor) : "") + '">' + esc(q.mod) + (q.lesson ? " · " + esc(q.lesson) : "") + " ↗</a>";
      results.push({ i: set[pos], ok });
      nav.innerHTML = '<button class="btn btn-blue btn-sm" type="button">' + (pos + 1 < set.length ? "Next question →" : "See my score") + "</button>";
      const nb = $("button", nav);
      nb.addEventListener("click", () => { pos++; render(); const f = $(".q button.opt", box) || $(".exam-result button", box); f && f.focus(); });
      nb.focus();
    }));
  }

  function renderResult() {
    const right = results.filter(r => r.ok).length;
    const pct = Math.round((right / results.length) * 100);
    const bests = store.get("practiceBest", {});
    if (bests[filter] == null || pct > bests[filter]) { bests[filter] = pct; store.set("practiceBest", bests); }
    if (filter === "all" && results.length >= SET && pct >= PASS && A.store) {
      const done = A.store.get("done", {});
      if (!done["practice:all"]) { done["practice:all"] = MILES; A.store.set("done", done); A.renderMiles && A.renderMiles(); A.toast && A.toast("+" + MILES + " mi · Practice exam passed ✓"); }
    }
    const missed = results.filter(r => !r.ok).map(r => bank[r.i]);
    const msg = pct >= PASS ? "Ready for the checkpoint. Try a single module next, or a fresh set." : pct >= 50 ? "Nearly there. Revisit the lessons below, then take a fresh set." : "Worth another look. Open the lessons below before you try again.";
    box.innerHTML = head() + '<div class="exam-body"><div class="exam-result"><div class="big">' + right + " / " + results.length + "</div><p><b>" + pct + "%</b> · " + msg + "</p>" +
      (missed.length ? "<p><b>Review these:</b></p><ul>" + missed.map(q => '<li><a href="' + esc(q.page) + (q.anchor ? "#" + esc(q.anchor) : "") + '">' + esc(q.mod) + (q.lesson ? " · " + esc(q.lesson) : "") + "</a>: " + stripTags(q.q) + "</li>").join("") + "</ul>" : "<p>A clean sheet.</p>") +
      '<div class="exam-nav" style="justify-content:center"><button class="btn btn-blue btn-sm" type="button" data-act="new">New set of questions</button>' + (missed.length ? '<button class="btn btn-sm" type="button" data-act="missed" style="background:var(--white);border:1px solid var(--line);color:var(--ink-2)">Retry the ' + missed.length + " I missed</button>" : "") + "</div></div></div>";
    wire();
    $$(".exam-result button", box).forEach(b => b.addEventListener("click", () => { b.dataset.act === "missed" ? start(results.filter(r => !r.ok).map(r => r.i)) : start(); }));
  }
  function stripTags(h) { const d = document.createElement("div"); d.innerHTML = h; return esc(d.textContent); }

  function wire() {
    $$(".exam-filters button", box).forEach(b => b.addEventListener("click", () => { filter = b.dataset.f; start(); }));
  }

  $$(".sg-practice").forEach(b => b.addEventListener("click", () => { filter = b.dataset.mod; start(); box.scrollIntoView({ behavior: "smooth", block: "start" }); }));
  start();

  /* Module cards: quick-check progress from the lesson pages */
  if (A.qcStats) {
    $$(".sg-module[data-page]").forEach(card => {
      const s = A.qcStats(card.dataset.page);
      const chip = $(".sg-status", card);
      if (!chip || !s.total) return;
      chip.hidden = false;
      chip.textContent = s.solved + " / " + s.total + " quick checks";
      chip.classList.add(s.solved >= s.total ? "green" : s.solved ? "gold" : "navy");
    });
  }

  /* ---------------- Flashcards ---------------- */
  const grid = $(".flash-grid");
  if (grid) {
    grid.addEventListener("click", e => { const c = e.target.closest(".flash"); if (!c) return; c.classList.toggle("flipped"); const t = $(".fl-front b", c).textContent; c.setAttribute("aria-label", t + (c.classList.contains("flipped") ? ": showing definition" : ": show definition")); });
    const sh = $("#flash-shuffle"), rs = $("#flash-reset");
    sh && sh.addEventListener("click", () => { shuffle($$(".flash", grid)).forEach(c => grid.appendChild(c)); });
    rs && rs.addEventListener("click", () => $$(".flash", grid).forEach(c => c.classList.remove("flipped")));
  }
})();
