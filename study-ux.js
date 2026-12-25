/* ==========================================================================
   Biochem & Molbio Study — Unified Keyboard Navigation, Enlarged Slide Focus,
   Biochem Section Slides, SVG Lightbox, & Intuitive Keypoint Highlighting
   ========================================================================== */
(function () {
  if (window.__studyUxReady) return;
  window.__studyUxReady = true;

  const K_THEME = "study.ux.theme.v1";
  const K_HL = "study.ux.hl.v1";
  const K_BIO_SLIDE = "study.ux.bioslide." + (location.pathname.split("/").pop() || "page");
  const MATCH_R_KEYS = ["q", "w", "e", "r", "t", "y", "u", "i"];

  const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // ---------- Toast Helper ----------
  let toastTimer = null;
  function showToast(msg) {
    let t = document.getElementById("ux-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "ux-toast";
      t.className = "ux-toast";
      t.setAttribute("role", "status");
      t.setAttribute("aria-live", "polite");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 1650);
  }

  // ---------- Theme Persistence ----------
  function applyTheme(theme) {
    if (theme === "dark" || theme === "light") {
      document.documentElement.setAttribute("data-theme", theme);
      save(K_THEME, theme);
    }
    updateHudState();
  }
  function currentTheme() {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  const savedTheme = load(K_THEME, "");
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  // ---------- Highlight Intensity Toggle ----------
  let hlOn = load(K_HL, "on") !== "off";
  function applyHl() {
    document.body.classList.toggle("ux-hl-off", !hlOn);
    save(K_HL, hlOn ? "on" : "off");
    updateHudState();
  }

  // ---------- Theater / Enlarged Full-Stage Mode ----------
  function toggleTheater(force) {
    const on = typeof force === "boolean" ? force : !document.body.classList.contains("ux-theater");
    document.body.classList.toggle("ux-theater", on);
    const target = document.getElementById("ppt-deck") || document.querySelector(".bio-ppt-wrap") || document.getElementById("view-quiz");
    if (on && target) target.scrollIntoView({ behavior: "auto", block: "start" });
    updateHudState();
    showToast(on ? "🖥️ 已進入簡報專注放大模式（按 F 或 Esc 退出）" : "已退出簡報放大模式");
  }

  // ---------- Intuitive Keypoint Visual Enhancer ----------
  const EXAM_CODE_RE = /\b([MD]-\d{2,3}-[12]_\d{1,3})\b/g;
  const TRAP_WORDS_RE = /(絕非|絕不是|並不屬於|不屬於|最不容易|並非|不可|不需|免\s*ATP|無需|唯獨|唯一|錯誤|不限距離|不限方向|直接通過細胞膜|直接穿透細胞膜|自我裂解|3′-UTR|3'UTR|→|⇒)/g;

  function enhanceTextNodes(root) {
    if (!root || root.dataset.uxEnhanced) return;
    root.dataset.uxEnhanced = "1";
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.trim()) continue;
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|CODE|SVG|TEXT|MARK|BUTTON|INPUT|TEXTAREA)$/i.test(p.tagName)) continue;
      if (p.closest("svg, .ux-exam-code, .ux-trap-kw, .ux-arr, .ux-badge, .hit, .sq-arr, .tl-arr, .eq-arr")) continue;
      if (EXAM_CODE_RE.test(n.nodeValue) || TRAP_WORDS_RE.test(n.nodeValue)) {
        nodes.push(n);
      }
      EXAM_CODE_RE.lastIndex = 0;
      TRAP_WORDS_RE.lastIndex = 0;
    }
    nodes.forEach(txtNode => {
      const text = txtNode.nodeValue;
      const frag = document.createDocumentFragment();
      const combined = /(\b[MD]-\d{2,3}-[12]_\d{1,3}\b|絕非|絕不是|並不屬於|不屬於|最不容易|並非|不可|不需|免\s*ATP|無需|唯獨|唯一|錯誤|不限距離|不限方向|直接通過細胞膜|直接穿透細胞膜|自我裂解|3′-UTR|3'UTR|→|⇒)/g;
      let last = 0, m;
      while ((m = combined.exec(text)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const tok = m[0];
        const sp = document.createElement("span");
        if (tok === "→" || tok === "⇒") {
          sp.className = "ux-arr";
        } else if (/^[MD]-\d{2,3}-[12]_\d{1,3}$/.test(tok)) {
          sp.className = "ux-exam-code";
        } else {
          sp.className = "ux-trap-kw";
        }
        sp.textContent = tok;
        frag.appendChild(sp);
        last = m.index + tok.length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      txtNode.parentNode.replaceChild(frag, txtNode);
    });
  }

  function enhanceKeypoints() {
    // 1. Mark exam & core cards + promote "<b>標題</b>：" to clean visual header line
    document.querySelectorAll(".ppt-pts > li, #view-notes .pts > li").forEach(li => {
      if (li.dataset.uxCardDone) return;
      li.dataset.uxCardDone = "1";
      const hasHit = !!li.querySelector(".hit") || /\b[MD]-\d{2,3}-[12]_\d{1,3}\b|國考/.test(li.textContent);
      const isMem = li.classList.contains("mem");
      if (hasHit) li.classList.add("ux-is-exam");

      // Add concise visual status pill bar if not already a structured .st-block
      const hasStBlock = !!li.querySelector(".st-block");
      if (!hasStBlock) {
        const firstEl = li.firstElementChild;
        if (firstEl && firstEl.tagName === "B" && firstEl.previousSibling === null) {
          const next = firstEl.nextSibling;
          if (next && next.nodeType === 3 && /^\s*[：:]/.test(next.nodeValue)) {
            next.nodeValue = next.nodeValue.replace(/^\s*[：:]\s*/, "");
            const lead = document.createElement("span");
            lead.className = "kp-lead";
            lead.textContent = firstEl.textContent;
            firstEl.replaceWith(lead);
          }
        }
      }
      if (hasHit || isMem) {
        const bar = document.createElement("div");
        bar.className = "ux-kp-badges";
        if (hasHit) {
          const b = document.createElement("span");
          b.className = "ux-badge exam";
          b.textContent = "🔥 國考高頻";
          bar.appendChild(b);
        }
        if (isMem) {
          const b = document.createElement("span");
          b.className = "ux-badge core";
          b.textContent = "⭐ 核心必背";
          bar.appendChild(b);
        }
        const targetHead = li.querySelector(".st-hd");
        if (targetHead) {
          targetHead.prepend(bar);
        } else {
          li.prepend(bar);
        }
      }
      enhanceTextNodes(li);
    });

    // Enhance overview detail panels only (keep lead question banner clean)
    document.querySelectorAll(".rep-panel").forEach(enhanceTextNodes);

    // 2. Add click-to-zoom on all SVG figure boxes
    document.querySelectorAll(".ppt-fig-box").forEach(box => {
      if (box.dataset.uxZoomReady) return;
      box.dataset.uxZoomReady = "1";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ux-zoom-chip";
      btn.textContent = "🔍 放大檢視 (Z)";
      btn.addEventListener("click", e => { e.stopPropagation(); openSvgZoom(box); });
      box.appendChild(btn);
      box.addEventListener("click", () => openSvgZoom(box));
    });
  }

  // ---------- SVG Zoom Lightbox ----------
  let zoomModal = null;
  function ensureZoomModal() {
    if (zoomModal) return zoomModal;
    const bg = document.createElement("div");
    bg.className = "ux-modal-bg";
    bg.id = "ux-zoom-modal";
    bg.hidden = true;
    bg.innerHTML = `<div class="ux-zoom-card" role="dialog" aria-modal="true" aria-label="圖解放大檢視">
      <div class="ux-help-hd">
        <h3 id="ux-zoom-title">圖解放大檢視</h3>
        <button type="button" class="ux-hud-btn" id="ux-zoom-close">✕ 關閉 (<kbd class="ux-k">Esc</kbd>)</button>
      </div>
      <div class="ux-zoom-stage" id="ux-zoom-stage"></div>
    </div>`;
    bg.addEventListener("click", e => { if (e.target === bg) closeSvgZoom(); });
    document.body.appendChild(bg);
    bg.querySelector("#ux-zoom-close").addEventListener("click", closeSvgZoom);
    zoomModal = bg;
    return bg;
  }
  function openSvgZoom(figBox) {
    const svg = figBox ? figBox.querySelector("svg") : null;
    if (!svg) return;
    const m = ensureZoomModal();
    const slide = figBox.closest(".ppt-slide");
    const titleEl = slide ? slide.querySelector(".ppt-title") : null;
    m.querySelector("#ux-zoom-title").textContent = "🔍 " + (titleEl ? titleEl.textContent.trim() : "觀念圖解放大");
    const stage = m.querySelector("#ux-zoom-stage");
    stage.textContent = "";
    const clone = svg.cloneNode(true);
    clone.removeAttribute("class");
    stage.appendChild(clone);
    m.hidden = false;
  }
  function closeSvgZoom() {
    if (zoomModal) zoomModal.hidden = true;
  }

  // ---------- Biochem Auto-Slide-Deck Upgrader (Ch10–Ch23) ----------
  let bioSlides = [], bioCur = 0, bioWrap = null;
  function upgradeBiochemNotesToSlides() {
    const notes = document.getElementById("view-notes");
    if (!notes || document.getElementById("ppt-deck")) return;
    const h2s = [...notes.querySelectorAll(":scope > h2")];
    if (h2s.length < 2) return;

    const wrap = document.createElement("div");
    wrap.className = "bio-ppt-wrap";
    wrap.id = "bio-ppt-deck";

    const bar = document.createElement("div");
    bar.className = "bio-ppt-bar";
    const secNav = document.createElement("div");
    secNav.className = "bio-sec-nav";
    const tools = document.createElement("div");
    tools.className = "ppt-tools";

    const btnAll = document.createElement("button");
    btnAll.type = "button";
    btnAll.className = "ppt-tbtn";
    btnAll.id = "bio-btn-all";
    btnAll.textContent = "📄 展開全部 (W)";

    const btnFocus = document.createElement("button");
    btnFocus.type = "button";
    btnFocus.className = "ppt-tbtn";
    btnFocus.dataset.uxTheaterBtn = "1";
    btnFocus.textContent = "🖥️ 專注放大 (F)";

    tools.append(btnAll, btnFocus);
    bar.append(secNav, tools);

    const prog = document.createElement("div");
    prog.className = "bio-ppt-prog";
    prog.innerHTML = `<i id="bio-prog-bar"></i>`;

    const stage = document.createElement("div");
    stage.className = "bio-slides-stage";

    // Keep top hint/story before first h2
    const prefix = [];
    let cur = notes.firstElementChild;
    while (cur && cur !== h2s[0]) {
      prefix.push(cur);
      cur = cur.nextElementSibling;
    }

    // Group each h2 + following siblings until next h2 (exclude .bio-done-bar)
    const groups = [];
    h2s.forEach((h2, idx) => {
      const items = [];
      let el = h2.nextElementSibling;
      while (el && el.tagName !== "H2" && !el.classList.contains("bio-done-bar")) {
        items.push(el);
        el = el.nextElementSibling;
      }
      groups.push({ h2, items, idx });
    });

    const trailingDone = notes.querySelector(".bio-done-bar");

    groups.forEach((g, idx) => {
      const art = document.createElement("article");
      art.className = "bio-slide";
      art.dataset.bioSlide = String(idx);
      const hd = document.createElement("div");
      hd.className = "bio-slide-hd";
      const title = document.createElement("h2");
      title.className = "bio-slide-title";
      title.textContent = g.h2.textContent;
      title.style.margin = "0";
      title.style.border = "0";
      title.style.padding = "0";
      const meta = document.createElement("span");
      meta.className = "ppt-meta";
      meta.innerHTML = `<span class="ppt-num">Slide ${idx + 1} / ${groups.length}</span>`;
      hd.append(title, meta);
      art.appendChild(hd);
      g.items.forEach(it => art.appendChild(it));
      g.h2.remove();
      stage.appendChild(art);
      bioSlides.push(art);

      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "bio-sec-btn";
      const shortLbl = g.h2.textContent.trim().split(/\s+/)[0] || String(idx + 1);
      pill.textContent = shortLbl;
      pill.title = g.h2.textContent.trim();
      pill.addEventListener("click", () => {
        wrap.classList.remove("show-all");
        btnAll.textContent = "📄 展開全部 (W)";
        setBioSlide(idx);
      });
      secNav.appendChild(pill);
    });

    const ctrl = document.createElement("div");
    ctrl.className = "bio-ppt-ctrl";
    ctrl.innerHTML = `
      <button type="button" class="ppt-nav-btn" id="bio-prev">← 上一節</button>
      <div class="ppt-ctrl-mid">
        <span class="ppt-counter" id="bio-counter"></span>
        <span class="ppt-kbd-hint">鍵盤 ← / → 換投影片 · F 專注放大 · 1/2/3 切分頁 · ? 看全部快捷鍵</span>
      </div>
      <button type="button" class="ppt-nav-btn p" id="bio-next">下一節 →</button>
    `;

    wrap.append(bar, prog, stage, ctrl);
    if (prefix.length) {
      prefix[prefix.length - 1].after(wrap);
    } else {
      notes.prepend(wrap);
    }
    if (trailingDone) notes.appendChild(trailingDone);
    bioWrap = wrap;

    const setBioSlide = (idx) => {
      bioCur = Math.max(0, Math.min(bioSlides.length - 1, idx));
      bioSlides.forEach((s, i) => s.classList.toggle("active", i === bioCur));
      secNav.querySelectorAll(".bio-sec-btn").forEach((b, i) => b.classList.toggle("on", i === bioCur));
      const barFill = document.getElementById("bio-prog-bar");
      if (barFill) barFill.style.width = ((bioCur + 1) / bioSlides.length * 100).toFixed(1) + "%";
      const ctr = document.getElementById("bio-counter");
      if (ctr) ctr.textContent = "Slide " + (bioCur + 1) + " / " + bioSlides.length;
      const pv = document.getElementById("bio-prev"), nx = document.getElementById("bio-next");
      if (pv) pv.disabled = bioCur === 0;
      if (nx) nx.disabled = bioCur === bioSlides.length - 1;
      save(K_BIO_SLIDE, String(bioCur));
    };
    wrap.__setBioSlide = setBioSlide;

    document.getElementById("bio-prev").addEventListener("click", () => { setBioSlide(bioCur - 1); wrap.scrollIntoView({ behavior: "smooth", block: "start" }); });
    document.getElementById("bio-next").addEventListener("click", () => { setBioSlide(bioCur + 1); wrap.scrollIntoView({ behavior: "smooth", block: "start" }); });
    btnAll.addEventListener("click", () => {
      const on = wrap.classList.toggle("show-all");
      btnAll.textContent = on ? "🎞️ 切回投影片 (W)" : "📄 展開全部 (W)";
    });
    btnFocus.addEventListener("click", () => toggleTheater());

    const saved = Number(load(K_BIO_SLIDE, "0"));
    setBioSlide(Number.isInteger(saved) && saved >= 0 && saved < bioSlides.length ? saved : 0);

    // Update view tab label from 考點速記 -> 考點投影片
    const vn = document.getElementById("v-notes");
    if (vn && vn.textContent.trim() === "考點速記") {
      vn.textContent = "考點投影片 (" + bioSlides.length + " 節)";
    }
  }

  // ---------- Inject Theater Button into Molbio PPT Toolbar ----------
  function enhanceMolbioToolbar() {
    const tools = document.querySelector("#ppt-deck .ppt-tools");
    if (tools && !tools.querySelector("[data-ux-theater-btn]")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ppt-tbtn";
      btn.dataset.uxTheaterBtn = "1";
      btn.textContent = "🖥️ 放大簡報 (F)";
      btn.addEventListener("click", () => toggleTheater());
      tools.prepend(btn);
    }
    const hint = document.querySelector(".ppt-kbd-hint");
    if (hint) {
      hint.textContent = "←/→ 換頁 · [/] 換節 · A–D 答隨堂 · Z 放大圖 · F 滿版 · ? 快捷鍵";
    }
  }

  // ---------- Match Keycap Badges (1-6 Left, Q-Y Right) ----------
  function decorateMatchKeys() {
    const cl = document.getElementById("col-l"), cr = document.getElementById("col-r");
    if (!cl || !cr) return;
    [...cl.querySelectorAll(".mi")].forEach((b, i) => {
      if (b.querySelector(".ux-mkey")) return;
      const body = document.createElement("span");
      body.className = "ux-mbody";
      while (b.firstChild) body.appendChild(b.firstChild);
      const k = document.createElement("span");
      k.className = "ux-mkey";
      k.textContent = String(i + 1);
      b.append(k, body);
    });
    [...cr.querySelectorAll(".mi")].forEach((b, i) => {
      if (b.querySelector(".ux-mkey")) return;
      const body = document.createElement("span");
      body.className = "ux-mbody";
      while (b.firstChild) body.appendChild(b.firstChild);
      const k = document.createElement("span");
      k.className = "ux-mkey";
      k.textContent = (MATCH_R_KEYS[i] || "").toUpperCase();
      b.append(k, body);
    });
  }
  const boardEl = document.getElementById("board");
  if (boardEl && window.MutationObserver) {
    new MutationObserver(() => decorateMatchKeys()).observe(boardEl, { childList: true, subtree: true });
  }

  // ---------- Quiz Keyboard Focus Tracking ----------
  let quizFocusIdx = 0;
  function getQuizCards() {
    return [...document.querySelectorAll("#list .q")];
  }
  function setQuizFocus(idx, scroll) {
    const cards = getQuizCards();
    if (!cards.length) return;
    quizFocusIdx = Math.max(0, Math.min(cards.length - 1, idx));
    cards.forEach((c, i) => c.classList.toggle("ux-kbd-cur", i === quizFocusIdx));
    if (scroll) {
      cards[quizFocusIdx].scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  const listEl = document.getElementById("list");
  if (listEl) {
    listEl.addEventListener("click", e => {
      const card = e.target.closest && e.target.closest(".q");
      if (!card) return;
      const idx = getQuizCards().indexOf(card);
      if (idx >= 0) setQuizFocus(idx, false);
    });
    if (window.MutationObserver) {
      new MutationObserver(() => {
        const cards = getQuizCards();
        if (cards.length) {
          quizFocusIdx = Math.max(0, Math.min(cards.length - 1, quizFocusIdx));
          cards.forEach((c, i) => c.classList.toggle("ux-kbd-cur", i === quizFocusIdx));
        }
      }).observe(listEl, { childList: true });
    }
  }

  // ---------- Hub Index Card Focus ----------
  let hubFocusIdx = -1;
  function getHubCards() {
    return [...document.querySelectorAll(".grid .card")];
  }
  function setHubFocus(idx) {
    const cards = getHubCards();
    if (!cards.length) return;
    hubFocusIdx = ((idx % cards.length) + cards.length) % cards.length;
    cards.forEach((c, i) => c.classList.toggle("ux-kbd-cur", i === hubFocusIdx));
    cards[hubFocusIdx].scrollIntoView({ behavior: "smooth", block: "center" });
    cards[hubFocusIdx].focus({ preventScroll: true });
  }

  // ---------- Floating HUD & Help Modal ----------
  let helpModal = null;
  function buildHudAndHelp() {
    if (document.getElementById("ux-kbd-hud")) return;
    const hud = document.createElement("div");
    hud.className = "ux-kbd-hud";
    hud.id = "ux-kbd-hud";
    hud.innerHTML = `
      <button type="button" class="ux-hud-btn" id="ux-hud-theater" title="專注放大簡報 (F)">🖥️ <span class="ux-hud-lbl">放大</span><kbd class="ux-k">F</kbd></button>
      <button type="button" class="ux-hud-btn" id="ux-hud-hl" title="開關重點螢光標記 (H)">✨ <span class="ux-hud-lbl">重點標記</span><kbd class="ux-k">H</kbd></button>
      <button type="button" class="ux-hud-btn" id="ux-hud-theme" title="切換深色/淺色 (T)">🌓 <kbd class="ux-k">T</kbd></button>
      <button type="button" class="ux-hud-btn" id="ux-hud-help" title="鍵盤快捷鍵說明 (?)">⌨️ <span class="ux-hud-lbl">快捷鍵</span><kbd class="ux-k">?</kbd></button>
    `;
    document.body.appendChild(hud);
    document.getElementById("ux-hud-theater").addEventListener("click", () => toggleTheater());
    document.getElementById("ux-hud-hl").addEventListener("click", () => {
      hlOn = !hlOn; applyHl();
      showToast(hlOn ? "✨ 已開啟考點重點螢光標記" : "已切回柔和文字模式");
    });
    document.getElementById("ux-hud-theme").addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      showToast(next === "dark" ? "🌙 已切換至深色模式" : "☀️ 已切換至淺色模式");
    });
    document.getElementById("ux-hud-help").addEventListener("click", () => toggleHelpModal());

    const bg = document.createElement("div");
    bg.className = "ux-modal-bg";
    bg.id = "ux-help-modal";
    bg.hidden = true;
    bg.innerHTML = `<div class="ux-help-card" role="dialog" aria-modal="true" aria-label="鍵盤快捷鍵說明">
      <div class="ux-help-hd">
        <h3>⌨️ 全站鍵盤快捷鍵指南</h3>
        <button type="button" class="ux-hud-btn" id="ux-help-close">✕ 關閉 (<kbd class="ux-k">Esc</kbd>)</button>
      </div>
      <div class="ux-help-grid">
        <div class="ux-help-sec">
          <h4>🌐 全域切換與顯示</h4>
          <div class="ux-help-row"><span>投影片 / 連連看 / 題目</span><span><kbd class="ux-k">1</kbd> <kbd class="ux-k">2</kbd> <kbd class="ux-k">3</kbd> 或 <kbd class="ux-k">V</kbd></span></div>
          <div class="ux-help-row"><span>簡報專注滿版放大</span><span><kbd class="ux-k">F</kbd></span></div>
          <div class="ux-help-row"><span>重點文字螢光標記開關</span><span><kbd class="ux-k">H</kbd></span></div>
          <div class="ux-help-row"><span>切換深色 / 淺色主題</span><span><kbd class="ux-k">T</kbd></span></div>
          <div class="ux-help-row"><span>關閉任何面板 / 退出放大</span><span><kbd class="ux-k">Esc</kbd></span></div>
        </div>
        <div class="ux-help-sec">
          <h4>🎞️ 課程投影片模式</h4>
          <div class="ux-help-row"><span>上一頁 / 下一頁投影片</span><span><kbd class="ux-k">←</kbd> <kbd class="ux-k">→</kbd> / <kbd class="ux-k">PgUp</kbd> <kbd class="ux-k">PgDn</kbd></span></div>
          <div class="ux-help-row"><span>上一節 / 下一節總覽</span><span><kbd class="ux-k">[</kbd> <kbd class="ux-k">]</kbd> 或 <kbd class="ux-k">Shift</kbd>+<kbd class="ux-k">←/→</kbd></span></div>
          <div class="ux-help-row"><span>總覽頁切換互動節點 / 導覽</span><span><kbd class="ux-k">↑</kbd> <kbd class="ux-k">↓</kbd> · <kbd class="ux-k">Space</kbd></span></div>
          <div class="ux-help-row"><span>直接作答本頁隨堂單選 / 重做</span><span><kbd class="ux-k">A</kbd>–<kbd class="ux-k">D</kbd> · <kbd class="ux-k">R</kbd></span></div>
          <div class="ux-help-row"><span>放大本頁圖解 / 流程圖 / 目錄 / 展開</span><span><kbd class="ux-k">Z</kbd> · <kbd class="ux-k">M</kbd> · <kbd class="ux-k">G</kbd> · <kbd class="ux-k">W</kbd></span></div>
        </div>
        <div class="ux-help-sec">
          <h4>📝 題目練習 ＆ 國考題庫</h4>
          <div class="ux-help-row"><span>上一題 / 下一題（聚焦高亮）</span><span><kbd class="ux-k">↑</kbd> <kbd class="ux-k">↓</kbd> 或 <kbd class="ux-k">J</kbd> <kbd class="ux-k">K</kbd></span></div>
          <div class="ux-help-row"><span>跳至下一題「未作答」</span><span><kbd class="ux-k">N</kbd></span></div>
          <div class="ux-help-row"><span>選擇當前題目選項 A–D</span><span><kbd class="ux-k">A</kbd> <kbd class="ux-k">B</kbd> <kbd class="ux-k">C</kbd> <kbd class="ux-k">D</kbd></span></div>
          <div class="ux-help-row"><span>前往該題投影片 / 返回原題</span><span><kbd class="ux-k">P</kbd> · <kbd class="ux-k">B</kbd></span></div>
          <div class="ux-help-row"><span>國考題庫聚焦關鍵字搜尋</span><span><kbd class="ux-k">/</kbd></span></div>
        </div>
        <div class="ux-help-sec">
          <h4>🔗 連連看配對模式</h4>
          <div class="ux-help-row"><span>切換上一組 / 下一組</span><span><kbd class="ux-k">←</kbd> <kbd class="ux-k">→</kbd></span></div>
          <div class="ux-help-row"><span>點選左欄第 1–6 項</span><span><kbd class="ux-k">1</kbd>–<kbd class="ux-k">6</kbd></span></div>
          <div class="ux-help-row"><span>點選右欄第 1–6 項</span><span><kbd class="ux-k">Q</kbd> <kbd class="ux-k">W</kbd> <kbd class="ux-k">E</kbd> <kbd class="ux-k">R</kbd> <kbd class="ux-k">T</kbd> <kbd class="ux-k">Y</kbd></span></div>
          <div class="ux-help-row"><span>重新洗牌本組</span><span><kbd class="ux-k">S</kbd></span></div>
          <div class="ux-help-row"><span>連連看切分頁（避免與 1–6 衝突）</span><span><kbd class="ux-k">V</kbd> 或 <kbd class="ux-k">Shift</kbd>+<kbd class="ux-k">1/2/3</kbd></span></div>
        </div>
      </div>
    </div>`;
    bg.addEventListener("click", e => { if (e.target === bg) toggleHelpModal(false); });
    document.body.appendChild(bg);
    bg.querySelector("#ux-help-close").addEventListener("click", () => toggleHelpModal(false));
    helpModal = bg;
  }
  function toggleHelpModal(force) {
    if (!helpModal) return;
    const open = typeof force === "boolean" ? force : helpModal.hidden;
    helpModal.hidden = !open;
  }

  function updateHudState() {
    const th = document.body.classList.contains("ux-theater");
    const bT = document.getElementById("ux-hud-theater");
    if (bT) bT.classList.toggle("on", th);
    document.querySelectorAll("[data-ux-theater-btn]").forEach(b => {
      b.classList.toggle("on", th);
      b.textContent = th ? "🗗 退出放大 (F)" : "🖥️ 放大簡報 (F)";
    });
    const bH = document.getElementById("ux-hud-hl");
    if (bH) bH.classList.toggle("on", hlOn);
    const bTh = document.getElementById("ux-hud-theme");
    if (bTh) bTh.firstChild.nodeValue = currentTheme() === "dark" ? "☀️ " : "🌙 ";
  }

  // ---------- Determine Active View ----------
  function activeView() {
    const vn = document.getElementById("view-notes");
    const vm = document.getElementById("view-match");
    const vq = document.getElementById("view-quiz");
    if (vn && !vn.hidden) return "notes";
    if (vm && !vm.hidden) return "match";
    if (vq && !vq.hidden) return "quiz";
    if (document.querySelector(".grid .card")) return "hub";
    return "other";
  }

  function switchView(target) {
    const map = { notes: "v-notes", match: "v-match", quiz: "v-quiz" };
    const link = document.getElementById(map[target]);
    if (!link) return false;
    link.click();
    if (target === "quiz") setTimeout(() => setQuizFocus(quizFocusIdx, true), 40);
    if (target === "match") setTimeout(decorateMatchKeys, 30);
    const names = { notes: "📖 課程投影片", match: "🔗 連連看", quiz: "📝 題目練習" };
    showToast("已切換至：" + names[target]);
    return true;
  }

  // ---------- Unified Capture-Phase Keyboard Controller ----------
  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const activeEl = document.activeElement;
    const tag = activeEl ? activeEl.tagName.toLowerCase() : "";
    const isTyping = tag === "input" || tag === "textarea" || tag === "select" || (activeEl && activeEl.isContentEditable);

    // Esc always works (even while typing)
    if (e.key === "Escape") {
      if (isTyping) { activeEl.blur(); return; }
      if (zoomModal && !zoomModal.hidden) { closeSvgZoom(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (helpModal && !helpModal.hidden) { toggleHelpModal(false); e.preventDefault(); e.stopImmediatePropagation(); return; }
      const md = document.getElementById("ppt-map-drawer");
      const td = document.getElementById("ppt-toc-drawer");
      if (md && !md.hidden) { document.getElementById("btn-ppt-map")?.click(); e.preventDefault(); return; }
      if (td && !td.hidden) { document.getElementById("btn-ppt-toc")?.click(); e.preventDefault(); return; }
      if (document.body.classList.contains("ux-theater")) { toggleTheater(false); e.preventDefault(); return; }
      return;
    }

    if (isTyping) return;

    const k = e.key;
    const kl = k.toLowerCase();
    const view = activeView();

    // Help modal (?)
    if (k === "?" || (k === "/" && e.shiftKey)) {
      e.preventDefault(); e.stopImmediatePropagation();
      toggleHelpModal();
      return;
    }
    if ((helpModal && !helpModal.hidden) || (zoomModal && !zoomModal.hidden)) {
      if (kl === "z" && zoomModal && !zoomModal.hidden) { closeSvgZoom(); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }

    // Global display toggles
    if (kl === "f") { e.preventDefault(); e.stopImmediatePropagation(); toggleTheater(); return; }
    if (kl === "h") { e.preventDefault(); e.stopImmediatePropagation(); hlOn = !hlOn; applyHl(); showToast(hlOn ? "✨ 已開啟考點重點螢光標記" : "已切回柔和文字模式"); return; }
    if (kl === "t" && view !== "match") {
      e.preventDefault(); e.stopImmediatePropagation();
      const next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      showToast(next === "dark" ? "🌙 深色模式" : "☀️ 淺色模式");
      return;
    }

    // Global view switching
    if (kl === "v" && document.getElementById("v-notes")) {
      e.preventDefault(); e.stopImmediatePropagation();
      const order = ["notes", "match", "quiz"];
      const next = order[(order.indexOf(view) + 1) % order.length];
      switchView(next);
      return;
    }
    if (e.shiftKey && (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3")) {
      const idx = Number(e.code.slice(5)) - 1;
      if (switchView(["notes", "match", "quiz"][idx])) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
    if (view !== "match" && !e.shiftKey && (k === "1" || k === "2" || k === "3") && document.getElementById("v-notes")) {
      if (switchView(["notes", "match", "quiz"][Number(k) - 1])) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }

    // ---------- NOTES / SLIDES VIEW ----------
    if (view === "notes") {
      const pptDeck = document.getElementById("ppt-deck");
      // Molbio PPT Deck
      if (pptDeck) {
        const showAll = pptDeck.classList.contains("show-all");
        const activeSlide = pptDeck.querySelector(".ppt-slide.active");
        const ovMod = activeSlide ? activeSlide.querySelector("[data-ov-tabs]") : null;

        // Section jump ([ / ] or Shift + ArrowLeft/ArrowRight)
        if (k === "[" || k === "]" || (e.shiftKey && (k === "ArrowLeft" || k === "ArrowRight"))) {
          const secBtns = [...pptDeck.querySelectorAll(".ppt-sec-btn")];
          const curSecIdx = secBtns.findIndex(b => b.classList.contains("on"));
          const dir = (k === "]" || k === "ArrowRight") ? 1 : -1;
          const nextBtn = secBtns[curSecIdx + dir];
          if (nextBtn) {
            e.preventDefault(); e.stopImmediatePropagation();
            nextBtn.click();
            pptDeck.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          return;
        }

        // Slide prev / next (instant snappy scroll like PowerPoint/Keynote)
        if (!showAll && (k === "ArrowLeft" || k === "PageUp")) {
          e.preventDefault(); e.stopImmediatePropagation();
          const btn = document.getElementById("ppt-prev-top");
          if (btn && !btn.disabled) { btn.click(); pptDeck.scrollIntoView({ behavior: "auto", block: "start" }); }
          return;
        }
        if (!showAll && (k === "ArrowRight" || k === "PageDown")) {
          e.preventDefault(); e.stopImmediatePropagation();
          const btn = document.getElementById("ppt-next-top");
          if (btn && !btn.disabled) { btn.click(); pptDeck.scrollIntoView({ behavior: "auto", block: "start" }); }
          return;
        }
        if (!showAll && (k === "Home" || k === "End")) {
          const tocBtns = [...pptDeck.querySelectorAll(".ppt-toc-item")];
          const tgt = k === "Home" ? tocBtns[0] : tocBtns[tocBtns.length - 1];
          if (tgt) { e.preventDefault(); e.stopImmediatePropagation(); tgt.click(); pptDeck.scrollIntoView({ behavior: "auto", block: "start" }); }
          return;
        }

        // Interactive Overview node cycling (Up/Down or Q/E, Space for tour)
        if (ovMod && !showAll) {
          if (k === "ArrowUp" || k === "ArrowDown" || kl === "q" || kl === "e") {
            const pills = [...ovMod.querySelectorAll(".fork-pill")];
            if (pills.length) {
              const curI = Math.max(0, pills.findIndex(p => p.classList.contains("on")));
              const dir = (k === "ArrowDown" || kl === "e") ? 1 : -1;
              const nextI = (curI + dir + pills.length) % pills.length;
              e.preventDefault(); e.stopImmediatePropagation();
              pills[nextI].click();
              return;
            }
          }
          if (k === " ") {
            const tourBtn = ovMod.querySelector("[data-ov-tour]") || ovMod.querySelector("[data-toggle-anim]");
            if (tourBtn) { e.preventDefault(); e.stopImmediatePropagation(); tourBtn.click(); return; }
          }
        }

        // Active slide drill shortcuts (A-D MCQ, R retry, Enter focus short input)
        if (activeSlide && !showAll) {
          const drill = activeSlide.querySelector(".ppt-drill");
          if (drill) {
            const abcd = { a: 0, b: 1, c: 2, d: 3 };
            if (kl in abcd) {
              const opts = drill.querySelectorAll(".dr-opt");
              const btn = opts[abcd[kl]];
              if (btn && !btn.disabled) {
                e.preventDefault(); e.stopImmediatePropagation();
                btn.click();
                drill.scrollIntoView({ behavior: "smooth", block: "nearest" });
                return;
              }
            }
            if (kl === "r") {
              const retryBtn = [...drill.querySelectorAll(".dr-btn")].find(b => /重做|重新|再配/.test(b.textContent));
              if (retryBtn) { e.preventDefault(); e.stopImmediatePropagation(); retryBtn.click(); return; }
            }
            if (k === "Enter") {
              const inp = drill.querySelector(".dr-input:not(:disabled)");
              if (inp) { e.preventDefault(); e.stopImmediatePropagation(); inp.focus(); return; }
            }
          }
          // Zoom SVG on active slide (Z)
          if (kl === "z") {
            const fig = activeSlide.querySelector(".ppt-fig-box");
            if (fig) { e.preventDefault(); e.stopImmediatePropagation(); openSvgZoom(fig); return; }
          }
        }

        // Drawers & tools (M map, G toc, W show-all, B back to quiz)
        if (kl === "m") { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById("btn-ppt-map")?.click(); return; }
        if (kl === "g") { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById("btn-ppt-toc")?.click(); return; }
        if (kl === "w") { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById("btn-ppt-all")?.click(); return; }
        if (kl === "b" || k === "Backspace") {
          const retBar = document.getElementById("ppt-quiz-ret");
          if (retBar && !retBar.hidden) { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById("btn-back-quiz")?.click(); return; }
        }
        return;
      }

      // Biochem Slide Deck
      if (bioWrap && bioWrap.__setBioSlide) {
        const showAll = bioWrap.classList.contains("show-all");
        if (!showAll && (k === "ArrowLeft" || k === "PageUp")) {
          e.preventDefault(); e.stopImmediatePropagation();
          bioWrap.__setBioSlide(bioCur - 1);
          bioWrap.scrollIntoView({ behavior: "auto", block: "start" });
          return;
        }
        if (!showAll && (k === "ArrowRight" || k === "PageDown")) {
          e.preventDefault(); e.stopImmediatePropagation();
          bioWrap.__setBioSlide(bioCur + 1);
          bioWrap.scrollIntoView({ behavior: "auto", block: "start" });
          return;
        }
        if (!showAll && (k === "Home" || k === "End")) {
          e.preventDefault(); e.stopImmediatePropagation();
          bioWrap.__setBioSlide(k === "Home" ? 0 : bioSlides.length - 1);
          bioWrap.scrollIntoView({ behavior: "auto", block: "start" });
          return;
        }
        if (kl === "w") { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById("bio-btn-all")?.click(); return; }
      }
      return;
    }

    // ---------- MATCH VIEW ----------
    if (view === "match") {
      if (k === "ArrowLeft") {
        e.preventDefault(); e.stopImmediatePropagation();
        const b = document.getElementById("m-prev"); if (b && !b.disabled) b.click();
        return;
      }
      if (k === "ArrowRight") {
        e.preventDefault(); e.stopImmediatePropagation();
        const b = document.getElementById("m-next"); if (b && !b.disabled) b.click();
        return;
      }
      if (kl === "s") { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById("m-shuffle")?.click(); return; }
      if (/^[1-8]$/.test(k)) {
        const btns = document.querySelectorAll("#col-l .mi");
        const b = btns[Number(k) - 1];
        if (b && !b.classList.contains("done")) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
        return;
      }
      const rIdx = MATCH_R_KEYS.indexOf(kl);
      if (rIdx >= 0) {
        const btns = document.querySelectorAll("#col-r .mi");
        const b = btns[rIdx];
        if (b && !b.classList.contains("done")) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
        return;
      }
      return;
    }

    // ---------- QUIZ VIEW (Chapters + National Exam Bank) ----------
    if (view === "quiz") {
      if (k === "/") {
        const kw = document.getElementById("f-kw");
        if (kw) { e.preventDefault(); e.stopImmediatePropagation(); kw.focus(); return; }
      }
      const cards = getQuizCards();
      if (!cards.length) return;

      if (k === "ArrowDown" || kl === "j" || k === "ArrowRight") {
        e.preventDefault(); e.stopImmediatePropagation();
        if (quizFocusIdx < cards.length - 1) {
          setQuizFocus(quizFocusIdx + 1, true);
        } else {
          const pn = document.getElementById("p-next");
          if (pn && !pn.disabled) { pn.click(); quizFocusIdx = 0; setTimeout(() => setQuizFocus(0, true), 40); }
        }
        return;
      }
      if (k === "ArrowUp" || kl === "k" || k === "ArrowLeft") {
        e.preventDefault(); e.stopImmediatePropagation();
        if (quizFocusIdx > 0) {
          setQuizFocus(quizFocusIdx - 1, true);
        } else {
          const pp = document.getElementById("p-prev");
          if (pp && !pp.disabled) { pp.click(); setTimeout(() => setQuizFocus(getQuizCards().length - 1, true), 40); }
        }
        return;
      }
      if (kl === "n") {
        e.preventDefault(); e.stopImmediatePropagation();
        let found = -1;
        for (let step = 1; step <= cards.length; step++) {
          const i = (quizFocusIdx + step) % cards.length;
          if (!cards[i].classList.contains("done")) { found = i; break; }
        }
        if (found >= 0) setQuizFocus(found, true);
        else showToast("🎉 本頁題目皆已作答完成！");
        return;
      }
      const abcd = { a: 0, b: 1, c: 2, d: 3 };
      if (kl in abcd) {
        const curCard = cards[quizFocusIdx] || cards[0];
        if (curCard && !curCard.classList.contains("done")) {
          const opts = curCard.querySelectorAll(".opt");
          const btn = opts[abcd[kl]];
          if (btn) {
            e.preventDefault(); e.stopImmediatePropagation();
            btn.click();
            setTimeout(() => setQuizFocus(quizFocusIdx, false), 30);
          }
        }
        return;
      }
      if (kl === "p") {
        const curCard = cards[quizFocusIdx];
        const pptBtn = curCard ? curCard.querySelector(".q-ppt-btn") : null;
        if (pptBtn) { e.preventDefault(); e.stopImmediatePropagation(); pptBtn.click(); }
        return;
      }
      return;
    }

    // ---------- HUB (index.html) ----------
    if (view === "hub") {
      if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); e.stopImmediatePropagation(); setHubFocus(hubFocusIdx + 1); }
      else if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); e.stopImmediatePropagation(); setHubFocus(hubFocusIdx <= 0 ? getHubCards().length - 1 : hubFocusIdx - 1); }
    }
  }

  // ---------- Initialize Everything ----------
  function init() {
    upgradeBiochemNotesToSlides();
    enhanceMolbioToolbar();
    enhanceKeypoints();
    decorateMatchKeys();
    buildHudAndHelp();
    applyHl();
    updateHudState();
    if (activeView() === "quiz") setQuizFocus(0, false);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("hashchange", () => {
      setTimeout(() => {
        if (activeView() === "quiz") setQuizFocus(quizFocusIdx, false);
        if (activeView() === "match") decorateMatchKeys();
      }, 30);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
