/* 印尼語學習站 — shared helpers: nav, storage, Neural Web Audio speech, SRS, matching board, Fish Burger cloud sync. */
(function () {
  const J = (window.J = {});
  J.$ = (s, r) => (r || document).querySelector(s);
  J.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  J.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  J.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  J.sample = (a, n) => J.shuffle(a).slice(0, n);
  J.load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  J.save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  J.data = name => fetch("data/" + name + ".json").then(r => { if (!r.ok) throw new Error(name); return r.json(); });
  J.short = m => { const p = String(m).split(/[；;，,、／]/).map(s => s.trim()).filter(Boolean); let s = p.slice(0, 2).join("、"); if (s.length > 22) s = p[0]; return s.length > 26 ? s.slice(0, 25) + "…" : s; };
  J.zkey = z => String(z || "").replace(/（[^）]*）/g, "").replace(/[、；／].*$/, "").trim();
  J.key = w => String(typeof w === "string" ? w : w.e).trim().toLowerCase();
  J.today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  J.EXAM_FINAL = "2026-12-31";
  J.FINAL_LABEL = "12/31期末考";
  J.TARGET_DATE = "2027-03-28";
  J.daysTo = iso => Math.ceil((new Date(iso + "T00:00:00") - new Date(J.today() + "T00:00:00")) / 864e5);
  /* 12/31 期末考是否仍在有效期間（2026-12-31 當天含之前為 true；2027-01-01 起自動為 false，隱藏標籤並回歸各 CEFR 等級） */
  J.isFinalActive = dateStr => (dateStr || J.today()) <= J.EXAM_FINAL;
  J.isFinalWord = w => Array.isArray(w && w.exams) && w.exams.length > 0;

  /* 數字轉印尼語（0 ~ 1,000,000+） */
  const DIGITS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];
  J.idn = function idn(n) {
    if (n < 10) return DIGITS[n];
    if (n === 10) return "sepuluh";
    if (n === 11) return "sebelas";
    if (n < 20) return DIGITS[n - 10] + " belas";
    const join = (a, b) => (b ? a + " " + idn(b) : a);
    if (n < 100) return join(DIGITS[Math.floor(n / 10)] + " puluh", n % 10);
    if (n < 1000) { const h = Math.floor(n / 100); return join(h === 1 ? "seratus" : DIGITS[h] + " ratus", n % 100); }
    if (n < 1e6) { const t = Math.floor(n / 1000); return join(t === 1 ? "seribu" : idn(t) + " ribu", n % 1000); }
    const m = Math.floor(n / 1e6);
    return join(m === 1 ? "sejuta" : idn(m) + " juta", n % 1e6);
  };

  /* 錯字本（單字＋文法，含時間戳記供跨裝置雲端合併） */
  const WK = "indo.wrong.v1";
  const GWK = "indo.gwrong.v1";
  const PK = "indo.plan.done.v1";
  function readWrongRaw(key) { return J.load(key, {}); }
  function activeWrong(key) {
    const raw = readWrongRaw(key), out = {};
    for (const k in raw) if (raw[k] && (Number(raw[k].c) || 0) > 0) out[k] = raw[k];
    return out;
  }
  function mergeWrongStore(key, remote) {
    if (!remote || typeof remote !== "object") return false;
    const raw = readWrongRaw(key); let changed = false;
    for (const k in remote) {
      const r = remote[k]; if (!r || typeof r !== "object") continue;
      const cur = raw[k];
      const ru = Number(r.u) || 0, cu = Number(cur && cur.u) || 0;
      if (!cur || ru > cu || (ru === cu && (Number(r.c) || 0) > (Number(cur.c) || 0))) {
        if (JSON.stringify(cur || null) !== JSON.stringify(r)) { raw[k] = r; changed = true; }
      }
    }
    if (changed) J.save(key, raw);
    return changed;
  }
  J.wrong = () => activeWrong(WK);
  J.wrongRaw = () => readWrongRaw(WK);
  J.markWrong = w => {
    const b = readWrongRaw(WK), k = J.key(w), prev = Number(b[k] && b[k].c) || 0;
    b[k] = { e: w.e || String(w), r: w.pos || "", m: w.m || "", l: w.l || "", c: prev + 1, u: Date.now() };
    J.save(WK, b);
  };
  J.markRight = w => {
    const b = readWrongRaw(WK), k = J.key(w);
    if (!b[k] || (Number(b[k].c) || 0) <= 0) return;
    b[k] = { ...b[k], c: Math.max(0, (Number(b[k].c) || 0) - 1), u: Date.now() };
    J.save(WK, b);
  };

  J.gwrong = () => activeWrong(GWK);
  J.gwrongRaw = () => readWrongRaw(GWK);
  J.markGramWrong = g => {
    if (!g || !g.id) return;
    const b = readWrongRaw(GWK), k = g.id, prev = Number(b[k] && b[k].c) || 0;
    b[k] = { e: g.p || g.id, r: g.id, m: g.m || "", l: g.l || "", c: prev + 1, u: Date.now() };
    J.save(GWK, b);
  };
  J.markGramRight = g => {
    if (!g || !g.id) return;
    const b = readWrongRaw(GWK), k = g.id;
    if (!b[k] || (Number(b[k].c) || 0) <= 0) return;
    b[k] = { ...b[k], c: Math.max(0, (Number(b[k].c) || 0) - 1), u: Date.now() };
    J.save(GWK, b);
  };

  /* 16 週計畫打勾（支援雲端合併） */
  J.planDoneRaw = () => J.load(PK, {});
  J.planDone = () => {
    const raw = J.planDoneRaw(), out = {};
    for (const k in raw) {
      const x = raw[k];
      if (x && typeof x === "object" ? x.v : x) out[k] = 1;
    }
    return out;
  };
  J.setPlanWeek = (week, checked) => {
    const raw = J.planDoneRaw();
    raw[String(week)] = { v: checked ? 1 : 0, u: Date.now() };
    J.save(PK, raw);
  };
  function mergePlanStore(remote) {
    if (!remote || typeof remote !== "object") return false;
    const raw = J.planDoneRaw(); let changed = false;
    const norm = x => (x && typeof x === "object") ? { v: x.v ? 1 : 0, u: Number(x.u) || 0 } : { v: x ? 1 : 0, u: 0 };
    for (const k in remote) {
      const r = norm(remote[k]), c = norm(raw[k]);
      if (!raw[k] || r.u > c.u || (r.u === c.u && r.v > c.v)) {
        if (c.v !== r.v || c.u !== r.u) { raw[k] = r; changed = true; }
      }
    }
    if (changed) J.save(PK, raw);
    return changed;
  }

  /* 七次間隔複習（對標日語站 1/2/3/7/14/21/30 天）：單字 + 文法雙軌 SRS
   * 使用獨立命名空間 indo7，避免與舊版 github.io 單頁版的 indo.srs.v1 ({words, sents}) 格式衝突，並自動遷移舊進度！ */
  (function migrateLegacyIndoSrs() {
    try {
      if (localStorage.getItem("indo7.migrated.v1")) return;
      const raw = JSON.parse(localStorage.getItem("indo.srs.v1") || "null");
      if (raw && typeof raw === "object" && raw.words && typeof raw.words === "object") {
        const cur = JSON.parse(localStorage.getItem("indo7.srs.v1") || "{}");
        const steps = (window.SRS && SRS.STEPS) || [1, 2, 3, 7, 14, 21, 30];
        const t = J.today();
        let added = 0;
        for (const [k, r] of Object.entries(raw.words)) {
          if (!r || typeof r !== "object" || cur[k]) continue;
          const st = Math.max(0, Number(r.stage) || 0);
          const ok = Number(r.ok) || 0;
          if (st === 0 && ok === 0) continue;
          const baseDate = r.lastTs ? (() => { const d = new Date(r.lastTs); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })() : t;
          const info = { e: r.w || k, m: r.zh || "", pos: "", l: "" };
          if (st >= 5) {
            cur[k] = { n: steps.length, L: baseDate, g: t, x: 0, u: r.lastTs || Date.now(), i: info };
          } else {
            const n = Math.min(steps.length - 1, st);
            const nextD = window.SRS ? SRS.create("indo7").addDays(t, n === 0 ? 1 : Math.max(1, steps[n] - (steps[n - 1] || 0))) : t;
            cur[k] = { n, L: baseDate, d: (r.nextAt && r.nextAt <= Date.now()) ? t : nextD, x: Number(r.wrong) || 0, u: r.lastTs || Date.now(), i: info };
          }
          added++;
        }
        if (added > 0) localStorage.setItem("indo7.srs.v1", JSON.stringify(cur));
      }
      localStorage.setItem("indo7.migrated.v1", "1");
    } catch (e) {}
  })();

  J.srs = window.SRS ? SRS.create("indo7") : null;
  J.gsrs = window.SRS ? SRS.create("indo7.g") : null;
  J.srsRecord = (w, ok) => (J.srs ? J.srs.record(J.key(w), ok, { e: w.e, m: w.m, pos: w.pos || "", l: w.l || "" }) : null);
  J.gsrsRecord = (g, ok) => (J.gsrs && g && g.id ? J.gsrs.record(g.id, ok, { id: g.id, p: g.p || g.id, m: g.m || "", l: g.l || "" }) : null);
  J.vocabMasteryStats = (vocabList) => {
    const list = Array.isArray(vocabList) ? vocabList : [];
    const total = list.length;
    const S = J.srs;
    const t = J.today();
    const db = S ? S.all() : {};
    const levels = {
      A1: { total: 0, grad: 0, learning: 0, due: 0 },
      A2: { total: 0, grad: 0, learning: 0, due: 0 },
      B1: { total: 0, grad: 0, learning: 0, due: 0 },
      B2: { total: 0, grad: 0, learning: 0, due: 0 }
    };
    let grad = 0, learning = 0, due = 0;
    const seenKeys = new Set();
    list.forEach(w => {
      const k = J.key(w);
      seenKeys.add(k);
      const lv = levels[w.l] ? w.l : "A1";
      levels[lv].total++;
      const s = db[k];
      if (!s) return;
      if (s.g) { grad++; levels[lv].grad++; }
      else {
        learning++; levels[lv].learning++;
        if (s.d <= t) { due++; levels[lv].due++; }
      }
    });
    // Include any extra SRS entries not in list (e.g. legacy words)
    if (!total && S) {
      const c = S.counts(t);
      grad = c.grad; learning = c.learning; due = c.due;
    } else if (S) {
      for (const k in db) {
        if (seenKeys.has(k)) continue;
        const s = db[k];
        if (s.g) grad++;
        else { learning++; if (s.d <= t) due++; }
      }
    }
    const touched = grad + learning;
    const denom = Math.max(1, total || touched);
    const buckets = S ? S.buckets() : [0, 0, 0, 0, 0, 0, 0, 0];
    return {
      total, grad, learning, due, touched,
      unseen: Math.max(0, total - touched),
      masteredPct: Math.round((grad / denom) * 100),
      touchedPct: Math.round((touched / denom) * 100),
      buckets, levels
    };
  };
  J.srsMsg = res => ({
    learned: "第一次答對，算背過了！明天第 1 次複習",
    review: "完成一輪複習",
    graduate: "7 次複習完成，移到「溫故知新」",
    miss: "到期答錯：這次不算，明天再考"
  }[res] || "");

  J.srsPrompt = () => {
    if (!J.srs && !J.gsrs) return;
    const vn = J.srs ? J.srs.counts().due : 0;
    const gn = J.gsrs ? J.gsrs.counts().due : 0;
    if (!vn && !gn) return;
    if (location.pathname.endsWith("vocab.html") && location.hash === "#due") return;
    if (location.pathname.endsWith("grammar.html") && location.hash === "#due") return;
    try { if (sessionStorage.getItem("indo.srs.prompted") === J.today()) return; sessionStorage.setItem("indo.srs.prompted", J.today()); } catch (e) {}
    const parts = [];
    if (vn) parts.push(`${vn} 個單字`);
    if (gn) parts.push(`${gn} 條文法`);
    const d = document.createElement("div"); d.className = "srs-pop"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "今日複習");
    d.innerHTML = `<div class="srs-card"><b>今天有 ${parts.join("、")}要複習</b><p>背過的內容會在第 1、2、3、7、14、21、30 天各複習一次，完成 7 次就移到「溫故知新」。</p>
    <div class="btns">${vn ? `<a class="btn p" href="vocab.html#due">單字複習 (${vn})</a>` : ""}${gn ? `<a class="btn ${vn ? "" : "p"}" href="grammar.html#due">文法複習 (${gn})</a>` : ""}<button type="button" class="btn" data-x>稍後</button></div></div>`;
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-x]")) d.remove(); });
    document.body.appendChild(d);
  };

  /* ---------- Gemini 3.8 Flash TTS 多聲線 + 雙聲道預錄神經語音引擎（IndexedDB 永久快取 + 零卡頓自動備援） ---------- */
  const TTS_CLOUD_ENDPOINT = "https://pcarafriddjfkzkxrvhw.supabase.co/functions/v1/indo-tts";
  const TTS_ANON_KEY = "sb_publishable_pAtFJy33FOU21E3jnNAKOA_Oj1QmaUo";
  const GEMINI_MODEL_POOL = [
    "gemini-3.8-flash-tts",
    "gemini-3.8-flash-lite-tts",
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-flash-preview-tts"
  ];
  const GEMINI_VOICE_PERSONAS = {
    Zephyr: "Warm, bright, friendly young Jakarta Indonesian female tutor",
    Kore: "Calm, clear, articulate standard Indonesian female newsreader",
    Orus: "Steady, clear, warm standard Jakarta Indonesian male tutor",
    Puck: "Lively, natural, conversational Indonesian male native speaker"
  };
  const DEMO_TEXT = "Selamat pagi! Mari kita belajar bahasa Indonesia bersama.";

  J.VOICES = [
    { id: "gemini:Zephyr", label: "✨ Gemini 3.8 女聲・明亮", short: "女聲 Zephyr", gender: "f", engine: "gemini", voice: "Zephyr" },
    { id: "gemini:Orus",   label: "✨ Gemini 3.8 男聲・沉穩", short: "男聲 Orus",   gender: "m", engine: "gemini", voice: "Orus" },
    { id: "gemini:Kore",   label: "✨ Gemini 3.8 女聲・溫柔", short: "女聲 Kore",   gender: "f", engine: "gemini", voice: "Kore" },
    { id: "gemini:Puck",   label: "✨ Gemini 3.8 男聲・親切", short: "男聲 Puck",   gender: "m", engine: "gemini", voice: "Puck" },
    { id: "studio:f",      label: "⚡ 預錄神經女聲・Gadis（極速）", short: "預錄女聲", gender: "f", engine: "studio", voice: "f" },
    { id: "studio:m",      label: "⚡ 預錄神經男聲・Ardi（極速）",  short: "預錄男聲", gender: "m", engine: "studio", voice: "m" }
  ];

  let voiceOn = J.load("indo.voice", true), idVoice = null;
  const clampVol = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, Math.round(n * 100) / 100)) : 0.85; };
  let voiceVol = clampVol(J.load("indo.vol", 0.85));
  let prevVoiceVol = voiceVol > 0.05 ? voiceVol : 0.85;
  const effVol = () => (voiceOn ? voiceVol : 0);
  const boundAudios = new Set();
  const voiceBtnSyncers = [];
  const VOL_SVG_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
  const VOL_SVG_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
  function syncAudioOutputs() {
    const v = effVol();
    boundAudios.forEach(a => { try { a.volume = v; a.muted = v <= 0.001; } catch (e) {} });
  }
  function syncVolUI() {
    const pct = Math.round(effVol() * 100);
    const muted = !voiceOn || voiceVol <= 0.001;
    J.$$(".vol-ctl").forEach(box => {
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
    voiceBtnSyncers.forEach(fn => { try { fn(); } catch (e) {} });
  }
  J.bindAudio = a => { if (a) { boundAudios.add(a); try { a.volume = effVol(); a.muted = effVol() <= 0.001; } catch (e) {} } return a; };
  J.getVolume = () => effVol();
  J.setVolume = v => {
    voiceVol = clampVol(v);
    if (voiceVol > 0.02) { prevVoiceVol = voiceVol; if (!voiceOn) { voiceOn = true; J.save("indo.voice", true); } }
    J.save("indo.vol", voiceVol);
    if (voiceVol <= 0.001 && window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
    syncAudioOutputs();
    syncVolUI();
    return effVol();
  };
  J.toggleVoice = () => {
    if (voiceOn && voiceVol > 0.001) {
      prevVoiceVol = voiceVol;
      voiceOn = false;
      J.save("indo.voice", false);
      ++playSeq; stopAudio();
    } else {
      voiceOn = true;
      if (voiceVol <= 0.001) { voiceVol = prevVoiceVol || 0.85; J.save("indo.vol", voiceVol); }
      J.save("indo.voice", true);
    }
    syncAudioOutputs();
    syncVolUI();
    return voiceOn;
  };
  J.volControlHTML = () => {
    const pct = Math.round(effVol() * 100);
    const muted = !voiceOn || voiceVol <= 0.001;
    return `<div class="vol-ctl${muted ? " muted" : ""}" role="group" aria-label="音量大小調節"><button type="button" class="vol-mute" data-vol-mute aria-label="語音靜音開關" aria-pressed="${!muted}" title="${muted ? "點擊取消靜音" : "點擊靜音"}">${muted ? VOL_SVG_OFF : VOL_SVG_ON}</button><button type="button" class="vol-step" data-vstep="-10" aria-label="降低音量">−</button><input type="range" class="vol-range" min="0" max="100" step="1" value="${pct}" aria-label="音量大小"><button type="button" class="vol-step" data-vstep="10" aria-label="提高音量">＋</button><span class="vol-pct" aria-live="polite">${pct}%</span></div>`;
  };
  document.addEventListener("click", e => {
    if (e.target.closest("[data-vol-mute]")) { J.toggleVoice(); return; }
    const sb = e.target.closest("[data-vstep]");
    if (sb) {
      const base = voiceOn ? Math.round(voiceVol * 100) : 0;
      J.setVolume((base + Number(sb.dataset.vstep || 0)) / 100);
    }
  });
  document.addEventListener("input", e => {
    const rg = e.target.closest(".vol-range");
    if (rg) J.setVolume(Number(rg.value) / 100);
  });
  let curVoiceId = J.load("indo.voiceId", "gemini:Zephyr");
  if (!J.VOICES.some(v => v.id === curVoiceId)) curVoiceId = "gemini:Zephyr";
  J.getVoice = () => J.VOICES.find(v => v.id === curVoiceId) || J.VOICES[0];
  J.setVoice = id => {
    if (!J.VOICES.some(v => v.id === id)) return;
    curVoiceId = id;
    J.save("indo.voiceId", id);
    J.$$("select.indo-voice-sel").forEach(s => { if (s.value !== id) s.value = id; });
  };
  const idVoiceScore = v => {
    const n = (v.name || "").toLowerCase(), l = (v.lang || "").toLowerCase();
    let s = /^id[-_]id/.test(l) ? 40 : /^id|^in[-_]/.test(l) ? 20 : 0;
    if (/natural|neural|gadis|ardi/.test(n)) s += 60;
    if (/online|enhanced|premium/.test(n)) s += 25;
    if (/google/.test(n)) s += 20;
    if (/espeak|compact/.test(n)) s -= 40;
    return s;
  };
  const pickVoice = () => {
    try {
      const v = speechSynthesis.getVoices().filter(x => /^id|^in[-_]/i.test(x.lang)).sort((a, b) => idVoiceScore(b) - idVoiceScore(a));
      idVoice = v[0] || null;
    } catch (e) {}
  };
  if (window.speechSynthesis) { pickVoice(); try { speechSynthesis.addEventListener("voiceschanged", pickVoice); } catch (e) {} }
  J.hasIdVoice = () => !!idVoice;

  const SPOKEN_OVERRIDES = {
    "mi / mie": "mi",
    "Bapak / Pak": "Bapak",
    "mbak / embak": "mbak",
    "lalu / kemudian": "lalu",
    "soto / sup": "soto",
    "angkot / mikrolet": "angkot",
    "bajaj / bajai": "bajaj",
    "UGD / IGD": "i ge de",
    "(Minta) maaf": "Minta maaf",
    "Apa saja ＝ Terserah": "Apa saja, terserah",
    "Nama kamu / Anda siapa?": "Nama kamu siapa?",
    "Nama saya …": "Nama saya",
    "Berapa umur …?": "Berapa umur Anda?",
    "… tahun": "tahun",
    "Berapa harga …?": "Berapa harganya?",
    "Dari mana …?": "Dari mana Anda?",
    "… tinggal di mana?": "Anda tinggal di mana?",
    "… lahir di mana?": "Anda lahir di mana?",
    "… orang mana?": "Anda orang mana?",
    "Saya mau …": "Saya mau",
    "… kerja atau kuliah?": "Kamu kerja atau kuliah?",
    "Belum, masih single / jomblo": "Belum, masih jomblo",
    "Bolehkah … bareng?": "Bolehkah kita bareng?",
    "-nya": "nya",
    "-mu": "mu",
    "Apakah kamu orang Taiwan / Indonesia? ＝ Kamu orang Taiwan / Indonesia tidak (gak)?": "Apakah kamu orang Taiwan? Kamu orang Taiwan tidak?",
    "Saya bukan orang Taiwan / Indonesia.": "Saya bukan orang Taiwan.",
    "tidak mau ＝ gak mau": "tidak mau, gak mau",
    "tidak ada ＝ gak ada": "tidak ada, gak ada",
    "Kamu bisa naik bus / kereta api / pesawat.": "Kamu bisa naik bus, kereta api, atau pesawat.",
    "Kalau ke Bandung, naik kereta api (lebih / paling) cepat / lambat / nyaman / enak / bagus.": "Kalau ke Bandung, naik kereta api lebih cepat dan nyaman.",
    "Apa ini? / Ini apa?": "Apa ini? Ini apa?",
    "Apa itu? / Itu apa?": "Apa itu? Itu apa?",
    "Sedang apa? / Lagi apa?": "Sedang apa? Lagi apa?",
    "Monumen Nasional (Monas)": "Monumen Nasional, Monas",
    "Daerah Khusus Ibukota Jakarta": "Daerah Khusus Ibu Kota Jakarta"
  };

  function toSpokenIndonesian(raw) {
    let s = String(raw || "").trim();
    if (!s) return "";
    if (SPOKEN_OVERRIDES[s]) return SPOKEN_OVERRIDES[s];
    s = s.replace(/\s*[（(][^()（）]*[\u3400-\u9fff][^()（）]*[)）]/g, "");
    s = s.replace(/[…]+/g, " ").replace(/\.{3,}/g, " ");
    s = s.replace(/\s*[—–]\s*/g, " ");
    s = s.replace(/^-+/, "");
    s = s.replace(/\s*[\/＝=]\s*/g, ", ");
    s = s.replace(/[()]/g, "");
    s = s.replace(/\bUGD\s*,\s*IGD\b/gi, "i ge de");
    s = s.replace(/\bIGD\b/g, "i ge de");
    s = s.replace(/\bUGD\b/g, "u ge de");
    s = s.replace(/\bUSG\b/g, "u es ge");
    s = s.replace(/\bATM\b/g, "a te em");
    s = s.replace(/\bSMA\b/g, "es em a");
    s = s.replace(/\bSRS\b/g, "es er es");
    s = s.replace(/\bmeN-?\b/g, "me");
    s = s.replace(/\bcheck-in\b/gi, "cek in");
    s = s.replace(/\bQRIS\b/g, "kris");
    s = s.replace(/\bWi-?Fi\b/gi, "wai fai");
    s = s.replace(/\bW\.?\s*C\.?\b/g, "we se");
    s = s.replace(/\bH\.?\s*P\.?\b/g, "ha pe");
    s = s.replace(/\bAC\b/g, "a se");
    s = s.replace(/\bBundaran HI\b/g, "Bundaran Ha I");
    s = s.replace(/\bSIM\b/g, "sim");
    s = s.replace(/\b38,5\b/g, "tiga puluh delapan koma lima");
    return s.replace(/\s+/g, " ").trim();
  }
  J.toSpoken = toSpokenIndonesian;

  /* SHA-1 16 碼檔名計算（支援 HTTPS crypto.subtle 與純 JS 備援，對應 data/audio_index.json 分類路徑） */
  function sha1HexJs(str) {
    const bytes = new TextEncoder().encode(str);
    const len = bytes.length;
    const words = [];
    for (let i = 0; i < len; i++) words[i >> 2] = (words[i >> 2] || 0) | (bytes[i] << (24 - (i % 4) * 8));
    words[len >> 2] = (words[len >> 2] || 0) | (0x80 << (24 - (len % 4) * 8));
    const totalWords = (((len + 8) >> 6) + 1) << 4;
    while (words.length < totalWords) words.push(0);
    words[totalWords - 1] = len * 8;
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const w = new Int32Array(80);
    const rotl = (n, s) => (n << s) | (n >>> (32 - s));
    for (let i = 0; i < words.length; i += 16) {
      for (let j = 0; j < 16; j++) w[j] = words[i + j] | 0;
      for (let j = 16; j < 80; j++) w[j] = rotl(w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let j = 0; j < 80; j++) {
        let f, k;
        if (j < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (j < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (j < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const tmp = (rotl(a, 5) + f + e + k + w[j]) | 0;
        e = d; d = c; c = rotl(b, 30); b = a; a = tmp;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
    }
    return [h0, h1, h2, h3, h4].map(n => (n >>> 0).toString(16).padStart(8, "0")).join("");
  }
  const hashCache = new Map();
  async function clipHash(text) {
    const k = "f|" + text;
    if (hashCache.has(k)) return hashCache.get(k);
    let h = "";
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(k));
        h = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
      }
    } catch (e) {}
    if (!h) h = sha1HexJs(k).slice(0, 16);
    hashCache.set(k, h);
    return h;
  }

  const player = new Audio();
  player.preload = "auto";
  J.bindAudio(player);
  const clipBlobCache = new Map();
  const clipMissing = new Set();
  const gemMem = new Map();
  const gemInflight = new Map();
  let audioIndex = null, audioIndexPromise = null;
  let playSeq = 0;
  let cloudDownUntil = 0, quotaWarnedAt = 0;
  const extAudioStoppers = [];
  J.registerAudioStopper = fn => { if (typeof fn === "function") extAudioStoppers.push(fn); };

  /* IndexedDB 永久快取 Gemini 3.8 Flash TTS 音檔（播過一次即 0ms 秒播、零重複扣額度） */
  let ttsDbProm = null;
  function openTtsDb() {
    if (ttsDbProm) return ttsDbProm;
    ttsDbProm = new Promise(res => {
      try {
        if (!window.indexedDB) return res(null);
        const req = indexedDB.open("indo-tts-cache-v1", 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("clips")) req.result.createObjectStore("clips"); };
        req.onsuccess = () => res(req.result);
        req.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return ttsDbProm;
  }
  async function idbGet(k) {
    const db = await openTtsDb();
    if (!db) return null;
    return new Promise(res => {
      try {
        const req = db.transaction("clips", "readonly").objectStore("clips").get(k);
        req.onsuccess = () => res(req.result || null);
        req.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  async function idbPut(k, blob) {
    const db = await openTtsDb();
    if (!db) return;
    try { db.transaction("clips", "readwrite").objectStore("clips").put(blob, k); } catch (e) {}
  }

  function loadAudioIndex() {
    if (audioIndex) return Promise.resolve(audioIndex);
    if (!audioIndexPromise) {
      audioIndexPromise = fetch("data/audio_index.json")
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
        .then(d => {
          const dirs = (d && Array.isArray(d.dirs)) ? d.dirs : [];
          const voices = (d && Array.isArray(d.voices) && d.voices.length) ? d.voices : ["f"];
          const files = (d && d.files && typeof d.files === "object") ? d.files : {};
          const nums = new Set((d && Array.isArray(d.nums)) ? d.nums : []);
          audioIndex = { dirs, voices, files, nums };
          return audioIndex;
        });
    }
    return audioIndexPromise;
  }
  J.preloadAudio = loadAudioIndex;
  J.audioReady = () => true;

  function resolveClipPath(h, idx, gender) {
    const rec = idx && idx.files && idx.files[h];
    if (!rec) return null;
    const dir = idx.dirs[rec[0]];
    if (!dir) return null;
    const v = (idx.voices && idx.voices.includes(gender)) ? gender : (idx.voices && idx.voices[0]) || "f";
    return "audio/" + v + "/" + dir + "/" + rec[1] + "_" + h.slice(0, 8) + ".mp3";
  }

  function stopAudio(skipExt) {
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    try { player.pause(); player.onended = null; player.onerror = null; } catch (e) {}
    if (!skipExt) extAudioStoppers.forEach(fn => { try { fn(); } catch (e) {} });
  }
  J.stopAudio = stopAudio;

  function playUrlOnce(url, speed, mySeq) {
    return new Promise((resolve, reject) => {
      if (mySeq !== playSeq) return resolve(false);
      player.onended = () => resolve(true);
      player.onerror = () => reject(new Error("audio error"));
      player.src = url;
      player.currentTime = 0;
      try { player.preservesPitch = true; player.webkitPreservesPitch = true; } catch (e) {}
      player.playbackRate = speed;
      player.defaultPlaybackRate = speed;
      const p = player.play();
      if (p && p.catch) p.catch(err => {
        if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) resolve(false);
        else reject(err);
      });
    });
  }

  /* 瀏覽器端 PCM→WAV 封裝（供本機自備 Gemini API Key 直接連線時使用，含去直流與淡入淡出防爆音） */
  function pcmB64ToWavBlob(b64List) {
    const parts = b64List.map(b64 => {
      const bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8;
    });
    const total = parts.reduce((s, a) => s + a.length, 0);
    const pcm = new Uint8Array(total);
    let off = 0;
    for (const p of parts) { pcm.set(p, off); off += p.length; }
    const sr = 24000, n = Math.floor(pcm.length / 2);
    if (n < 200) return null;
    const dv = new DataView(pcm.buffer);
    const f32 = new Float32Array(n);
    let mean = 0;
    for (let i = 0; i < n; i++) { const v = dv.getInt16(i * 2, true) / 32768; f32[i] = v; mean += v; }
    mean /= n;
    let peak = 0;
    for (let i = 0; i < n; i++) { f32[i] -= mean; const a = Math.abs(f32[i]); if (a > peak) peak = a; }
    if (peak < 0.008) return null;
    const thr = Math.max(0.01, peak * 0.025);
    let s = 0, e = n - 1;
    while (s < n && Math.abs(f32[s]) < thr) s++;
    while (e > s && Math.abs(f32[e]) < thr) e--;
    const a = Math.max(0, s - Math.floor(0.016 * sr)), b = Math.min(n, e + 1 + Math.floor(0.11 * sr));
    const len = b - a;
    const seg = f32.subarray(a, b);
    const fi = Math.min(Math.floor(len / 4), Math.floor(0.006 * sr));
    const fo = Math.min(Math.floor(len / 4), Math.floor(0.014 * sr));
    for (let i = 0; i < fi; i++) seg[i] *= i / fi;
    for (let i = 0; i < fo; i++) seg[len - 1 - i] *= i / fo;
    let pk = 0;
    for (let i = 0; i < len; i++) { const v = Math.abs(seg[i]); if (v > pk) pk = v; }
    const gain = pk > 0.01 ? Math.min(2.0, 0.8 / pk) : 1.0;
    const wav = new Uint8Array(44 + len * 2);
    const wv = new DataView(wav.buffer);
    const ws = (o, str) => { for (let i = 0; i < str.length; i++) wav[o + i] = str.charCodeAt(i); };
    ws(0, "RIFF"); wv.setUint32(4, 36 + len * 2, true); ws(8, "WAVE"); ws(12, "fmt ");
    wv.setUint32(16, 16, true); wv.setUint16(20, 1, true); wv.setUint16(22, 1, true);
    wv.setUint32(24, sr, true); wv.setUint32(28, sr * 2, true); wv.setUint16(32, 2, true); wv.setUint16(34, 16, true);
    ws(36, "data"); wv.setUint32(40, len * 2, true);
    for (let i = 0; i < len; i++) {
      const c = Math.max(-0.96, Math.min(0.96, seg[i] * gain));
      wv.setInt16(44 + i * 2, Math.round(c * 32767), true);
    }
    return new Blob([wav], { type: "audio/wav" });
  }

  async function fetchDirectGemini(text, voiceName, userKey) {
    const persona = GEMINI_VOICE_PERSONAS[voiceName] || GEMINI_VOICE_PERSONAS.Zephyr;
    const prompt = `Persona: ${persona}. Speak at a natural, clear teaching pace in authentic standard Jakarta Indonesian (Bahasa Indonesia) with crisp consonants and natural intonation. Read ONLY the exact Indonesian text below without adding any extra words.\n\n${text}`;
    for (const model of GEMINI_MODEL_POOL) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(userKey)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
            }
          })
        });
        if (!r.ok) {
          if ([404, 429, 500, 503].includes(r.status)) continue;
          return null;
        }
        const j = await r.json();
        const parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || [];
        const b64s = parts.map(p => (p.inlineData && p.inlineData.data) || (p.inline_data && p.inline_data.data)).filter(Boolean);
        if (!b64s.length) continue;
        return pcmB64ToWavBlob(b64s);
      } catch (e) {}
    }
    return null;
  }

  J.fetchGeminiAudio = async (spoken, voiceName) => {
    if (!spoken) return null;
    const vName = voiceName || (J.getVoice().engine === "gemini" ? J.getVoice().voice : "Zephyr");
    const k = `${vName}::${spoken}`;
    if (gemMem.has(k)) return gemMem.get(k);

    // 內建 4 組 Gemini 3.8 示範句音檔（秒播、免額度）
    if (spoken === DEMO_TEXT) {
      const demoUrl = `audio/gemini/demo_${vName.toLowerCase()}.wav`;
      try {
        const r = await fetch(demoUrl);
        if (r.ok) {
          const blob = await r.blob();
          if (blob.size > 1000) {
            const url = URL.createObjectURL(blob);
            gemMem.set(k, url);
            return url;
          }
        }
      } catch (e) {}
    }

    const cachedBlob = await idbGet(k);
    if (cachedBlob instanceof Blob && cachedBlob.size > 800) {
      const url = URL.createObjectURL(cachedBlob);
      gemMem.set(k, url);
      return url;
    }

    if (gemInflight.has(k)) return gemInflight.get(k);
    const userKey = (localStorage.getItem("indo.gemini.key") || "").trim();
    const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
    if (!userKey && !isLocal && Date.now() < cloudDownUntil) return null;

    const prom = (async () => {
      try {
        let blob = null;
        if (userKey) {
          blob = await fetchDirectGemini(spoken, vName, userKey);
        } else {
          const endpoint = isLocal ? "/api/indo-tts" : TTS_CLOUD_ENDPOINT;
          const headers = { "Content-Type": "application/json" };
          if (!isLocal) headers.apikey = TTS_ANON_KEY;
          const r = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify({ text: spoken, voice: vName })
          });
          if (!r.ok) {
            if (r.status === 429 && Date.now() - quotaWarnedAt > 25000) {
              quotaWarnedAt = Date.now();
              J.toast("Gemini 3.8 語音速率暫滿，已自動無縫切換預錄神經語音");
            } else if (!isLocal && [401, 404, 500, 502, 503].includes(r.status)) {
              cloudDownUntil = Date.now() + 120000;
            }
            return null;
          }
          const ct = (r.headers.get("content-type") || "").toLowerCase();
          if (ct.includes("application/json")) {
            const j = await r.json();
            if (j && j.audio) {
              const bin = atob(j.audio), u8 = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
              blob = new Blob([u8], { type: j.mime || "audio/wav" });
            }
          } else {
            blob = await r.blob();
          }
        }
        if (!blob || blob.size < 800) return null;
        const url = URL.createObjectURL(blob);
        gemMem.set(k, url);
        idbPut(k, blob);
        return url;
      } catch (e) {
        if (!isLocal) cloudDownUntil = Date.now() + 120000;
        return null;
      } finally {
        gemInflight.delete(k);
      }
    })();
    gemInflight.set(k, prom);
    return prom;
  };

  async function fetchClipUrl(h, idx, gender) {
    const v = (idx && idx.voices && idx.voices.includes(gender)) ? gender : (idx && idx.voices && idx.voices[0]) || "f";
    const ck = v + ":" + h;
    if (!h || clipMissing.has(ck)) return null;
    const cached = clipBlobCache.get(ck);
    if (cached) return cached;
    const relPath = resolveClipPath(h, idx, v);
    if (!relPath) { clipMissing.add(ck); return null; }
    try {
      const res = await fetch(relPath);
      if (!res.ok) { clipMissing.add(ck); return null; }
      const blob = await res.blob();
      if (blob.size < 400) { clipMissing.add(ck); return null; }
      const url = URL.createObjectURL(blob);
      clipBlobCache.set(ck, url);
      return url;
    } catch (e) {
      return null;
    }
  }

  async function playClipByHash(h, idx, gender, speed, mySeq) {
    const url = await fetchClipUrl(h, idx, gender);
    if (!url) return false;
    if (mySeq !== playSeq) return true;
    try {
      await playUrlOnce(url, speed, mySeq);
      return true;
    } catch (e) {
      return false;
    }
  }

  function splitNumBlocks(text, numSet) {
    if (!numSet || !numSet.size) return null;
    const toks = text.toLowerCase().replace(/[?!.,]+/g, "").split(/\s+/).filter(Boolean);
    const out = [];
    for (let i = 0; i < toks.length;) {
      let hit = null;
      for (let n = Math.min(2, toks.length - i); n >= 1; n--) {
        const sub = toks.slice(i, i + n).join(" ");
        if (numSet.has(sub)) { hit = [sub, n]; break; }
      }
      if (!hit) return null;
      out.push(hit[0]); i += hit[1];
    }
    return out.length ? out : null;
  }

  let noVoiceWarned = false;
  J.speak = (text, rate) => {
    if (!voiceOn || effVol() <= 0.001 || !window.speechSynthesis || !text) return;
    if (!idVoice) pickVoice();
    if (!idVoice) {
      if (!noVoiceWarned) { noVoiceWarned = true; J.toast("這句真人語音尚在載入，且裝置無印尼語語音包（避免念成英文／中文先略過）"); }
      return;
    }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(toSpokenIndonesian(text));
      u.lang = idVoice.lang || "id-ID";
      u.voice = idVoice;
      const baseRate = Number(J.load("indo.rate", 1)) || 1;
      u.rate = Math.max(0.55, Math.min(1.4, (rate && rate < 0.85 ? 0.78 : 0.94) * baseRate));
      u.volume = effVol();
      speechSynthesis.speak(u);
    } catch (e) {}
  };

  J.say = async (text, rate) => {
    if (!voiceOn || effVol() <= 0.001 || !text) return;
    const spoken = toSpokenIndonesian(text);
    if (!spoken) return;
    const mySeq = ++playSeq;
    stopAudio();
    const baseRate = Number(J.load("indo.rate", 1)) || 1;
    const speed = Math.max(0.6, Math.min(1.4, (rate && rate < 0.85 ? 0.76 : 1.0) * baseRate));
    const v = J.getVoice();

    // 1. 若選用 Gemini 3.8 Flash TTS（4 種男女聲線），優先呼叫並永久快取於 IndexedDB
    if (v.engine === "gemini") {
      const gemUrl = await J.fetchGeminiAudio(spoken, v.voice);
      if (mySeq !== playSeq) return;
      if (gemUrl) {
        try { await playUrlOnce(gemUrl, speed, mySeq); return; } catch (e) {}
        if (mySeq !== playSeq) return;
      }
    }

    // 2. 雙聲道預錄神經語音（audio/f/ 女聲 Gadis 或 audio/m/ 男聲 Ardi）：0ms 極速秒播、無損靜音裁切、保留原音高
    //    支援大小寫容錯，並自動對應相同性別作為 Gemini 速率滿時的無縫備援
    const idx = await loadAudioIndex();
    if (mySeq !== playSeq) return;
    const gender = v.gender || "f";
    const cands = [...new Set([spoken, spoken.toLowerCase(), spoken.charAt(0).toUpperCase() + spoken.slice(1)])];
    for (const c of cands) {
      const h = await clipHash(c);
      if (mySeq !== playSeq) return;
      if (idx && idx.files[h]) {
        if (await playClipByHash(h, idx, gender, speed, mySeq)) return;
        if (mySeq !== playSeq) return;
        if (gender !== "f" && await playClipByHash(h, idx, "f", speed, mySeq)) return;
        if (mySeq !== playSeq) return;
      }
    }

    // 3. 動態數字（1–1,000,000）直接由 audio/{f,m}/numbers/ 並行預抓後無縫循序播放
    const numParts = splitNumBlocks(spoken, idx && idx.nums);
    if (numParts && numParts.length) {
      const hashes = await Promise.all(numParts.map(p => clipHash(p)));
      if (mySeq !== playSeq) return;
      const urls = await Promise.all(hashes.map(h => fetchClipUrl(h, idx, gender)));
      if (mySeq !== playSeq) return;
      if (urls.every(Boolean)) {
        for (const u of urls) {
          if (mySeq !== playSeq) return;
          try { await playUrlOnce(u, speed, mySeq); } catch (e) { break; }
        }
        return;
      }
    }

    // 4. 若在預錄極速模式遇到清單外的罕見詞，改用 Gemini 3.8 合成
    if (v.engine !== "gemini") {
      const gemUrl = await J.fetchGeminiAudio(spoken, gender === "m" ? "Orus" : "Zephyr");
      if (mySeq !== playSeq) return;
      if (gemUrl) {
        try { await playUrlOnce(gemUrl, speed, mySeq); return; } catch (e) {}
      }
    }

    // 5. 最後備援：僅在裝置有真正印尼語語音時朗讀
    if (mySeq === playSeq) J.speak(spoken, rate);
  };
  J.sayWord = (w, rate) => J.say(typeof w === "string" ? w : w.e, rate);

  J.toast = msg => {
    let t = document.getElementById("j-toast");
    if (!t) { t = document.createElement("div"); t.id = "j-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3600);
  };
  const SLOW = 0.65;
  J.tapRate = el => { const now = Date.now(), slow = el._tap && now - el._tap < 350; el._tap = slow ? 0 : now; return slow ? SLOW : undefined; };
  J.icon = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>'
  };
  J.mic = (text, label) => `<button type="button" class="mic" data-say="${J.esc(text)}" aria-label="${J.esc(label || "播放發音")}（點兩下慢速）" title="點一下播放・點兩下慢速">${J.icon.mic}</button>`;
  document.addEventListener("click", e => {
    const b = e.target.closest(".mic[data-say]");
    if (!b) return;
    e.stopPropagation();
    J.say(b.dataset.say, J.tapRate(b));
  }, true);

  function buildVoiceSelect(compact) {
    const sel = document.createElement("select");
    sel.className = "voice-pick indo-voice-sel" + (compact ? " compact" : "");
    sel.setAttribute("aria-label", "選擇印尼語人聲（Gemini 3.8 Flash TTS 或預錄神經語音）");
    sel.innerHTML = J.VOICES.map(v => `<option value="${v.id}"${v.id === curVoiceId ? " selected" : ""}>${compact ? v.short : v.label}</option>`).join("");
    sel.addEventListener("change", () => {
      J.setVoice(sel.value);
      J.toast(`已切換語音：${J.getVoice().label}`);
      if (voiceOn) J.say(DEMO_TEXT);
    });
    return sel;
  }

  function openGeminiKeyModal() {
    const cur = (localStorage.getItem("indo.gemini.key") || "").trim();
    const d = document.createElement("div");
    d.className = "fish-modal";
    d.innerHTML = `<div class="fish-sheet" role="dialog" aria-label="Gemini 3.8 Flash TTS 設定">
      <h3>✨ Gemini 3.8 Flash TTS 設定</h3>
      <p>本機魚堡與雲端站點已預設連接 <b>gemini-3.8-flash-tts</b>（含 4 種男女聲線與 IndexedDB 永久快取）。若您在純靜態 GitHub Pages 使用，也可選擇填入個人 Google AI Studio API Key（僅保存在此瀏覽器本機，不會上傳）。</p>
      <input type="text" id="indo-gkey" autocomplete="off" placeholder="AIza...（留空則使用魚堡雲端／雙聲道預錄極速語音）" value="${J.esc(cur)}">
      <div class="btns">
        <button type="button" class="btn p" id="indo-gsave">儲存並試聽</button>
        ${cur ? '<button type="button" class="btn" id="indo-gclr">清除金鑰</button>' : ""}
        <button type="button" class="btn" data-x>關閉</button>
      </div>
    </div>`;
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-x]")) d.remove(); });
    document.body.appendChild(d);
    const inp = d.querySelector("#indo-gkey");
    d.querySelector("#indo-gsave").addEventListener("click", () => {
      const val = (inp.value || "").trim();
      if (val) localStorage.setItem("indo.gemini.key", val);
      else localStorage.removeItem("indo.gemini.key");
      cloudDownUntil = 0;
      d.remove();
      J.toast(val ? "已儲存本機 Gemini API Key，將優先使用 gemini-3.8-flash-tts" : "已切換回預設魚堡語音路由");
      if (voiceOn) J.say(DEMO_TEXT);
    });
    const clr = d.querySelector("#indo-gclr");
    if (clr) clr.addEventListener("click", () => {
      localStorage.removeItem("indo.gemini.key");
      cloudDownUntil = 0;
      d.remove();
      J.toast("已清除本機 Gemini API Key");
    });
  }

  J.voiceBtn = el => {
    const set = () => { const on = voiceOn && voiceVol > 0.001; el.textContent = "發音：" + (on ? `開 (${Math.round(voiceVol * 100)}%)` : "關"); el.setAttribute("aria-pressed", on); };
    voiceBtnSyncers.push(set);
    set();
    el.addEventListener("click", () => { J.toggleVoice(); });
    const voiceSel = buildVoiceSelect(false);
    const rateSel = document.createElement("select");
    rateSel.className = "voice-pick";
    rateSel.setAttribute("aria-label", "印尼語語速");
    const curRate = Number(J.load("indo.rate", 1)) || 1;
    rateSel.innerHTML = [[0.78, "語速：慢"], [1, "語速：正常"], [1.15, "語速：快"]].map(([v, lb]) => `<option value="${v}"${curRate === v ? " selected" : ""}>${lb}</option>`).join("");
    rateSel.addEventListener("change", () => J.save("indo.rate", Number(rateSel.value)));
    const testBtn = document.createElement("button");
    testBtn.type = "button";
    testBtn.className = "btn sm";
    testBtn.textContent = "試聽腔調";
    testBtn.addEventListener("click", () => J.say(DEMO_TEXT));
    const keyBtn = document.createElement("button");
    keyBtn.type = "button";
    keyBtn.className = "btn sm";
    keyBtn.textContent = "AI 設定";
    keyBtn.title = "設定 Gemini 3.8 Flash TTS 金鑰（選填）";
    keyBtn.addEventListener("click", openGeminiKeyModal);
    el.after(voiceSel, rateSel, testBtn, keyBtn);
  };

  /* nav */
  J.nav = active => {
    const items = [["index.html", "首頁"], ["vocab.html", "單字"], ["grammar.html", "文法"], ["practice.html", "聽力與排序"], ["plan.html", "計畫"]];
    const el = document.createElement("header"); el.className = "top";
    el.innerHTML = `<a class="brand" href="index.html"><span class="seal">印</span><span>印尼語學習站</span></a>
    <nav class="nav" aria-label="主選單">${items.map(([h, t]) => `<a href="${h}"${h === active ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
    const tools = document.createElement("div");
    tools.className = "top-tools";
    tools.appendChild(buildVoiceSelect(true));
    tools.insertAdjacentHTML("beforeend", J.volControlHTML());
    el.appendChild(tools);
    const wrap = document.querySelector(".wrap");
    wrap.prepend(el);
    if (J.fish && J.fish.mount) J.fish.mount(el);
    setTimeout(J.srsPrompt, 400);
  };

  /* segmented control helper */
  J.seg = (el, items, cur, onPick) => {
    el.innerHTML = items.map(([v, t]) => `<button type="button" data-v="${J.esc(v)}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join("");
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; J.$$("button", el).forEach(x => x.setAttribute("aria-pressed", x === b)); onPick(b.dataset.v); };
  };

  /* single-choice question renderer (supports post-answer option glosses & click-to-inspect detail panel) */
  J.mcq = cfg => {
    const { box } = cfg; let done = false, chosenIdx = -1, inspectIdx = -1;
    box.innerHTML = `<div class="prompt">${cfg.promptHTML}</div>
      <div class="opts ${cfg.long ? "long" : ""}" role="group" aria-label="選項">${cfg.options.map((o, i) => `<button type="button" class="opt ${cfg.idw ? "idw" : ""}" data-i="${i}"><kbd>${i + 1}</kbd><span class="opt-body"><span class="opt-main">${o}</span><small class="opt-sub" hidden></small></span><span class="opt-cue" hidden aria-hidden="true">詳解 ▸</span></button>`).join("")}</div>
      <div class="opt-inspect" hidden aria-live="polite"></div>
      <div class="fb" hidden aria-live="polite"></div>`;
    const fb = J.$(".fb", box);
    const inspectBox = J.$(".opt-inspect", box);
    const optsEl = J.$(".opts", box);

    const setInspect = idx => {
      if (!done || typeof cfg.onInspect !== "function") return;
      if (idx < 0 || idx === inspectIdx) {
        inspectIdx = -1;
        inspectBox.hidden = true;
        inspectBox.innerHTML = "";
        J.$$(".opt", box).forEach(b => { b.classList.remove("inspecting"); b.setAttribute("aria-expanded", "false"); });
        return;
      }
      inspectIdx = idx;
      J.$$(".opt", box).forEach((b, k) => {
        const active = k === idx;
        b.classList.toggle("inspecting", active);
        b.setAttribute("aria-expanded", active ? "true" : "false");
      });
      const html = cfg.onInspect(idx, { isAnswer: idx === cfg.answer, isChosen: idx === chosenIdx, box, inspectBox });
      if (html) {
        inspectBox.innerHTML = html;
        inspectBox.className = "opt-inspect " + (idx === cfg.answer ? "is-ok" : idx === chosenIdx ? "is-bad" : "is-alt");
        inspectBox.hidden = false;
      }
    };

    const choose = i => {
      if (done) return;
      done = true;
      chosenIdx = i;
      const ok = i === cfg.answer;
      const reviewable = typeof cfg.onInspect === "function";
      J.$$(".opt", box).forEach((b, k) => {
        if (k === cfg.answer) b.classList.add("ok");
        else if (k === i) b.classList.add("bad");
        if (Array.isArray(cfg.optionSubs) && cfg.optionSubs[k]) {
          const sub = J.$(".opt-sub", b);
          if (sub) { sub.innerHTML = cfg.optionSubs[k]; sub.hidden = false; }
        }
        if (reviewable) {
          b.classList.add("reviewable");
          b.setAttribute("aria-expanded", "false");
          b.title = "點一下聽發音並查看詳細意思";
          const cue = J.$(".opt-cue", b);
          if (cue) cue.hidden = false;
        } else {
          b.disabled = true;
        }
      });
      fb.hidden = false; fb.className = "fb " + (ok ? "ok" : "bad"); fb.innerHTML = cfg.feedback(ok, i);
      cfg.onAnswer && cfg.onAnswer(ok, i, { box, fb, setInspect });
    };

    optsEl.addEventListener("click", e => {
      const b = e.target.closest(".opt");
      if (!b) return;
      const idx = +b.dataset.i;
      if (!done) choose(idx);
      else if (typeof cfg.onInspect === "function") setInspect(idx);
    });
    inspectBox.addEventListener("click", e => {
      if (e.target.closest("[data-close-inspect]")) setInspect(-1);
    });
    return { choose, inspect: setInspect, get done() { return done; } };
  };

  J.keys = (getQ, next) => document.addEventListener("keydown", e => {
    if (e.target.matches("input,select,textarea")) return;
    const q = getQ(); if (!q) return;
    if (/^[1-4]$/.test(e.key) && !q.done) q.choose(+e.key - 1);
    else if ((e.key === "Enter" || e.key === "ArrowRight") && q.done) { e.preventDefault(); next(); }
  });

  /* matching board */
  J.match = (root, pairs, opt) => {
    opt = opt || {};
    root.innerHTML = `<div class="heads"><div>${opt.lh || "印尼語"}</div><div></div><div>${opt.rh || "中文意思"}</div></div>
      <div class="board"><svg class="lines" aria-hidden="true"></svg><div class="col l"></div><div class="col r"></div></div>
      <div class="win" hidden><p></p><div class="btns"><button type="button" class="btn p" data-a="next">${opt.nextLabel || "再來一組"}</button><button type="button" class="btn" data-a="again">這組再玩一次</button></div></div>`;
    const board = J.$(".board", root), L = J.$(".l", root), R = J.$(".r", root), svg = J.$("svg", root), win = J.$(".win", root);
    let sel = null, matched = {}, miss = 0, flash = null;
    const ix = pairs.map((_, k) => k); let o;
    do { o = J.shuffle(ix); } while (ix.length > 1 && o.every((v, i) => v === ix[i]));
    L.innerHTML = pairs.map((p, k) => `<button type="button" class="mc ${opt.lid === false ? "" : "idw"}" data-s="l" data-i="${k}">${p.l}</button>`).join("");
    R.innerHTML = o.map(k => `<button type="button" class="mc ${opt.rid ? "idw" : ""}" data-s="r" data-i="${k}">${pairs[k].r}</button>`).join("");
    const pt = (el, side) => { const b = board.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: (side === "l" ? r.right : r.left) - b.left, y: r.top + r.height / 2 - b.top }; };
    const draw = () => {
      let h = "";
      for (const i in matched) {
        const a = J.$(`[data-i="${i}"]`, L), b = J.$(`[data-i="${i}"]`, R);
        if (!a || !b) continue;
        const p = pt(a, "l"), q = pt(b, "r"), m = (p.x + q.x) / 2;
        h += `<path d="M${p.x} ${p.y} C${m} ${p.y} ${m} ${q.y} ${q.x} ${q.y}" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linecap="round"/>`;
      }
      if (flash) {
        const p = pt(flash[0], "l"), q = pt(flash[1], "r");
        h += `<path d="M${p.x} ${p.y} L${q.x} ${q.y}" fill="none" stroke="var(--bad)" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round"/>`;
      }
      svg.innerHTML = h;
    };
    if (window.ResizeObserver) new ResizeObserver(draw).observe(board);
    board.addEventListener("click", e => {
      const c = e.target.closest(".mc"); if (!c) return;
      opt.onCardClick && opt.onCardClick(pairs[+c.dataset.i], c.dataset.s);
      if (c.classList.contains("ok")) return;
      if (!sel || sel.dataset.s === c.dataset.s) {
        if (sel) sel.classList.remove("sel");
        if (sel === c) { sel = null; return; }
        sel = c; c.classList.add("sel"); return;
      }
      const a = sel.dataset.s === "l" ? sel : c, b = sel.dataset.s === "l" ? c : sel;
      sel.classList.remove("sel"); sel = null;
      const p = pairs[+a.dataset.i];
      if (a.dataset.i === b.dataset.i) {
        a.classList.add("ok"); b.classList.add("ok"); matched[a.dataset.i] = 1; draw();
        opt.onMatch && opt.onMatch(p, true, c.dataset.s);
        if (Object.keys(matched).length === pairs.length) {
          J.$("p", win).textContent = miss ? `完成！這組連錯 ${miss} 次。` : "全對，一次都沒連錯！";
          win.hidden = false;
          opt.onDone && opt.onDone(miss);
        }
      } else {
        miss++;
        opt.onMatch && opt.onMatch(p, false, pairs[+b.dataset.i]);
        a.classList.add("bad"); b.classList.add("bad"); flash = [a, b]; draw();
        setTimeout(() => { a.classList.remove("bad"); b.classList.remove("bad"); flash = null; draw(); }, 650);
      }
    });
    win.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.a === "next") opt.next();
      else { const m2 = J.match(root, pairs, opt); opt.again && opt.again(m2); }
    });
    return { reveal() { pairs.forEach((_, k) => { matched[k] = 1; }); J.$$(".mc", root).forEach(c => c.classList.add("ok")); draw(); }, redraw: draw };
  };

  /* ---------- 魚堡（印尼堡）自動同步橋接＋雲端 SRS ---------- */
  const FISH_ENDPOINT = "https://pcarafriddjfkzkxrvhw.supabase.co/functions/v1/indo-sync";
  const FISH_ANON = "sb_publishable_pAtFJy33FOU21E3jnNAKOA_Oj1QmaUo";
  const FISH_APP = "https://goldeeeefish.vercel.app";
  const FK_CFG = "indo.fish.v1";
  const FK_DAY = "indo.daily.v1";

  function loadDaily() {
    const all = J.load(FK_DAY, {});
    const t = J.today();
    if (!all[t]) {
      all[t] = {
        matchGroups: 0, matchPairs: 0, matchMiss: 0,
        orderCount: 0, orderCorrect: 0,
        numCount: 0, numCorrect: 0,
        vocab: 0, vocabCorrect: 0,
        grammar: 0, grammarCorrect: 0,
        planWeeks: [], studiedWords: [], studiedGram: []
      };
    }
    return { all, t, cur: all[t] };
  }
  function saveDaily(all) {
    const keys = Object.keys(all).sort().slice(-30);
    const slim = {}; keys.forEach(k => { slim[k] = all[k]; });
    J.save(FK_DAY, slim);
  }
  function fishToast(msg) {
    let el = document.querySelector(".fish-toast");
    if (!el) { el = document.createElement("div"); el.className = "fish-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false;
    clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 4200);
  }

  const fish = (J.fish = {
    cfg: J.load(FK_CFG, { token: "" }),
    state: null,
    bar: null,
    busy: false,
    timer: null,
    captureUrlToken() {
      try {
        const sp = new URLSearchParams(location.search);
        const hp = new URLSearchParams((location.hash || "").replace(/^#/, ""));
        const tok = (sp.get("fish_sync") || hp.get("fish_sync") || "").trim();
        if (tok && tok.length >= 10) {
          this.cfg.token = tok;
          J.save(FK_CFG, this.cfg);
          if (history.replaceState) {
            sp.delete("fish_sync"); hp.delete("fish_sync");
            const qs = sp.toString() ? "?" + sp.toString() : "";
            const hs = hp.toString() ? "#" + hp.toString() : "";
            history.replaceState(null, "", location.pathname + qs + hs);
          }
          fishToast("🐟 已自動連結魚堡！達成今日印尼語目標會自動同步餵魚");
        }
      } catch (e) {}
    },
    async call(payload) {
      const r = await fetch(FISH_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": FISH_ANON },
        body: JSON.stringify(payload)
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw new Error(j.error || ("連線失敗 " + r.status));
      return j;
    },
    daily() { return loadDaily().cur; },
    targets() { return (this.state && this.state.targets) || { dailyMatch: 2, dailyOrder: 10, dailyNum: 10, dailyVocab: 20, dailyGrammar: 10 }; },
    reached(d) {
      const tg = this.targets();
      return (d.matchGroups || 0) >= tg.dailyMatch
        || (d.orderCount || 0) >= tg.dailyOrder
        || (d.numCount || 0) >= tg.dailyNum
        || (d.vocab || 0) >= (tg.dailyVocab || 20)
        || (d.grammar || 0) >= (tg.dailyGrammar || 10)
        || (d.planWeeks || []).length > 0;
    },
    exportCloud() {
      return {
        srs: J.srs ? J.srs.exportCompact() : {},
        gramSrs: J.gsrs ? J.gsrs.exportCompact() : {},
        wrong: J.wrongRaw(),
        gwrong: J.gwrongRaw(),
        planDone: J.planDoneRaw()
      };
    },
    applyCloud(cloud) {
      if (!cloud || typeof cloud !== "object") return false;
      let changed = false;
      if (J.srs && cloud.srs && J.srs.mergeRemote(cloud.srs)) changed = true;
      if (J.gsrs && cloud.gramSrs && J.gsrs.mergeRemote(cloud.gramSrs)) changed = true;
      if (cloud.wrong && mergeWrongStore(WK, cloud.wrong)) changed = true;
      if (cloud.gwrong && mergeWrongStore(GWK, cloud.gwrong)) changed = true;
      if (cloud.planDone && mergePlanStore(cloud.planDone)) changed = true;
      if (changed) {
        try { window.dispatchEvent(new CustomEvent("indo-cloud-sync")); } catch (e) {}
      }
      return changed;
    },
    scheduleCloudSync() {
      if (!this.cfg.token) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.sync(false, "", false), 2500);
    },
    async refresh() {
      if (!this.cfg.token) { this.state = null; this.renderBar(); return; }
      try {
        const res = await this.call({ action: "status", token: this.cfg.token });
        this.state = res;
        if (res.todayLog) {
          const { all, cur } = loadDaily();
          cur.matchGroups = Math.max(cur.matchGroups || 0, res.todayLog.matchGroups || 0);
          cur.matchPairs = Math.max(cur.matchPairs || 0, res.todayLog.matchPairs || 0);
          cur.orderCount = Math.max(cur.orderCount || 0, res.todayLog.orderCount || 0);
          cur.orderCorrect = Math.max(cur.orderCorrect || 0, res.todayLog.orderCorrect || 0);
          cur.numCount = Math.max(cur.numCount || 0, res.todayLog.numCount || 0);
          cur.numCorrect = Math.max(cur.numCorrect || 0, res.todayLog.numCorrect || 0);
          cur.vocab = Math.max(cur.vocab || 0, res.todayLog.vocab || 0);
          cur.vocabCorrect = Math.max(cur.vocabCorrect || 0, res.todayLog.vocabCorrect || 0);
          cur.grammar = Math.max(cur.grammar || 0, res.todayLog.grammar || 0);
          cur.grammarCorrect = Math.max(cur.grammarCorrect || 0, res.todayLog.grammarCorrect || 0);
          cur.planWeeks = [...new Set([...(cur.planWeeks || []), ...(res.todayLog.planWeeks || [])])];
          saveDaily(all);
        }
        if (res.cloud) this.applyCloud(res.cloud);
        const hasLocal = (J.srs && Object.keys(J.srs.all()).length) || (J.gsrs && Object.keys(J.gsrs.all()).length) || Object.keys(J.wrong()).length || Object.keys(J.planDone()).length;
        if (hasLocal && (!res.cloud || !res.cloud.updatedAt)) {
          this.scheduleCloudSync();
        }
      } catch (e) {
        this.state = { error: e.message };
      }
      this.renderBar();
    },
    monthlySummary() {
      const ym = J.today().slice(0, 7);
      const all = J.load(FK_DAY, {});
      let mVocab = 0, mVOk = 0, mGram = 0, mGOk = 0, mOrder = 0, mOOk = 0, mNum = 0, mNOk = 0, mDays = 0;
      Object.entries(all).forEach(([k, v]) => {
        if (!k.startsWith(ym) || !v) return;
        const tot = (v.vocab || 0) + (v.grammar || 0) + (v.orderCount || 0) + (v.numCount || 0) + (v.matchPairs || 0);
        if (tot > 0 || (v.matchGroups || 0) > 0) mDays++;
        mVocab += (v.vocab || 0) + (v.matchPairs || 0);
        mVOk += (v.vocabCorrect || 0) + (v.matchPairs || 0);
        mGram += v.grammar || 0; mGOk += v.grammarCorrect || 0;
        mOrder += v.orderCount || 0; mOOk += v.orderCorrect || 0;
        mNum += v.numCount || 0; mNOk += v.numCorrect || 0;
      });
      const mTot = mVocab + mGram + mOrder + mNum, mOk = mVOk + mGOk + mOOk + mNOk;
      const monthAcc = mTot ? Math.round((mOk / mTot) * 100) : 0;
      const vocabPct = mVocab ? Math.round((mVOk / mVocab) * 100) : 0;
      const sentTot = mGram + mOrder, sentOk = mGOk + mOOk;
      const sentPct = sentTot ? Math.round((sentOk / sentTot) * 100) : 0;
      const wrongList = Object.values(J.wrong() || {}).sort((a, b) => (b.c || 0) - (a.c || 0));
      const wrongSample = wrongList.slice(0, 6).map(w => `${w.e}${w.m ? "(" + J.short(w.m).slice(0, 8) + ")" : ""}`);
      const vSrs = J.srs ? J.srs.counts() : { due: 0, learning: 0, grad: 0, tomorrow: 0 };
      const gSrs = J.gsrs ? J.gsrs.counts() : { due: 0, learning: 0, grad: 0, tomorrow: 0 };
      const vBuckets = J.srs ? J.srs.buckets() : [0, 0, 0, 0, 0, 0, 0, 0];
      const gBuckets = J.gsrs ? J.gsrs.buckets() : [0, 0, 0, 0, 0, 0, 0, 0];
      const srsBuckets = vBuckets.map((v, i) => v + (gBuckets[i] || 0));
      const vocabTotal = Number(J._vocabTotal) || 1138;
      const vocabMastered = vSrs.grad;
      const vocabLearning = vSrs.learning;
      const vocabMasteredPct = Math.min(100, Math.round((vocabMastered / Math.max(1, vocabTotal)) * 100));
      return {
        ym, mVocab, mVOk, mGram, mGOk, mOrder, mOOk, mNum, mNOk, mDays, mTot, mOk, monthAcc, vocabPct, sentPct,
        wrongCount: wrongList.length, wrongList, wrongSample,
        dueReview: vSrs.due + gSrs.due, vSrs, gSrs, srsBuckets,
        srsLearning: vSrs.learning + gSrs.learning,
        srsGrad: vSrs.grad + gSrs.grad,
        vocabTotal, vocabMastered, vocabLearning, vocabMasteredPct
      };
    },
    renderReportCanvas(cv) {
      if (!cv) return;
      const sum = this.monthlySummary();
      cv.width = 640; cv.height = 420;
      const ctx = cv.getContext("2d");
      const rr = (x, y, rw, rh, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + rw, y, x + rw, y + rh, r); ctx.arcTo(x + rw, y + rh, x, y + rh, r); ctx.arcTo(x, y + rh, x, y, r); ctx.arcTo(x, y, x + rw, y, r); ctx.closePath(); };
      ctx.fillStyle = "#fbf7f2"; ctx.fillRect(0, 0, 640, 420);
      ctx.fillStyle = "#c8102e"; ctx.fillRect(0, 0, 640, 64);
      ctx.fillStyle = "#ffffff"; ctx.font = '800 19px "Noto Sans TC","Plus Jakarta Sans",sans-serif';
      ctx.fillText(`印尼語學習站 月度報告 ・ ${sum.ym.replace("-", " 年 ")} 月`, 20, 32);
      ctx.font = '600 11.5px "Noto Sans TC",sans-serif'; ctx.fillStyle = "rgba(255,255,255,.88)";
      ctx.fillText(`魚堡雲端同步圖卡 ・ 更新：${J.today()} ・ 本月練習 ${sum.mDays} 天 ・ 溫故知新畢業 ${sum.srsGrad} 筆`, 20, 51);
      const kpis = [
        { l: "本月答對率", v: sum.monthAcc + "%", s: `${sum.mOk}/${sum.mTot} 題`, c: "#0d7a6f" },
        { l: "掌握單字量(7次)", v: `${sum.vocabMastered}/${sum.vocabTotal}`, s: `精熟 ${sum.vocabMasteredPct}%・複習中 ${sum.vocabLearning}`, c: "#c8102e" },
        { l: "文法與句型", v: sum.sentPct + "%", s: `複習中 ${sum.gSrs.learning}・排序 ${sum.mOrder}`, c: "#0d7a6f" },
        { l: "今日待複習", v: String(sum.dueReview), s: `錯字本 ${sum.wrongCount}・聽力 ${sum.mNum}`, c: sum.dueReview ? "#c8102e" : "#0d7a6f" }
      ];
      kpis.forEach((k, i) => {
        const x = 18 + i * 154, y = 76;
        rr(x, y, 146, 68, 10); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#e3d8d0"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "#635452"; ctx.font = '700 11px "Noto Sans TC",sans-serif'; ctx.fillText(k.l, x + 10, y + 20);
        ctx.fillStyle = k.c; ctx.font = '800 21px sans-serif'; ctx.fillText(k.v, x + 10, y + 45);
        ctx.fillStyle = "#635452"; ctx.font = '600 10px "Noto Sans TC",sans-serif'; ctx.fillText(k.s, x + 10, y + 60);
      });
      rr(18, 156, 306, 228, 12); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#e3d8d0"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#221818"; ctx.font = '800 13px "Noto Sans TC",sans-serif';
      ctx.fillText("📊 七次 SRS 真實記憶階段分布", 30, 179);
      const stages = ["初學", "1天", "2天", "3天", "7天", "14天", "21天", "畢業"];
      const colors = ["#c8102e", "#d4333d", "#c85038", "#b46a2c", "#8e7b2e", "#5b8244", "#2e7f5c", "#0d7a6f"];
      const vals = sum.srsBuckets;
      const maxV = Math.max(1, ...vals);
      const gx = 30, gy = 200, gw = 282, gh = 132, gap = 7, bw = (gw - gap * (stages.length - 1)) / stages.length;
      ctx.strokeStyle = "#f0e8e2"; ctx.lineWidth = 1;
      [0.25, 0.5, 0.75, 1].forEach(p => { const y = gy + gh - p * gh; ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke(); });
      vals.forEach((v, i) => {
        const x = gx + i * (bw + gap);
        const h = v > 0 ? Math.max(8, (v / maxV) * (gh - 18)) : 3;
        const y = gy + gh - h;
        rr(x, y, bw, h, 5);
        ctx.fillStyle = v > 0 ? colors[i] : "#ece4de";
        ctx.fill();
        ctx.fillStyle = v > 0 ? "#221818" : "#a19592";
        ctx.font = '700 10px sans-serif'; ctx.textAlign = "center";
        ctx.fillText(String(v), x + bw / 2, y - 4);
        ctx.fillStyle = i === 7 ? "#0d7a6f" : "#635452";
        ctx.font = i === 7 ? '700 10px "Noto Sans TC",sans-serif' : '600 9.5px "Noto Sans TC",sans-serif';
        ctx.fillText(stages[i], x + bw / 2, gy + gh + 14);
      });
      ctx.textAlign = "left";
      const totalTracked = sum.srsLearning + sum.srsGrad;
      ctx.fillStyle = totalTracked ? "#0d7a6f" : "#635452";
      ctx.font = '700 10.5px "Noto Sans TC",sans-serif';
      ctx.fillText(totalTracked ? `已納入 ${totalTracked} 筆（單字 ${sum.vSrs.learning + sum.vSrs.grad}・文法 ${sum.gSrs.learning + sum.gSrs.grad}）` : "第一次答對即自動排入 1→30 天七次複習", 30, 369);

      rr(336, 156, 286, 228, 12); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#e3d8d0"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#c8102e"; ctx.font = '800 13px "Noto Sans TC",sans-serif'; ctx.fillText("📝 印尼語重點錯字本（優先複習）", 348, 179);
      if (!sum.wrongList.length) {
        ctx.fillStyle = "#0d7a6f"; ctx.font = '700 12px "Noto Sans TC",sans-serif'; ctx.fillText("太棒了！目前錯字本全清空 ✨", 348, 224);
      } else {
        sum.wrongList.slice(0, 7).forEach((w, i) => {
          const wy = 204 + i * 24;
          ctx.fillStyle = "#221818"; ctx.font = '700 11.5px "Plus Jakarta Sans","Noto Sans TC",sans-serif';
          const label = `${w.e} — ${J.short(w.m || "").slice(0, 10)}`;
          ctx.fillText(label, 348, wy);
          ctx.fillStyle = "#c8102e"; ctx.textAlign = "right"; ctx.fillText(`錯 ${w.c || 1}`, 610, wy); ctx.textAlign = "left";
        });
      }
      ctx.fillStyle = "#635452"; ctx.font = '600 10.5px "Noto Sans TC",sans-serif';
      ctx.fillText("🐟 魚堡印尼語長期目標結算圖卡 ・ 雲端同步 SRS・每月底自動結算成書", 20, 405);
    },
    reportDataUrl() {
      try { const cv = document.createElement("canvas"); this.renderReportCanvas(cv); return cv.toDataURL("image/jpeg", 0.76); } catch (e) { return ""; }
    },
    async sync(forceFeed = false, summary = "", includeReport = false) {
      if (!this.cfg.token || this.busy) return;
      this.busy = true; this.renderBar();
      const d = this.daily(), sum = this.monthlySummary();
      const sendImg = !!(forceFeed || includeReport || this.reached(d));
      const reportImg = sendImg ? this.reportDataUrl() : "";
      try {
        const res = await this.call({
          action: "sync",
          token: this.cfg.token,
          matchGroups: d.matchGroups || 0,
          matchPairs: d.matchPairs || 0,
          orderCount: d.orderCount || 0,
          orderCorrect: d.orderCorrect || 0,
          numCount: d.numCount || 0,
          numCorrect: d.numCorrect || 0,
          vocab: d.vocab || 0,
          vocabCorrect: d.vocabCorrect || 0,
          grammar: d.grammar || 0,
          grammarCorrect: d.grammarCorrect || 0,
          planWeeks: d.planWeeks || [],
          vocabReviewed: Math.max(d.vocab || 0, d.matchPairs || 0, (d.studiedWords || []).length),
          wrongCount: sum.wrongCount,
          wrongSample: sum.wrongSample,
          mastery: {
            vocabPct: sum.vocabPct, sentPct: sum.sentPct, dueReview: sum.dueReview, monthAcc: sum.monthAcc,
            srsLearning: sum.srsLearning, srsGrad: sum.srsGrad, gramDue: sum.gSrs.due, gramGrad: sum.gSrs.grad,
            vocabMastered: sum.vocabMastered, vocabLearning: sum.vocabLearning, vocabTotal: sum.vocabTotal, vocabMasteredPct: sum.vocabMasteredPct
          },
          cloud: this.exportCloud(),
          reportImg,
          summary,
          forceFeed: !!forceFeed
        });
        this.state = res;
        if (res.cloud) this.applyCloud(res.cloud);
        if (res.fedNow) fishToast(res.message || "🎉 已自動同步餵食、SRS 與月報圖到魚堡！");
        else if (forceFeed || includeReport) fishToast(res.message || "已同步印尼語紀錄、雲端 SRS 與月報圖 ✓");
      } catch (e) {
        if (forceFeed || includeReport) fishToast("同步失敗：" + e.message);
      } finally {
        this.busy = false; this.renderBar();
      }
    },
    track(kind, data = {}) {
      const { all, cur } = loadDaily();
      const wasReached = this.reached(cur);
      let instant = false;
      if (kind === "vocab") {
        cur.vocab = (cur.vocab || 0) + 1;
        if (data.ok) cur.vocabCorrect = (cur.vocabCorrect || 0) + 1;
      } else if (kind === "grammar") {
        cur.grammar = (cur.grammar || 0) + 1;
        if (data.ok) cur.grammarCorrect = (cur.grammarCorrect || 0) + 1;
      } else if (kind === "pair") {
        cur.matchPairs = (cur.matchPairs || 0) + 1;
      } else if (kind === "matchGroup") {
        cur.matchGroups = (cur.matchGroups || 0) + 1;
        instant = true;
      } else if (kind === "order") {
        cur.orderCount = (cur.orderCount || 0) + 1;
        if (data.ok) cur.orderCorrect = (cur.orderCorrect || 0) + 1;
      } else if (kind === "num" || kind === "listen") {
        cur.numCount = (cur.numCount || 0) + 1;
        if (data.ok) cur.numCorrect = (cur.numCorrect || 0) + 1;
      } else if (kind === "studyWord" && data.key) {
        cur.studiedWords = Array.isArray(cur.studiedWords) ? cur.studiedWords : [];
        if (!cur.studiedWords.includes(data.key)) {
          cur.studiedWords.push(data.key);
          if (cur.studiedWords.length > 500) cur.studiedWords = cur.studiedWords.slice(-500);
          cur.vocab = (cur.vocab || 0) + 1;
          cur.vocabCorrect = (cur.vocabCorrect || 0) + 1;
        }
      } else if (kind === "studyGrammar" && data.id) {
        cur.studiedGram = Array.isArray(cur.studiedGram) ? cur.studiedGram : [];
        if (!cur.studiedGram.includes(data.id)) {
          cur.studiedGram.push(data.id);
          if (cur.studiedGram.length > 200) cur.studiedGram = cur.studiedGram.slice(-200);
          cur.grammar = (cur.grammar || 0) + 1;
          cur.grammarCorrect = (cur.grammarCorrect || 0) + 1;
        }
      } else if (kind === "plan" && data.week) {
        cur.planWeeks = [...new Set([...(cur.planWeeks || []), String(data.week)])];
        instant = true;
      }
      saveDaily(all);
      this.renderBar();
      if (!this.cfg.token) return;
      const nowReached = this.reached(cur);
      if (instant || (!wasReached && nowReached)) {
        clearTimeout(this.timer);
        this.sync(false, "", nowReached || instant);
      } else {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.sync(false, "", false), 5000);
      }
    },
    finishStudy(summary) {
      if (!this.cfg.token) {
        fishToast("請先點「連結魚堡」貼上同步碼，即可背完自動餵魚！");
        this.openModal();
        return;
      }
      this.sync(true, summary || "", true);
    },
    mount(headerEl) {
      this.captureUrlToken();
      const bar = document.createElement("div");
      bar.className = "fish-bar";
      bar.setAttribute("aria-live", "polite");
      headerEl.insertAdjacentElement("afterend", bar);
      this.bar = bar;
      bar.addEventListener("click", e => {
        const b = e.target.closest("button[data-fa]");
        if (!b) return;
        const act = b.dataset.fa;
        if (act === "modal") this.openModal();
        else if (act === "sync") this.sync(true);
      });
      this.renderBar();
      if (this.cfg.token) this.refresh();
    },
    renderBar() {
      if (!this.bar) return;
      const d = this.daily(), tg = this.targets(), st = this.state;
      const pills = `<span class="fish-pills">
        <span class="fish-pill ${(d.matchGroups || 0) >= tg.dailyMatch ? "done" : ""}">連連看 ${d.matchGroups || 0}/${tg.dailyMatch} 組</span>
        <span class="fish-pill ${(d.vocab || 0) >= (tg.dailyVocab || 20) ? "done" : ""}">單字 ${d.vocab || 0}/${tg.dailyVocab || 20}</span>
        <span class="fish-pill ${(d.grammar || 0) >= (tg.dailyGrammar || 10) ? "done" : ""}">文法 ${d.grammar || 0}/${tg.dailyGrammar || 10}</span>
        <span class="fish-pill ${(d.orderCount || 0) >= tg.dailyOrder ? "done" : ""}">排序 ${d.orderCount || 0}/${tg.dailyOrder}</span>
        <span class="fish-pill ${(d.numCount || 0) >= tg.dailyNum ? "done" : ""}">聽力 ${d.numCount || 0}/${tg.dailyNum}</span>
      </span>`;
      if (!this.cfg.token) {
        this.bar.className = "fish-bar";
        this.bar.innerHTML = `<span class="fish-brand">🐟 魚堡同步</span>${pills}
          <span class="fish-acts"><button type="button" class="btn sm p" data-fa="modal">連結魚堡</button><a class="btn sm" href="${FISH_APP}" target="_blank" rel="noopener">開啟魚堡</a></span>`;
        return;
      }
      const fed = st && st.fedToday;
      const gName = st && st.goal ? (st.goal.fishName || st.goal.title) : "印尼堡";
      const statusTxt = this.busy ? "同步中…" : (st && st.error) ? "⚠️ 連線異常" : fed ? "✓ 今日已自動餵魚" : (this.reached(d) ? "🎯 已達標" : "☁️ 雲端已連線");
      this.bar.className = "fish-bar " + (fed ? "fed" : "on");
      this.bar.innerHTML = `<span class="fish-brand">🐟 ${J.esc(gName)} <span class="tag">${statusTxt}</span></span>${pills}
        <span class="fish-acts"><button type="button" class="btn sm p" data-fa="sync" ${this.busy ? "disabled" : ""}>立即同步</button><button type="button" class="btn sm" data-fa="modal">設定</button><a class="btn sm" href="${FISH_APP}" target="_blank" rel="noopener">回魚堡</a></span>`;
    },
    openModal() {
      let ov = document.querySelector(".fish-modal");
      if (ov) ov.remove();
      const st = this.state, sum = this.monthlySummary();
      ov = document.createElement("div");
      ov.className = "fish-modal";
      ov.innerHTML = `<div class="fish-sheet" role="dialog" aria-modal="true" aria-label="魚堡同步設定">
        <h3>🐟 連結魚堡（印尼堡自動同步）</h3>
        <p>貼上在 <b>魚堡 App → 印尼語學習站連動</b> 複製的「同步碼」，之後在這裡練單字、文法、連連看、排序或數字聽力達標時，會自動跨裝置同步 <b>七次 SRS、錯字本、16 週計畫</b> 與月報圖到魚堡！</p>
        <p style="font-size:13px;background:var(--bg);padding:8px 10px;border-radius:10px">本月答對率 <b>${sum.monthAcc}%</b>・掌握單字量 <b>${sum.vocabMastered}/${sum.vocabTotal}</b> 字（7次精熟 ${sum.vocabMasteredPct}%）<br>單字複習中 <b>${sum.vocabLearning}</b>・文法精熟 <b>${sum.gSrs.grad}</b>・錯字本 <b>${sum.wrongCount}</b> 字</p>
        ${st && st.goal ? `<p style="color:var(--ok);font-weight:600">目前綁定：${J.esc(st.goal.title)}（已餵 ${st.goal.passCount}/${st.goal.total} 次・🐚 ${st.shells || 0}）</p>` : ""}
        ${st && st.error ? `<p style="color:var(--bad);font-weight:600">${J.esc(st.error)}</p>` : ""}
        <input type="text" id="fish-tok-in" value="${J.esc(this.cfg.token || "")}" placeholder="貼上印尼語同步碼（indo_...）" autocomplete="off">
        <div class="btns">
          <button type="button" class="btn p" id="fish-tok-save">儲存並連線</button>
          ${this.cfg.token ? `<button type="button" class="btn" id="fish-rep-sync">📊 傳送月報圖</button>` : ""}
          <button type="button" class="btn" id="fish-rep-dl">📥 下載月報圖</button>
          ${this.cfg.token ? `<button type="button" class="btn" id="fish-tok-clear">解除連結</button>` : ""}
          <a class="btn" href="${FISH_APP}" target="_blank" rel="noopener">打開魚堡</a>
          <button type="button" class="btn" id="fish-tok-close">關閉</button>
        </div>
      </div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) ov.remove(); });
      ov.querySelector("#fish-tok-close").onclick = () => ov.remove();
      const rs = ov.querySelector("#fish-rep-sync");
      if (rs) rs.onclick = () => { this.sync(true, "", true); ov.remove(); };
      const rd = ov.querySelector("#fish-rep-dl");
      if (rd) rd.onclick = () => { const cv = document.createElement("canvas"); this.renderReportCanvas(cv); const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = `indonesian-report-${sum.ym}.png`; a.click(); };
      ov.querySelector("#fish-tok-save").onclick = async () => {
        const tok = ov.querySelector("#fish-tok-in").value.trim();
        if (!tok || tok.length < 10) { fishToast("請貼上完整的魚堡同步碼"); return; }
        this.cfg.token = tok; J.save(FK_CFG, this.cfg);
        await this.refresh();
        if (this.state && !this.state.error) { fishToast("🐟 成功連結魚堡！"); ov.remove(); }
        else fishToast("連線失敗：" + ((this.state && this.state.error) || "請檢查同步碼"));
      };
      const clr = ov.querySelector("#fish-tok-clear");
      if (clr) clr.onclick = () => { this.cfg.token = ""; this.state = null; J.save(FK_CFG, this.cfg); this.renderBar(); fishToast("已解除魚堡連結"); ov.remove(); };
    }
  });
})();
