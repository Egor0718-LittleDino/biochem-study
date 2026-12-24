/* 魚堡 × 生化・分生・國考總複習 自動同步橋接（含音量大小調節與刷題音效回饋） */
(function(){
  const EP = "https://pcarafriddjfkzkxrvhw.supabase.co/functions/v1/biochem-sync";
  const KEY = "sb_publishable_pAtFJy33FOU21E3jnNAKOA_Oj1QmaUo";
  const APP = "https://goldeeeefish.vercel.app";
  const K_CFG = "bio.fish.v1";
  const K_DAY = "bio.daily.v1";
  const K_WRG = "bio.wrong.v1";
  const K_VOL = "bio.vol.v1";
  const K_MUTE = "bio.mute.v1";

  const CHAPTERS = [
    { key: "biochem-ch10-quiz-v1", name: "Ch10", n: 38 },
    { key: "biochem-ch11-quiz-v1", name: "Ch11", n: 41 },
    { key: "biochem-ch12-quiz-v1", name: "Ch12", n: 50 },
    { key: "biochem-ch1718-quiz-v1", name: "Ch17–18", n: 62 },
    { key: "biochem-ch21-all-quiz-v1", name: "Ch21", n: 60 },
    { key: "biochem-ch22-quiz-v1", name: "Ch22", n: 64 },
    { key: "biochem-ch23-quiz-v1", name: "Ch23", n: 55 },
    { key: "molbio-ch08-quiz-v1", name: "Ch8", n: 63 },
    { key: "molbio-ch09-quiz-v1", name: "Ch9", n: 69 },
    { key: "molbio-ch24-quiz-v1", name: "Ch24", n: 59 },
    { key: "molbio-ch25-quiz-v1", name: "Ch25", n: 94 },
    { key: "molbio-ch26-quiz-v1", name: "Ch26", n: 95 },
    { key: "molbio-ch27-quiz-v1", name: "Ch27", n: 96 },
    { key: "molbio-ch28-quiz-v1", name: "Ch28", n: 96 },
    { key: "natexam-quiz-v1", name: "國考題", n: 1018 }
  ];

  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  /* 音量大小調節與刷題音效回饋 */
  const clampVol = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, Math.round(n * 100) / 100)) : 0.75; };
  let bioVol = clampVol(load(K_VOL, 0.75));
  let bioMuted = Boolean(load(K_MUTE, false));
  let prevBioVol = bioVol > 0.05 ? bioVol : 0.75;
  let audioCtx = null;
  const effVol = () => (bioMuted ? 0 : bioVol);
  const VOL_SVG_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
  const VOL_SVG_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
  function syncMediaVol() {
    const v = effVol();
    document.querySelectorAll("audio,video").forEach(el => { try { el.volume = v; el.muted = v <= 0.001; } catch (e) {} });
  }
  function syncVolUI() {
    const pct = Math.round(effVol() * 100);
    const muted = bioMuted || bioVol <= 0.001;
    document.querySelectorAll(".vol-ctl").forEach(box => {
      box.classList.toggle("muted", muted);
      const mb = box.querySelector(".vol-mute");
      if (mb) {
        mb.innerHTML = muted ? VOL_SVG_OFF : VOL_SVG_ON;
        mb.setAttribute("aria-pressed", String(!muted));
        mb.title = muted ? "點擊取消靜音" : "點擊靜音";
      }
      const rg = box.querySelector(".vol-range");
      if (rg && Number(rg.value) !== pct) rg.value = String(pct);
      const lb = box.querySelector(".vol-pct");
      if (lb) lb.textContent = pct + "%";
    });
  }
  function playTone(kind) {
    const v = effVol();
    if (v <= 0.005) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const note = (freq, start, dur, type, amp) => {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, now + start);
        const peak = Math.max(0.0005, amp * v);
        g.gain.setValueAtTime(0.0001, now + start);
        g.gain.linearRampToValueAtTime(peak, now + start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now + start); osc.stop(now + start + dur + 0.02);
      };
      if (kind === "ok") { note(587.33, 0, 0.11, "sine", 0.16); note(880, 0.07, 0.16, "sine", 0.15); }
      else if (kind === "group") { note(523.25, 0, 0.11, "sine", 0.15); note(659.25, 0.07, 0.12, "sine", 0.15); note(783.99, 0.14, 0.2, "sine", 0.16); }
      else if (kind === "bad") { note(240, 0, 0.14, "triangle", 0.14); note(196, 0.08, 0.16, "triangle", 0.12); }
      else { note(660, 0, 0.08, "sine", 0.12); }
    } catch (e) {}
  }

  function loadDaily() {
    const all = load(K_DAY, {}), t = today();
    if (!all[t]) all[t] = { quizCount: 0, quizCorrect: 0, matchGroups: 0, chapters: [] };
    return { all, t, cur: all[t] };
  }
  function saveDaily(all) {
    const ks = Object.keys(all).sort().slice(-45), o = {};
    ks.forEach(k => { o[k] = all[k]; });
    save(K_DAY, o);
  }
  function pageChapter() {
    const p = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (p.includes("natexam")) return "國考題";
    const m = p.match(/^ch([0-9-]+)\.html$/);
    if (m) return "Ch" + m[1].replace(/^0/, "");
    return "總覽";
  }

  function injectStyle() {
    if (document.getElementById("bio-fish-css")) return;
    const st = document.createElement("style");
    st.id = "bio-fish-css";
    st.textContent = `
.fish-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:10px 14px;margin:10px 0 14px;border-radius:12px;background:var(--surface,#fff);border:2px solid var(--line,#d5dde1);font-size:13.5px;color:var(--ink,#18242b)}
.fish-bar.on{border-color:var(--accent,#1f6f8b);background:linear-gradient(135deg,var(--surface,#fff),var(--accent-soft,#e3f0f4))}
.fish-bar.fed{border-color:var(--good,#1d7a4f);background:linear-gradient(135deg,var(--surface,#fff),var(--good-soft,#e2f3ea))}
.fish-brand{display:inline-flex;align-items:center;gap:6px;font-weight:700}
.fish-tag{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--bg,#f4f6f7);border:1px solid var(--line,#d5dde1);color:var(--muted,#5b6b74)}
.fish-bar.fed .fish-tag{background:var(--good-soft,#e2f3ea);border-color:var(--good,#1d7a4f);color:var(--good,#1d7a4f)}
.fish-pills{display:flex;flex-wrap:wrap;gap:5px;flex:1;min-width:140px}
.fish-pill{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;background:var(--bg,#f4f6f7);border:1px solid var(--line,#d5dde1);color:var(--muted,#5b6b74);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.fish-pill.done{background:var(--good-soft,#e2f3ea);border-color:var(--good,#1d7a4f);color:var(--good,#1d7a4f)}
.fish-acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-left:auto}
.vol-ctl{display:inline-flex;align-items:center;gap:3px;min-height:36px;padding:0 8px 0 5px;border-radius:999px;background:var(--surface,#fff);border:1.5px solid var(--line,#d5dde1)}
.vol-ctl.muted{opacity:.76}
.vol-mute,.vol-step{display:inline-grid;place-items:center;width:27px;height:27px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--ink,#18242b);font:700 15px/1 inherit;cursor:pointer;touch-action:manipulation}
.vol-mute:hover,.vol-step:hover{background:var(--bg,#f4f6f7);color:var(--accent,#1f6f8b)}
.vol-mute svg{width:16px;height:16px}
.vol-ctl.muted .vol-mute{color:#b3402f}
.vol-range{width:68px;height:22px;margin:0;accent-color:var(--accent,#1f6f8b);cursor:pointer}
.vol-pct{min-width:3.2ch;text-align:right;font-size:11.5px;font-weight:700;color:var(--muted,#5b6b74);font-variant-numeric:tabular-nums;user-select:none}
@media(max-width:480px){.vol-range{width:56px}}
.fish-btn{font:inherit;font-size:12.5px;font-weight:700;min-height:36px;padding:0 12px;border-radius:999px;border:1.5px solid var(--line,#d5dde1);background:var(--surface,#fff);color:var(--ink,#18242b);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:4px}
.fish-btn.p{background:var(--accent,#1f6f8b);border-color:var(--accent,#1f6f8b);color:#fff}
.fish-btn:disabled{opacity:.5;cursor:default}
.fish-modal{position:fixed;inset:0;z-index:99;background:rgba(15,23,28,.58);display:grid;place-items:center;padding:16px}
.fish-sheet{width:min(460px,100%);max-height:90vh;overflow-y:auto;background:var(--surface,#fff);color:var(--ink,#18242b);border-radius:16px;padding:18px;border:2px solid var(--line,#d5dde1);box-shadow:0 20px 48px rgba(0,0,0,.3)}
.fish-sheet h3{margin:0 0 6px;font-size:18px;font-weight:700}
.fish-sheet p{margin:0 0 10px;font-size:13.5px;color:var(--muted,#5b6b74);line-height:1.55}
.fish-sheet input[type=text]{width:100%;min-height:44px;padding:0 12px;border:2px solid var(--line,#d5dde1);border-radius:10px;background:var(--bg,#f4f6f7);color:var(--ink,#18242b);font:14px inherit;margin-bottom:10px}
.fish-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:110;background:var(--ink,#18242b);color:var(--surface,#fff);padding:10px 16px;border-radius:999px;font-size:14px;font-weight:700;box-shadow:0 10px 26px rgba(0,0,0,.3);max-width:calc(100vw - 28px);text-align:center}
.bio-done-bar{margin-top:18px;padding:12px 14px;border-radius:12px;background:var(--accent-soft,#e3f0f4);border:1.5px solid var(--accent,#1f6f8b);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.bio-done-bar span{font-size:13.5px;font-weight:600;color:var(--ink,#18242b)}
`;
    document.head.appendChild(st);
  }

  function toast(msg) {
    let el = document.querySelector(".fish-toast");
    if (!el) { el = document.createElement("div"); el.className = "fish-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false;
    clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 4200);
  }

  const bioFish = window.bioFish = {
    cfg: load(K_CFG, { token: "" }),
    state: null,
    bar: null,
    busy: false,
    timer: null,
    getVolume() { return effVol(); },
    setVolume(v, preview) {
      bioVol = clampVol(v);
      if (bioVol > 0.02) { prevBioVol = bioVol; if (bioMuted) { bioMuted = false; save(K_MUTE, false); } }
      save(K_VOL, bioVol);
      syncMediaVol();
      syncVolUI();
      if (preview && effVol() > 0.02) playTone("step");
      return effVol();
    },
    toggleMute() {
      if (!bioMuted && bioVol > 0.001) {
        prevBioVol = bioVol;
        bioMuted = true;
        save(K_MUTE, true);
      } else {
        bioMuted = false;
        if (bioVol <= 0.001) { bioVol = prevBioVol || 0.75; save(K_VOL, bioVol); }
        save(K_MUTE, false);
        playTone("step");
      }
      syncMediaVol();
      syncVolUI();
      return !bioMuted;
    },
    playTone,
    volControlHTML() {
      const pct = Math.round(effVol() * 100);
      const muted = bioMuted || bioVol <= 0.001;
      return `<span class="vol-ctl${muted ? " muted" : ""}" role="group" aria-label="音量大小調節"><button type="button" class="vol-mute" data-vol-mute aria-label="音效靜音開關" aria-pressed="${!muted}" title="${muted ? "點擊取消靜音" : "點擊靜音"}">${muted ? VOL_SVG_OFF : VOL_SVG_ON}</button><button type="button" class="vol-step" data-vstep="-10" aria-label="降低音量">−</button><input type="range" class="vol-range" min="0" max="100" step="1" value="${pct}" aria-label="音量大小"><button type="button" class="vol-step" data-vstep="10" aria-label="提高音量">＋</button><span class="vol-pct" aria-live="polite">${pct}%</span></span>`;
    },
    captureUrlToken() {
      try {
        const sp = new URLSearchParams(location.search);
        const hp = new URLSearchParams((location.hash || "").replace(/^#/, ""));
        const tok = (sp.get("fish_sync") || hp.get("fish_sync") || "").trim();
        if (tok && tok.length >= 10) {
          this.cfg.token = tok; save(K_CFG, this.cfg);
          if (history.replaceState) {
            sp.delete("fish_sync"); hp.delete("fish_sync");
            const qs = sp.toString() ? "?" + sp.toString() : "";
            const hs = hp.toString() ? "#" + hp.toString() : "";
            history.replaceState(null, "", location.pathname + qs + hs);
          }
          toast("🐟 已自動連結魚堡！刷題或連連看達標會自動餵魚");
        }
      } catch (e) {}
    },
    async call(payload) {
      const r = await fetch(EP, { method: "POST", headers: { "Content-Type": "application/json", "apikey": KEY }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw new Error(j.error || ("連線失敗 " + r.status));
      return j;
    },
    targets() { return (this.state && this.state.targets) || { dailyQuiz: 15, dailyMatch: 2 }; },
    reached(d) { const tg = this.targets(); return (d.quizCount || 0) >= tg.dailyQuiz || (d.matchGroups || 0) >= tg.dailyMatch; },
    summary() {
      const ym = today().slice(0, 7), all = load(K_DAY, {});
      let mQuiz = 0, mOk = 0, mMatch = 0, mDays = 0;
      Object.entries(all).forEach(([k, v]) => {
        if (!k.startsWith(ym) || !v) return;
        const tot = (v.quizCount || 0) + (v.matchGroups || 0);
        if (tot > 0) mDays++;
        mQuiz += v.quizCount || 0; mOk += v.quizCorrect || 0; mMatch += v.matchGroups || 0;
      });
      const monthAcc = mQuiz ? Math.round((mOk / mQuiz) * 100) : 0;
      let totalDone = 0, totalBank = 0;
      const chStats = CHAPTERS.map(c => {
        const obj = load(c.key, {});
        const done = Object.keys(obj || {}).length;
        totalDone += done; totalBank += c.n;
        return { name: c.name, done, total: c.n, pct: Math.min(100, Math.round(done / c.n * 100)) };
      });
      const wrongObj = load(K_WRG, {});
      const wrongList = Object.values(wrongObj).sort((a, b) => (b.c || 0) - (a.c || 0));
      const wrongSample = wrongList.slice(0, 6).map(w => `${w.ch}:${(w.q || "").slice(0, 14)}`);
      const vocabPct = monthAcc;
      const sentPct = totalBank ? Math.min(100, Math.round((totalDone / totalBank) * 100)) : 0;
      return { ym, mQuiz, mOk, mMatch, mDays, monthAcc, vocabPct, sentPct, totalDone, totalBank, chStats, wrongList, wrongCount: wrongList.length, wrongSample, dueReview: wrongList.length };
    },
    renderReportCanvas(cv) {
      if (!cv) return;
      const sum = this.summary();
      cv.width = 640; cv.height = 420;
      const ctx = cv.getContext("2d");
      const rr = (x, y, rw, rh, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + rw, y, x + rw, y + rh, r); ctx.arcTo(x + rw, y + rh, x, y + rh, r); ctx.arcTo(x, y + rh, x, y, r); ctx.arcTo(x, y, x + rw, y, r); ctx.closePath(); };
      ctx.fillStyle = "#f4f6f7"; ctx.fillRect(0, 0, 640, 420);
      ctx.fillStyle = "#1f6f8b"; ctx.fillRect(0, 0, 640, 64);
      ctx.fillStyle = "#ffffff"; ctx.font = '700 19px "Noto Sans TC",sans-serif';
      ctx.fillText(`生化・分生・國考月度報告 ・ ${sum.ym.replace("-", " 年 ")} 月`, 20, 32);
      ctx.font = '500 11.5px "Noto Sans TC",sans-serif'; ctx.fillStyle = "rgba(255,255,255,.88)";
      ctx.fillText(`魚堡同步結算圖卡 ・ 更新：${today()} ・ 本月學習 ${sum.mDays} 天`, 20, 51);
      const kpis = [
        { l: "本月答對率", v: sum.monthAcc + "%", s: `${sum.mOk}/${sum.mQuiz} 題`, c: "#1d7a4f" },
        { l: "總題庫進度", v: sum.sentPct + "%", s: `${sum.totalDone}/${sum.totalBank} 題`, c: "#1f6f8b" },
        { l: "本月連連看", v: sum.mMatch + " 組", s: `累計學習 ${sum.mDays} 天`, c: "#18242b" },
        { l: "待複習錯題", v: String(sum.wrongCount), s: "答對自動消除", c: "#b3402f" }
      ];
      kpis.forEach((k, i) => {
        const x = 18 + i * 154, y = 76;
        rr(x, y, 146, 68, 10); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#d5dde1"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "#5b6b74"; ctx.font = '600 11px "Noto Sans TC",sans-serif'; ctx.fillText(k.l, x + 10, y + 20);
        ctx.fillStyle = k.c; ctx.font = '700 21px sans-serif'; ctx.fillText(k.v, x + 10, y + 45);
        ctx.fillStyle = "#5b6b74"; ctx.font = '500 10.5px "Noto Sans TC",sans-serif'; ctx.fillText(k.s, x + 10, y + 60);
      });
      rr(18, 156, 304, 232, 12); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#d5dde1"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#18242b"; ctx.font = '700 13px "Noto Sans TC",sans-serif'; ctx.fillText("🧬 各章刷題進度", 30, 179);
      sum.chStats.forEach((c, i) => {
        const uy = 192 + i * 17.5;
        ctx.fillStyle = "#18242b"; ctx.font = '600 10.5px "Noto Sans TC",sans-serif'; ctx.fillText(c.name, 30, uy + 9);
        rr(92, uy + 1, 180, 9, 4); ctx.fillStyle = "#e6ecef"; ctx.fill();
        if (c.pct > 0) { rr(92, uy + 1, Math.max(8, 180 * (c.pct / 100)), 9, 4); ctx.fillStyle = c.pct >= 70 ? "#1d7a4f" : "#1f6f8b"; ctx.fill(); }
        ctx.fillStyle = "#18242b"; ctx.font = '600 10px sans-serif'; ctx.textAlign = "right"; ctx.fillText(c.pct + "%", 308, uy + 9); ctx.textAlign = "left";
      });
      rr(334, 156, 288, 232, 12); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#d5dde1"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#b3402f"; ctx.font = '700 13px "Noto Sans TC",sans-serif'; ctx.fillText("📝 本月重點錯題（優先重做）", 346, 179);
      if (!sum.wrongList.length) {
        ctx.fillStyle = "#1d7a4f"; ctx.font = '600 12px "Noto Sans TC",sans-serif'; ctx.fillText("太棒了！目前沒有錯題紀錄 ✨", 346, 224);
      } else {
        sum.wrongList.slice(0, 7).forEach((w, i) => {
          const wy = 204 + i * 24;
          ctx.fillStyle = "#18242b"; ctx.font = '600 11px "Noto Sans TC",sans-serif';
          ctx.fillText(`[${w.ch}] ${(w.q || "").slice(0, 18)}`, 346, wy);
          ctx.fillStyle = "#b3402f"; ctx.textAlign = "right"; ctx.fillText(`錯 ${w.c || 1}`, 610, wy); ctx.textAlign = "left";
        });
      }
      ctx.fillStyle = "#5b6b74"; ctx.font = '500 10.5px "Noto Sans TC",sans-serif';
      ctx.fillText("🐟 魚堡生化分生長期結算圖卡 ・ 每月底自動成書", 20, 406);
    },
    reportDataUrl() {
      try { const cv = document.createElement("canvas"); this.renderReportCanvas(cv); return cv.toDataURL("image/jpeg", 0.76); } catch (e) { return ""; }
    },
    async refresh() {
      if (!this.cfg.token) { this.state = null; this.renderBar(); return; }
      try {
        const res = await this.call({ action: "status", token: this.cfg.token });
        this.state = res;
        if (res.todayLog) {
          const { all, cur } = loadDaily();
          cur.quizCount = Math.max(cur.quizCount || 0, res.todayLog.quizCount || 0);
          cur.quizCorrect = Math.max(cur.quizCorrect || 0, res.todayLog.quizCorrect || 0);
          cur.matchGroups = Math.max(cur.matchGroups || 0, res.todayLog.matchGroups || 0);
          cur.chapters = [...new Set([...(cur.chapters || []), ...(res.todayLog.chapters || [])])];
          saveDaily(all);
        }
      } catch (e) { this.state = { error: e.message }; }
      this.renderBar();
    },
    async sync(forceFeed = false, summaryText = "", includeReport = false) {
      if (!this.cfg.token || this.busy) return;
      this.busy = true; this.renderBar();
      const d = loadDaily().cur, sum = this.summary();
      const sendImg = !!(forceFeed || includeReport || this.reached(d));
      const reportImg = sendImg ? this.reportDataUrl() : "";
      try {
        const res = await this.call({
          action: "sync",
          token: this.cfg.token,
          quizCount: d.quizCount || 0,
          quizCorrect: d.quizCorrect || 0,
          matchGroups: d.matchGroups || 0,
          chapters: d.chapters || [],
          wrongCount: sum.wrongCount,
          wrongSample: sum.wrongSample,
          mastery: { vocabPct: sum.vocabPct, sentPct: sum.sentPct, dueReview: sum.dueReview, monthAcc: sum.monthAcc },
          reportImg,
          summary: summaryText,
          forceFeed: !!forceFeed
        });
        this.state = res;
        if (res.fedNow) toast(res.message || "🎉 已自動同步餵食與月報圖到魚堡！");
        else if (forceFeed || includeReport) toast(res.message || "已同步生化進度與月報圖到魚堡 ✓");
      } catch (e) { if (forceFeed || includeReport) toast("同步失敗：" + e.message); }
      finally { this.busy = false; this.renderBar(); }
    },
    track(kind, data = {}) {
      const { all, cur } = loadDaily();
      const was = this.reached(cur);
      const ch = data.chapter || pageChapter();
      cur.chapters = Array.isArray(cur.chapters) ? cur.chapters : [];
      if (ch && ch !== "總覽" && !cur.chapters.includes(ch)) cur.chapters.push(ch);
      let instant = false;
      if (kind === "quiz") {
        cur.quizCount = (cur.quizCount || 0) + 1;
        playTone(data.ok ? "ok" : "bad");
        if (data.ok) {
          cur.quizCorrect = (cur.quizCorrect || 0) + 1;
          if (data.qid) { const wb = load(K_WRG, {}); if (wb[data.qid]) { delete wb[data.qid]; save(K_WRG, wb); } }
        } else if (data.qid) {
          const wb = load(K_WRG, {});
          wb[data.qid] = { ch, q: String(data.stem || data.qid).slice(0, 48), c: (wb[data.qid]?.c || 0) + 1 };
          save(K_WRG, wb);
        }
      } else if (kind === "matchGroup") {
        cur.matchGroups = (cur.matchGroups || 0) + 1;
        playTone("group");
        instant = true;
      }
      saveDaily(all);
      this.renderBar();
      if (!this.cfg.token) return;
      const nowR = this.reached(cur);
      if (instant || (!was && nowR)) { clearTimeout(this.timer); this.sync(false, "", nowR || instant); }
      else { clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(false, "", false), 5000); }
    },
    finishStudy(msg) {
      playTone("group");
      if (!this.cfg.token) { toast("請先點「連結魚堡」貼上同步碼，即可讀完同步餵魚！"); this.openModal(); return; }
      this.sync(true, msg || `完成 ${pageChapter()} 複習`, true);
    },
    renderBar() {
      if (!this.bar) return;
      const d = loadDaily().cur, tg = this.targets(), st = this.state;
      const acc = d.quizCount ? Math.round((d.quizCorrect || 0) / d.quizCount * 100) : null;
      const pills = `<span class="fish-pills">
        <span class="fish-pill ${(d.quizCount || 0) >= tg.dailyQuiz ? "done" : ""}">刷題 ${d.quizCount || 0}/${tg.dailyQuiz}</span>
        <span class="fish-pill ${(d.matchGroups || 0) >= tg.dailyMatch ? "done" : ""}">連連看 ${d.matchGroups || 0}/${tg.dailyMatch} 組</span>
        ${acc != null ? `<span class="fish-pill done">正確率 ${acc}%</span>` : ""}
      </span>`;
      if (!this.cfg.token) {
        this.bar.className = "fish-bar";
        this.bar.innerHTML = `<span class="fish-brand">🐟 魚堡同步</span>${pills}
          <span class="fish-acts">${this.volControlHTML()}<button type="button" class="fish-btn p" data-fa="modal">連結魚堡</button><a class="fish-btn" href="${APP}" target="_blank" rel="noopener">開啟魚堡</a></span>`;
        return;
      }
      const fed = st && st.fedToday;
      const gName = st && st.goal ? (st.goal.fishName || st.goal.title) : "生化堡";
      const sTxt = this.busy ? "同步中…" : (st && st.error) ? "⚠️ 連線異常" : fed ? "✓ 今日已自動餵魚" : (this.reached(d) ? "🎯 已達標" : "連線中");
      this.bar.className = "fish-bar " + (fed ? "fed" : "on");
      this.bar.innerHTML = `<span class="fish-brand">🐟 ${esc(gName)} <span class="fish-tag">${sTxt}</span></span>${pills}
        <span class="fish-acts">${this.volControlHTML()}<button type="button" class="fish-btn p" data-fa="sync" ${this.busy ? "disabled" : ""}>立即同步</button><button type="button" class="fish-btn" data-fa="modal">設定</button><a class="fish-btn" href="${APP}" target="_blank" rel="noopener">回魚堡</a></span>`;
    },
    openModal() {
      let ov = document.querySelector(".fish-modal"); if (ov) ov.remove();
      const st = this.state, sum = this.summary();
      ov = document.createElement("div"); ov.className = "fish-modal";
      ov.innerHTML = `<div class="fish-sheet" role="dialog" aria-modal="true" aria-label="魚堡同步設定">
        <h3>🐟 連結魚堡（生化・分生・國考同步）</h3>
        <p>貼上在 <b>魚堡 App → 生化分生學習站連動</b> 複製的同步碼，之後在各章刷單選題、國考題、玩連連看或讀完考點速記，就會自動同步答對率與月報圖並餵魚！</p>
        <p style="background:var(--bg,#f4f6f7);padding:8px 10px;border-radius:10px;font-size:13px">本月答對率 <b>${sum.monthAcc}%</b>・總進度 <b>${sum.totalDone}/${sum.totalBank}</b> 題・連連看 <b>${sum.mMatch}</b> 組・錯題 <b>${sum.wrongCount}</b> 題</p>
        ${st && st.goal ? `<p style="color:var(--good,#1d7a4f);font-weight:700">目前綁定：${esc(st.goal.title)}（已餵 ${st.goal.passCount}/${st.goal.total} 次・🐚 ${st.shells || 0}）</p>` : ""}
        ${st && st.error ? `<p style="color:var(--bad,#b3402f);font-weight:700">${esc(st.error)}</p>` : ""}
        <input type="text" id="fish-tok-in" value="${esc(this.cfg.token || "")}" placeholder="貼上生化同步碼（bio_...）" autocomplete="off">
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button type="button" class="fish-btn p" id="fish-tok-save">儲存並連線</button>
          ${this.cfg.token ? `<button type="button" class="fish-btn" id="fish-rep-sync">📊 傳送月報圖</button>` : ""}
          <button type="button" class="fish-btn" id="fish-rep-dl">📥 下載月報圖</button>
          ${this.cfg.token ? `<button type="button" class="fish-btn" id="fish-tok-clear">解除連結</button>` : ""}
          <a class="fish-btn" href="${APP}" target="_blank" rel="noopener">打開魚堡</a>
          <button type="button" class="fish-btn" id="fish-tok-close">關閉</button>
        </div>
      </div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) ov.remove(); });
      ov.querySelector("#fish-tok-close").onclick = () => ov.remove();
      const rs = ov.querySelector("#fish-rep-sync");
      if (rs) rs.onclick = () => { this.sync(true, "", true); ov.remove(); };
      ov.querySelector("#fish-rep-dl").onclick = () => { const cv = document.createElement("canvas"); this.renderReportCanvas(cv); const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = `biochem-report-${sum.ym}.png`; a.click(); };
      ov.querySelector("#fish-tok-save").onclick = async () => {
        const tok = ov.querySelector("#fish-tok-in").value.trim();
        if (!tok || tok.length < 10) { toast("請貼上完整的魚堡同步碼"); return; }
        this.cfg.token = tok; save(K_CFG, this.cfg);
        await this.refresh();
        if (this.state && !this.state.error) { toast("🐟 成功連結魚堡！"); ov.remove(); }
        else toast("連線失敗：" + ((this.state && this.state.error) || "請檢查同步碼"));
      };
      const clr = ov.querySelector("#fish-tok-clear");
      if (clr) clr.onclick = () => { this.cfg.token = ""; this.state = null; save(K_CFG, this.cfg); this.renderBar(); toast("已解除魚堡連結"); ov.remove(); };
    },
    hookQuizAndMatch() {
      // 1. Track quiz answers cleanly on chapter pages & natexam.html
      const list = document.getElementById("list");
      if (list) {
        list.addEventListener("click", e => {
          const opt = e.target.closest(".opt");
          const card = opt && opt.closest(".q");
          if (!opt || !card || card.classList.contains("done")) return;
          const qnum = (card.querySelector(".num") && card.querySelector(".num").textContent.trim()) || "";
          const stem = (card.querySelector(".stem") && card.querySelector(".stem").textContent.trim()) || "";
          const ch = pageChapter();
          const qid = ch + ":" + (qnum || stem.slice(0, 24));
          // Check rendered verdict immediately after page's own click handler re-renders
          setTimeout(() => {
            const cards = document.querySelectorAll("#list .q");
            let target = null;
            cards.forEach(c => {
              const n = c.querySelector(".num");
              if (n && n.textContent.trim() === qnum) target = c;
            });
            const v = target && target.querySelector(".verdict");
            if (v) {
              const ok = v.classList.contains("ok");
              bioFish.track("quiz", { ok, qid, stem, chapter: ch });
            }
          }, 20);
        }, true);
      }
      // 2. Track matching group completion via MutationObserver on #board
      const board = document.getElementById("board");
      if (board && window.MutationObserver) {
        let lastFired = "";
        new MutationObserver(() => {
          const dm = board.querySelector(".done-msg");
          const step = (document.getElementById("m-step") && document.getElementById("m-step").textContent) || "";
          const sig = pageChapter() + ":" + step;
          if (dm && sig !== lastFired) {
            lastFired = sig;
            bioFish.track("matchGroup", { chapter: pageChapter() });
          } else if (!dm) {
            lastFired = "";
          }
        }).observe(board, { childList: true });
      }
      // 3. Add "本章速記讀完了！同步餵魚" button at the end of #view-notes
      const notes = document.getElementById("view-notes");
      if (notes && !notes.querySelector(".bio-done-bar")) {
        const div = document.createElement("div");
        div.className = "bio-done-bar";
        div.innerHTML = `<span>🧬 看完 ${esc(pageChapter())} 考點速記了嗎？</span><button type="button" class="fish-btn p" id="bio-notes-done">🐟 讀完了！同步餵魚</button>`;
        notes.appendChild(div);
        div.querySelector("#bio-notes-done").onclick = () => bioFish.finishStudy(`完成 ${pageChapter()} 考點速記複習`);
      }
    },
    init() {
      injectStyle();
      this.captureUrlToken();
      const wrap = document.querySelector(".wrap") || document.body;
      const bar = document.createElement("div");
      bar.className = "fish-bar";
      bar.setAttribute("aria-live", "polite");
      const hd = wrap.querySelector("header.top") || wrap.querySelector("h1");
      if (hd) hd.insertAdjacentElement("afterend", bar);
      else wrap.prepend(bar);
      this.bar = bar;
      bar.addEventListener("click", e => {
        if (e.target.closest("[data-vol-mute]")) { this.toggleMute(); return; }
        const sb = e.target.closest("[data-vstep]");
        if (sb) {
          const base = bioMuted ? 0 : Math.round(bioVol * 100);
          this.setVolume((base + Number(sb.dataset.vstep || 0)) / 100, true);
          return;
        }
        const b = e.target.closest("button[data-fa]");
        if (!b) return;
        if (b.dataset.fa === "modal") this.openModal();
        else if (b.dataset.fa === "sync") this.sync(true, "", true);
      });
      bar.addEventListener("input", e => {
        const rg = e.target.closest(".vol-range");
        if (rg) this.setVolume(Number(rg.value) / 100, false);
      });
      syncMediaVol();
      this.renderBar();
      this.hookQuizAndMatch();
      if (this.cfg.token) this.refresh();
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => bioFish.init());
  else bioFish.init();
})();
