/* ==========================================================================
   Crew deck: slide engine (no dependencies).
   Markup: <main class="deck" data-brand="Crew Academy 101" data-home="index.html">
             <section class="slide" data-section="Module 3"> … <aside class="notes">…</aside></section>
           </main>
   Keys: → Space PgDn next · ← PgUp back · Home End · G/Esc index · N notes · F fullscreen · P print · ? help
   Next first reveals .frag elements one by one, then a poll's answer, then moves on.
   ========================================================================== */
(function () {
  "use strict";
  const deck = document.querySelector(".deck");
  if (!deck) return;
  const slides = Array.from(deck.querySelectorAll(":scope > .slide"));
  const total = slides.length;
  const brand = deck.dataset.brand || "Jira training";
  const home = deck.dataset.home || "index.html";
  const plane = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0033a0"/><path fill="#ffb81c" d="M50 28.5 36 26 27 12h-4l4.5 14.5L17 25l-4-5h-3l2.5 9-2.5 9h3l4-5 10.5-1.5L23 46h4l9-14 14-2.5c2-.4 2-2.6 0-3z" transform="rotate(-8 32 32)"/></svg>';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const titleOf = s => { const h = $("h1, h2, .poll-q", s); return s.dataset.title || (h ? h.textContent.replace(/\s+/g, " ").trim() : "Slide"); };
  let cur = 0;

  /* ---------- Sections, footers, labels ---------- */
  let section = brand;
  slides.forEach((s, i) => {
    if (s.dataset.section) section = s.dataset.section;
    s.dataset.sec = section;
    s.setAttribute("role", "group");
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", (i + 1) + " of " + total + ": " + titleOf(s));
    if (!s.hasAttribute("data-nofoot")) {
      const f = document.createElement("div");
      f.className = "foot";
      f.innerHTML = '<span class="mark">' + plane + "<span>" + esc(section === brand ? brand : brand + " · " + section) + "</span></span><span>" + (i + 1) + " / " + total + "</span>";
      s.appendChild(f);
    }
    $$(".poll li", s).forEach(li => li.addEventListener("click", e => { e.stopPropagation(); const p = li.closest(".poll"); if (p.classList.contains("revealed")) return; $$("li", p).forEach(x => x.classList.remove("picked")); li.classList.add("picked"); p.classList.add("revealed"); }));
  });
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  /* ---------- Chrome ---------- */
  const bar = document.createElement("div"); bar.className = "deck-progress"; document.body.appendChild(bar);
  const live = document.createElement("div"); live.setAttribute("aria-live", "polite"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"; document.body.appendChild(live);
  const ctrl = document.createElement("nav"); ctrl.className = "deck-ctrl"; ctrl.setAttribute("aria-label", "Slide controls");
  ctrl.innerHTML = '<a href="' + esc(home) + '">← Course</a><button type="button" data-a="prev" aria-label="Previous slide">←</button><button type="button" data-a="next" aria-label="Next slide">→</button><button type="button" data-a="index">Slides (G)</button><button type="button" data-a="notes">Notes (N)</button><button type="button" data-a="full">Full screen (F)</button><button type="button" data-a="help" aria-label="Keyboard shortcuts">?</button>';
  document.body.appendChild(ctrl);
  ctrl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; ({ prev, next, index: toggleIndex, notes: toggleNotes, full: fullscreen, help: toggleHelp })[b.dataset.a](); });

  const idx = document.createElement("div"); idx.className = "deck-overlay"; idx.setAttribute("role", "dialog"); idx.setAttribute("aria-label", "All slides");
  let html = "<h2>All slides</h2>", last = null;
  slides.forEach((s, i) => {
    if (s.dataset.sec !== last) { if (last !== null) html += "</div>"; html += "<h3>" + esc(s.dataset.sec) + '</h3><div class="idx-grid">'; last = s.dataset.sec; }
    html += '<button type="button" data-i="' + i + '"' + ($(".poll", s) ? ' class="quiz"' : "") + "><span>" + (i + 1) + "</span>" + esc(titleOf(s)) + "</button>";
  });
  idx.innerHTML = html + "</div>";
  document.body.appendChild(idx);
  idx.addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) { closeAll(); go(+b.dataset.i); } });

  const help = document.createElement("div"); help.className = "deck-overlay"; help.setAttribute("role", "dialog"); help.setAttribute("aria-label", "Keyboard shortcuts");
  help.innerHTML = '<h2>Keyboard shortcuts</h2><div class="help-list"><span><kbd>→</kbd> <kbd>Space</kbd></span><span>Next step, reveal the poll answer, then the next slide</span><span><kbd>←</kbd></span><span>Previous slide</span><span><kbd>Home</kbd> <kbd>End</kbd></span><span>First or last slide</span><span><kbd>G</kbd></span><span>All slides (jump anywhere)</span><span><kbd>N</kbd></span><span>Speaker notes and timer</span><span><kbd>F</kbd></span><span>Full screen</span><span><kbd>P</kbd></span><span>Print, or save as PDF</span><span><kbd>Esc</kbd></span><span>Close this panel</span></div><p style="margin-top:24px;color:#8fa6cc">Polls: click an answer, or press → to reveal it.</p>';
  document.body.appendChild(help);

  const notes = document.createElement("div"); notes.className = "deck-notes"; notes.setAttribute("aria-live", "polite"); document.body.appendChild(notes);
  const t0 = Date.now();
  function renderNotes() {
    if (!notes.classList.contains("open")) return;
    const n = $("aside.notes", slides[cur]);
    const mins = Math.floor((Date.now() - t0) / 60000);
    const nextT = cur + 1 < total ? titleOf(slides[cur + 1]) : "End of deck";
    notes.innerHTML = "<h4>Speaker notes · " + (cur + 1) + " / " + total + "<span>" + mins + " min elapsed · next: " + esc(nextT) + "</span></h4>" + (n ? n.innerHTML : "<p><i>No notes for this slide.</i></p>");
  }
  setInterval(renderNotes, 30000);

  /* ---------- Navigation ---------- */
  function fit() {
    const k = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    deck.style.transform = "translate(-50%, -50%) scale(" + k + ")";
  }
  window.addEventListener("resize", fit);
  fit();

  function go(n, opts) {
    n = Math.max(0, Math.min(total - 1, n));
    const back = opts && opts.back;
    slides[cur].classList.remove("active");
    cur = n;
    const s = slides[cur];
    $$(".frag", s).forEach(f => f.classList.toggle("shown", !!back));
    $$(".poll", s).forEach(p => { p.classList.remove("revealed"); $$("li", p).forEach(x => x.classList.remove("picked")); });
    s.classList.add("active");
    bar.style.width = ((cur + 1) / total) * 100 + "%";
    const id = s.id ? s.id : String(cur + 1);
    if (location.hash.slice(1) !== id) history.replaceState(null, "", "#" + id);
    $$(".idx-grid button").forEach(b => b.classList.toggle("cur", +b.dataset.i === cur));
    live.textContent = "Slide " + (cur + 1) + " of " + total + ": " + titleOf(s);
    renderNotes();
  }
  function next() {
    const s = slides[cur];
    const hidden = $$(".frag:not(.shown)", s);
    if (hidden.length) { hidden[0].classList.add("shown"); return; }
    const p = $(".poll:not(.revealed)", s);
    if (p) { p.classList.add("revealed"); return; }
    go(cur + 1);
  }
  function prev() { go(cur - 1, { back: true }); }
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return 0;
    if (/^\d+$/.test(h)) return +h - 1;
    const i = slides.findIndex(s => s.id === h);
    return i < 0 ? 0 : i;
  }
  window.addEventListener("hashchange", () => { const n = fromHash(); if (n !== cur) go(n, { back: true }); });

  function closeAll() { [idx, help].forEach(o => o.classList.remove("open")); }
  function toggleIndex() { help.classList.remove("open"); idx.classList.toggle("open"); if (idx.classList.contains("open")) { const b = $(".idx-grid button.cur", idx); b && b.focus(); } }
  function toggleHelp() { idx.classList.remove("open"); help.classList.toggle("open"); }
  function toggleNotes() { notes.classList.toggle("open"); renderNotes(); }
  function fullscreen() { if (!document.fullscreenElement) { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); } else { document.exitFullscreen && document.exitFullscreen(); } }

  document.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const overlay = idx.classList.contains("open") || help.classList.contains("open");
    if (k === "Escape") { if (overlay) closeAll(); else toggleIndex(); e.preventDefault(); return; }
    if (overlay && k !== "g" && k !== "G" && k !== "?") return;
    if (["ArrowRight", "PageDown", " ", "ArrowDown"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "ArrowUp", "Backspace"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") { e.preventDefault(); go(0); }
    else if (k === "End") { e.preventDefault(); go(total - 1); }
    else if (k === "g" || k === "G") toggleIndex();
    else if (k === "n" || k === "N") toggleNotes();
    else if (k === "f" || k === "F") fullscreen();
    else if (k === "p" || k === "P") window.print();
    else if (k === "?" || k === "h" || k === "H") toggleHelp();
  });

  /* Click on empty slide space advances; swipe on touch */
  deck.addEventListener("click", e => {
    if (e.target.closest("a, button, .poll li, input, select, textarea, summary")) return;
    if (window.getSelection && String(window.getSelection())) return;
    const r = deck.getBoundingClientRect();
    if (e.clientX < r.left + r.width * 0.25) prev(); else next();
  });
  let tx = null;
  deck.addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
  deck.addEventListener("touchend", e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); } tx = null; });

  let hideT;
  document.addEventListener("mousemove", () => { document.body.classList.add("show-ctrl"); clearTimeout(hideT); hideT = setTimeout(() => document.body.classList.remove("show-ctrl"), 2500); });

  window.addEventListener("beforeprint", () => $$(".frag").forEach(f => f.classList.add("shown")));

  go(fromHash(), { back: false });
})();
