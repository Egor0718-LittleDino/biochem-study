/* ==========================================================================
   Molecular Biology Chapters — Print-Ready PDF Exporter (PPT + Match + Quiz)
   + Google Drive Cloud Folder Shortcut
   ========================================================================== */
(function () {
  if (window.__molbioPdfReady) return;
  window.__molbioPdfReady = true;

  const DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1rxz3cLpsPkPRzNM9RROLq55_7ao-P7-1";

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function highlightKwHtml(text, kwList) {
    const raw = String(text ?? "");
    if (!kwList || !kwList.length) return esc(raw);
    const cleaned = [...new Set(kwList.filter(k => k && String(k).trim().length > 0))]
      .sort((a, b) => String(b).length - String(a).length);
    if (!cleaned.length) return esc(raw);
    const re = new RegExp("(" + cleaned.map(k => String(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
    return raw.split(re).map((part, i) => (i % 2 === 1 ? `<mark class="kw">${esc(part)}</mark>` : esc(part))).join("");
  }

  function safeGlobal(expr) {
    try { return (0, eval)(expr); } catch (e) { return undefined; }
  }

  function collectOverviewTabs(slideEl) {
    const mod = slideEl.querySelector("[data-ov-tabs]");
    if (mod) {
      const modId = mod.getAttribute("data-ov-tabs");
      const ovData = safeGlobal("typeof OV_TAB_DATA !== 'undefined' ? OV_TAB_DATA : null");
      if (ovData && ovData[modId]) return ovData[modId];
    }
    // Fallback for Ch25 / Ch26 custom interactive overviews (.ov-mod with .fork-pill buttons)
    const anyMod = slideEl.querySelector(".ov-mod");
    if (!anyMod) return [];
    const pills = [...anyMod.querySelectorAll(".fork-pill")];
    if (!pills.length) return [];
    const activeIdx = Math.max(0, pills.findIndex(p => p.classList.contains("on")));
    const tabs = [];
    pills.forEach((p, idx) => {
      p.click();
      const title = anyMod.querySelector(".rp-sys")?.textContent?.trim() || p.textContent.trim();
      const badge = anyMod.querySelector(".rp-dis:not([hidden])")?.textContent?.trim() || "";
      const steps = [...anyMod.querySelectorAll(".rp-flow > span")].map(s => s.textContent.trim()).filter(Boolean);
      const note = anyMod.querySelector(".rp-key")?.innerHTML || "";
      const color = anyMod.querySelector(".rep-panel")?.style?.borderLeftColor || "#1a6680";
      tabs.push({ label: p.textContent.trim(), title, badge, steps, note, color });
    });
    if (pills[activeIdx]) pills[activeIdx].click();
    return tabs;
  }

  function formatDrillHtml(key, drill) {
    if (!drill) return "";
    let body = `<div class="pr-drill-hd">⚡ 隨堂即時練</div>`;
    body += `<div><b>題目：</b>${highlightKwHtml(drill.q, drill.kw)}</div>`;
    if (drill.type === "mcq-zh" || drill.type === "mcq-en") {
      const opts = (drill.o || []).map((t, j) => {
        const txt = Array.isArray(t) ? t[0] : t;
        const ok = j === drill.a;
        return `<div style="margin-top:2px;${ok ? "font-weight:700;color:#186a43;" : ""}">${"ABCD"[j]}) ${ok ? highlightKwHtml(txt, drill.kw) + " ✓" : esc(txt)}</div>`;
      }).join("");
      body += `<div style="margin-top:3px">${opts}</div>`;
      body += `<div class="pr-drill-ans"><b>正解 ${"ABCD"[drill.a]} 解析：</b>${highlightKwHtml(drill.exp || "", drill.kw)}</div>`;
    } else if (drill.type === "order") {
      body += `<div class="pr-drill-ans"><b>正確順序：</b>${(drill.steps || []).map((s, i) => `(${i + 1}) ${esc(s)}`).join(" → ")}<br><b>重點解析：</b>${highlightKwHtml(drill.exp || "", drill.kw)}</div>`;
    } else if (drill.type === "mini-match") {
      const ps = (drill.pairs || []).map(p => `<span><b>${esc(p[0])}</b> ⇄ ${esc(p[1])}</span>`).join(" ｜ ");
      body += `<div class="pr-drill-ans"><b>正解配對：</b>${ps}<br><b>解析：</b>${highlightKwHtml(drill.exp || "", drill.kw)}</div>`;
    } else if (drill.type === "short") {
      body += `<div class="pr-drill-ans"><b>參考解答：</b>${highlightKwHtml(drill.model || "", drill.kw)}</div>`;
    }
    return `<div class="pr-drill">${body}</div>`;
  }

  function buildPrintDocument(opts) {
    const cfg = Object.assign({
      includePpt: true,
      includeDrills: true,
      includeMatch: true,
      includeQuiz: true,
      quizMode: "explained", // "explained" | "blank"
    }, opts || {});

    const QUIZ = safeGlobal("typeof QUIZ !== 'undefined' ? QUIZ : []") || [];
    const MATCH = safeGlobal("typeof MATCH !== 'undefined' ? MATCH : []") || [];
    const SLIDE_DRILLS = safeGlobal("typeof SLIDE_DRILLS !== 'undefined' ? SLIDE_DRILLS : {}") || {};
    const SLIDE_META = safeGlobal("typeof SLIDE_META !== 'undefined' ? SLIDE_META : []") || [];
    const SLIDE_IDX_BY_KEY = safeGlobal("typeof SLIDE_IDX_BY_KEY !== 'undefined' ? SLIDE_IDX_BY_KEY : {}") || {};

    const h1 = document.querySelector("header.top h1")?.textContent?.trim() || document.title;
    const storyEl = document.querySelector(".story");
    const storyHtml = storyEl ? storyEl.innerHTML : (document.querySelector(".lede")?.textContent || "");
    const slides = [...document.querySelectorAll("#ppt-deck .ppt-slide")];
    const totalMatchPairs = MATCH.reduce((acc, g) => acc + ((g.p || g.pairs || []).length), 0);
    const todayStr = new Date().toISOString().slice(0, 10);

    let html = "";
    // Cover Banner
    html += `<div class="pr-cover">
      <div class="pr-kicker">MOLECULAR BIOLOGY · 分子生物學完整複習講義 PDF</div>
      <h1>${esc(h1)}</h1>
      <div class="pr-story">${storyHtml}</div>
      <div class="pr-stats">
        <span>📑 課程投影片 ${slides.length} 頁</span>
        <span>⚡ 隨堂即時練 ${Object.keys(SLIDE_DRILLS).length} 題</span>
        <span>🔗 連連看精華 ${MATCH.length} 組（${totalMatchPairs} 對）</span>
        <span>📝 單選題庫 ${QUIZ.length} 題（${cfg.quizMode === "blank" ? "測驗卷＋解答表" : "紅字詳解版"}）</span>
        <span>📅 ${todayStr}</span>
      </div>
    </div>`;

    // Part 1: PPT Slides + Overview Summaries + Drills
    if (cfg.includePpt && slides.length) {
      html += `<h2 class="pr-part-hd">第一部分：課程投影片與核心精華整理（共 ${slides.length} 頁）</h2>`;
      slides.forEach((sl, idx) => {
        const meta = SLIDE_META[idx] || {};
        const secTag = sl.querySelector(".ppt-sec-tag")?.textContent?.trim() || meta.sec || "";
        const titleEl = sl.querySelector(".ppt-title");
        const hasTitleExam = !!(titleEl && titleEl.querySelector(".hit"));
        const titleTxt = titleEl
          ? [...titleEl.childNodes].filter(n => !(n.nodeType === 1 && n.classList.contains("hit"))).map(n => n.textContent).join("").trim()
          : (meta.title || `Slide ${idx + 1}`);
        const pgTxt = sl.querySelector(".ppt-pg")?.textContent?.trim() || "";
        const isOv = sl.classList.contains("is-ov") || sl.classList.contains("is-overview") || !!sl.querySelector(".ov-mod");
        const sxEl = sl.querySelector(".ppt-sx");
        const figSvg = sl.querySelector(".ppt-fig-box svg");
        const leftPts = sl.querySelectorAll(".ppt-col-text .ppt-pts > li, .ppt-grid > .ppt-pts > li");
        const rightPts = sl.querySelectorAll(".ppt-col-fig .ppt-pts > li");
        const tbls = [...sl.querySelectorAll(".ppt-tbls .tbl")];
        const drillKey = sl.getAttribute("data-skey") || meta.key || meta.k || "";

        const estTall = (leftPts.length + rightPts.length >= 3) || tbls.length > 0 || isOv;
        html += `<section class="pr-slide${estTall ? " is-tall" : ""}">`;
        html += `<div class="pr-slide-hd">
          <span class="pr-sec-tag">${esc(secTag)}</span>
          <h3>${esc(titleTxt)}${hasTitleExam ? ' <span class="ux-badge exam">🔥 國考</span>' : ""}</h3>
          <span class="pr-slide-meta">${pgTxt ? esc(pgTxt) + " · " : ""}Slide ${idx + 1} / ${slides.length}</span>
        </div>`;

        if (sxEl) {
          html += `<div class="pr-sx">${sxEl.innerHTML}</div>`;
        }

        if (isOv) {
          const ovSvg = sl.querySelector(".ov-svg-frame svg");
          if (ovSvg) {
            const clone = ovSvg.cloneNode(true);
            clone.classList.remove("has-focus");
            clone.querySelectorAll(".fk-node").forEach(n => n.classList.remove("active"));
            html += `<div class="pr-ov-svg">${clone.outerHTML}</div>`;
          }
          const tabs = collectOverviewTabs(sl);
          if (tabs.length) {
            html += `<div class="pr-ov-grid">${tabs.map((t, ti) => `
              <div class="pr-ov-item" style="border-left-color:${esc(t.color || "#1a6680")}">
                <b class="ov-t">${esc(t.title || t.label)} ${t.badge ? `<span class="ux-exam-code">${esc(t.badge)}</span>` : ""}</b>
                ${t.steps && t.steps.length ? `<div class="pr-ov-steps">${t.steps.map(esc).join(" → ")}</div>` : ""}
                <div>${t.note || ""}</div>
              </div>`).join("")}</div>`;
          }
        } else {
          const leftHtml = [...leftPts].map(li => li.outerHTML).join("");
          const rightHtml = [...rightPts].map(li => li.outerHTML).join("");
          if (figSvg) {
            const svgClone = figSvg.cloneNode(true);
            html += `<div class="pr-slide-grid">
              <ul class="pr-pts">${leftHtml}</ul>
              <div>
                <div class="pr-fig">${svgClone.outerHTML}</div>
                ${rightHtml ? `<ul class="pr-pts">${rightHtml}</ul>` : ""}
              </div>
            </div>`;
          } else {
            html += `<ul class="pr-pts">${leftHtml}${rightHtml}</ul>`;
          }
          if (tbls.length) {
            html += tbls.map(tb => `<div class="pr-tbl">${tb.innerHTML}</div>`).join("");
          }
          if (cfg.includeDrills && drillKey && SLIDE_DRILLS[drillKey]) {
            html += formatDrillHtml(drillKey, SLIDE_DRILLS[drillKey]);
          }
        }
        html += `</section>`;
      });
    }

    // Part 2: Match Pairs Study Sheet
    if (cfg.includeMatch && MATCH.length) {
      html += `<h2 class="pr-part-hd pr-page-break">第二部分：連連看考點速記總表（共 ${MATCH.length} 組・${totalMatchPairs} 對）</h2>`;
      MATCH.forEach((grp, gi) => {
        const gTitle = grp.t || grp.title || `第 ${gi + 1} 組`;
        const rows = grp.p || grp.pairs || [];
        html += `<div class="pr-match-grp">
          <h4>${gi + 1}. ${esc(gTitle)}</h4>
          <div class="pr-tbl"><table>
            <thead><tr><th style="width:28%">名詞／機制</th><th style="width:32%">核心對應</th><th>重點詳解與講義頁碼</th></tr></thead>
            <tbody>${rows.map(r => `<tr>
              <td><b>${esc(String(r[0] || "").replace(/\n/g, " "))}</b></td>
              <td>${esc(r[1] || "")}</td>
              <td>${esc(r[3] || r[2] || "")}${r[3] && r[2] ? ` <span class="ux-exam-code">${esc(r[2])}</span>` : ""}</td>
            </tr>`).join("")}</tbody>
          </table></div>
        </div>`;
      });
    }

    // Part 3: Full Quiz Bank
    if (cfg.includeQuiz && QUIZ.length) {
      const modeTitle = cfg.quizMode === "blank" ? "測驗卷版（文末附解答）" : "紅字關鍵字詳解版";
      html += `<h2 class="pr-part-hd pr-page-break">第三部分：完整單選題庫 — ${modeTitle}（共 ${QUIZ.length} 題）</h2>`;
      QUIZ.forEach((q, qi) => {
        const sIdx = SLIDE_IDX_BY_KEY[q.slide];
        const sTag = sIdx !== undefined ? `Slide #${sIdx + 1}` : (q.c || "");
        const showAns = cfg.quizMode !== "blank";
        html += `<div class="pr-q">
          <div class="pr-q-hd">
            <span class="pr-q-num">Q${qi + 1}</span>
            <span class="pr-q-chip">${esc(q.s || q.c || "")}</span>
            ${sTag ? `<span class="pr-q-chip">📖 ${esc(sTag)}</span>` : ""}
            ${showAns ? `<span class="pr-q-chip" style="color:#186a43;border-color:#186a43;background:#e3f3eb;font-weight:700">正解 ${"ABCD"[q.a]}</span>` : ""}
          </div>
          <p class="pr-q-stem">${showAns ? highlightKwHtml(q.q, q.kw) : esc(q.q)}</p>
          <div class="pr-q-opts">${(q.o || []).map((opt, j) => {
            const optTxt = Array.isArray(opt) ? opt[0] : opt;
            const optWhy = Array.isArray(opt) ? (opt[1] || "") : "";
            const isRight = j === q.a;
            if (!showAns) {
              return `<div class="pr-q-opt">□ ${"ABCD"[j]}) ${esc(optTxt)}</div>`;
            }
            return `<div class="pr-q-opt${isRight ? " is-ans" : ""}">
              <div><b>${"ABCD"[j]})</b> ${isRight ? highlightKwHtml(optTxt, q.kw) + " <b>✓</b>" : esc(optTxt)}</div>
              ${optWhy ? `<div class="pr-q-why">${highlightKwHtml(optWhy.replace(/^正確。/, ""), q.kw)}</div>` : ""}
            </div>`;
          }).join("")}</div>
        </div>`;
      });

      if (cfg.quizMode === "blank") {
        html += `<h2 class="pr-part-hd pr-page-break">附錄：單選題解答速查表</h2>
          <div class="pr-key-grid">${QUIZ.map((q, qi) => `<span>Q${qi + 1}: <b>${"ABCD"[q.a]}</b></span>`).join("")}</div>`;
      }
    }

    let root = document.getElementById("ux-print-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "ux-print-root";
      document.body.appendChild(root);
    }
    root.innerHTML = html;
    return root;
  }

  // Expose helper for headless batch PDF generation as well!
  window.__prepareMolbioPdf = function (opts) {
    buildPrintDocument(opts);
    document.body.classList.add("ux-printing");
    document.documentElement.setAttribute("data-theme", "light");
    return true;
  };

  // ---------- Accessible Export PDF Modal ----------
  let pdfModal = null, lastOpener = null;

  function openPdfModal(opener) {
    lastOpener = opener || document.activeElement;
    if (!pdfModal) {
      const QUIZ = safeGlobal("typeof QUIZ !== 'undefined' ? QUIZ : []") || [];
      const MATCH = safeGlobal("typeof MATCH !== 'undefined' ? MATCH : []") || [];
      const SLIDE_DRILLS = safeGlobal("typeof SLIDE_DRILLS !== 'undefined' ? SLIDE_DRILLS : {}") || {};
      const slideCount = document.querySelectorAll("#ppt-deck .ppt-slide").length;
      const matchPairs = MATCH.reduce((a, g) => a + ((g.p || g.pairs || []).length), 0);
      const chTitle = document.querySelector("header.top h1")?.textContent?.trim() || "分生章節";

      const bg = document.createElement("div");
      bg.className = "ux-modal-bg";
      bg.id = "ux-pdf-modal";
      bg.hidden = true;
      bg.innerHTML = `<div class="ux-pdf-card" role="dialog" aria-modal="true" aria-labelledby="ux-pdf-title">
        <div class="ux-help-hd">
          <h3 id="ux-pdf-title">📄 匯出本章完整 PDF 講義</h3>
          <button type="button" class="ux-hud-btn" id="ux-pdf-close">✕ 關閉 (<kbd class="ux-k">Esc</kbd>)</button>
        </div>
        <p class="ux-pdf-meta"><b>${esc(chTitle)}</b> — 自動轉為白底高對比 A4 排版（支援亮/暗色瀏覽環境，圖片與紅字重點皆完整保留）。</p>
        <div class="ux-pdf-opts">
          <label class="ux-pdf-chk">
            <input type="checkbox" id="ux-pdf-ppt" checked>
            <div><b>📑 PPT 投影片與精華整理（${slideCount} 頁）</b><small>含本章主線、各節總覽全展開卡片、SVG 圖解、螢光重點與表格</small></div>
          </label>
          <label class="ux-pdf-chk">
            <input type="checkbox" id="ux-pdf-drills" checked>
            <div><b>⚡ 每頁隨堂即時練（${Object.keys(SLIDE_DRILLS).length} 題・附詳解）</b><small>隨各頁投影片附上選擇、排序、連連看與簡答參考解答</small></div>
          </label>
          <label class="ux-pdf-chk">
            <input type="checkbox" id="ux-pdf-match" checked>
            <div><b>🔗 連連看精華對照表（${MATCH.length} 組・${matchPairs} 對）</b><small>整理為考前速查三欄對照表，附詳解與講義頁碼</small></div>
          </label>
          <div class="ux-pdf-chk" style="flex-direction:column;gap:6px;cursor:default">
            <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;width:100%">
              <input type="checkbox" id="ux-pdf-quiz" checked>
              <div><b>📝 完整單選題庫（${QUIZ.length} 題）</b><small>選擇「詳解版」直接複習關鍵字，或「測驗卷版」列印練習</small></div>
            </label>
            <div class="ux-pdf-mode" role="radiogroup" aria-label="題庫匯出模式">
              <label><input type="radio" name="ux-qmode" value="explained" checked> 紅字詳解版</label>
              <label><input type="radio" name="ux-qmode" value="blank"> 空白測驗卷＋解答表</label>
            </div>
          </div>
        </div>
        <div class="ux-pdf-err" id="ux-pdf-err" hidden>請至少勾選一項要匯出的內容。</div>
        <div class="ux-pdf-acts">
          <button type="button" class="ux-pdf-go" id="ux-pdf-go">🖨️ 立即匯出 / 另存 PDF</button>
          <a class="ux-pdf-drive" href="${DRIVE_FOLDER_URL}" target="_blank" rel="noopener">☁️ 雲端 PDF 資料夾</a>
        </div>
      </div>`;

      bg.addEventListener("click", e => { if (e.target === bg) closePdfModal(); });
      document.body.appendChild(bg);
      bg.querySelector("#ux-pdf-close").addEventListener("click", closePdfModal);
      bg.querySelector("#ux-pdf-go").addEventListener("click", () => {
        const includePpt = bg.querySelector("#ux-pdf-ppt").checked;
        const includeDrills = bg.querySelector("#ux-pdf-drills").checked;
        const includeMatch = bg.querySelector("#ux-pdf-match").checked;
        const includeQuiz = bg.querySelector("#ux-pdf-quiz").checked;
        const err = bg.querySelector("#ux-pdf-err");
        if (!includePpt && !includeMatch && !includeQuiz) {
          err.hidden = false;
          return;
        }
        err.hidden = true;
        const quizMode = bg.querySelector('input[name="ux-qmode"]:checked')?.value || "explained";
        const prevTheme = document.documentElement.getAttribute("data-theme");
        closePdfModal();
        buildPrintDocument({ includePpt, includeDrills, includeMatch, includeQuiz, quizMode });
        document.body.classList.add("ux-printing");
        document.documentElement.setAttribute("data-theme", "light");

        const cleanup = () => {
          document.body.classList.remove("ux-printing");
          if (prevTheme) document.documentElement.setAttribute("data-theme", prevTheme);
          else document.documentElement.removeAttribute("data-theme");
          window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);
        setTimeout(() => {
          window.print();
          // Fallback cleanup for browsers that don't fire afterprint reliably
          setTimeout(cleanup, 1200);
        }, 80);
      });

      pdfModal = bg;
    }
    pdfModal.hidden = false;
    setTimeout(() => pdfModal.querySelector("#ux-pdf-go")?.focus(), 20);
  }

  function closePdfModal() {
    if (!pdfModal || pdfModal.hidden) return;
    pdfModal.hidden = true;
    if (lastOpener && typeof lastOpener.focus === "function") lastOpener.focus();
  }

  function mountButtons() {
    // 1. On index.html Hub: add Drive PDF Folder shortcut beside 「分生」 heading
    if (!document.getElementById("ppt-deck")) {
      document.querySelectorAll("h2.grp").forEach(h => {
        if (h.textContent.trim() === "分生" && !h.querySelector(".ux-drive-pill")) {
          const a = document.createElement("a");
          a.className = "ux-drive-pill";
          a.href = DRIVE_FOLDER_URL;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = "☁️ 分生七章 PDF 雲端資料夾 ↗";
          h.appendChild(a);
        }
      });
      return;
    }

    // 2. On all 7 Molbio PPT chapters: add prominent 「📄 匯出 PDF」 button in nav.views AND .ppt-tools!
    const viewsNav = document.querySelector("nav.views");
    if (viewsNav && !viewsNav.querySelector("#btn-export-pdf-top")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "btn-export-pdf-top";
      btn.className = "ux-pdf-viewbtn";
      btn.textContent = "📄 匯出 PDF";
      btn.title = "匯出本章 PPT 精華、連連看與題庫為 PDF（含雲端資料夾）";
      btn.addEventListener("click", () => openPdfModal(btn));
      viewsNav.appendChild(btn);
    }

    const pptTools = document.querySelector("#ppt-deck .ppt-tools");
    if (pptTools && !pptTools.querySelector("#btn-export-pdf-bar")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "btn-export-pdf-bar";
      btn.className = "ppt-tbtn";
      btn.textContent = "📄 匯出 PDF";
      btn.title = "匯出本章 PPT 精華與題庫為 PDF";
      btn.addEventListener("click", () => openPdfModal(btn));
      pptTools.insertBefore(btn, pptTools.firstChild);
    }

    // Close modal on Esc
    window.addEventListener("keydown", e => {
      if (e.key === "Escape" && pdfModal && !pdfModal.hidden) {
        e.preventDefault();
        e.stopImmediatePropagation();
        closePdfModal();
      }
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountButtons);
  } else {
    mountButtons();
  }
})();
