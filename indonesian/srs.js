/* 七次間隔複習（各語言學習站共用）
 *
 * - 第一次答對 ＝ 背過：從那天起排 7 次複習，間隔 1/2/3/7/14/21/30 天（相對背過當天）。
 * - 到期的字才算數：答對 → 完成這一輪，排下一輪；答錯 → 這次不算、隔天再考（輪數不變）。
 * - 還沒到期時再練到（例如同一天又出現）不影響排程。
 * - 完成第 7 次 → 畢業，歸入「溫故知新」：不再主動跳出，只在自己點進去時出現，作答也不再改排程。
 *
 * 用法：const S = SRS.create("indo");  S.record(key, ok, {e, m, l});  S.dueKeys();  S.gradKeys();
 */
(function (g) {
  "use strict";
  const STEPS = [1, 2, 3, 7, 14, 21, 30];
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5);

  function create(ns, opts) {
    const KEY = ns + ".srs.v1";
    const steps = (opts && opts.steps) || STEPS;
    const N = steps.length;
    const read = () => { try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : {}; } catch (e) { return {}; } };
    const write = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
    const listeners = [];
    const emit = (k, res) => listeners.forEach(f => { try { f(k, res); } catch (e) {} });

    const api = {
      STEPS: steps, TOTAL: N, today, addDays,
      all: read,
      get: k => read()[k] || null,
      isDue: (k, t) => { const s = read()[k]; return !!(s && !s.g && s.d <= (t || today())); },
      isGrad: k => !!(read()[k] || {}).g,
      record(k, ok, info) {
        if (!k) return null;
        const db = read(), t = today();
        let s = db[k];
        let res;
        if (!s) {
          if (!ok) return null;
          s = db[k] = { n: 0, L: t, d: addDays(t, steps[0]), x: 0, u: Date.now() };
          res = "learned";
        } else if (s.g) {
          s.u = Date.now();
          res = ok ? "old-ok" : "old-miss";
        } else if (s.d > t) {
          res = "early";
        } else if (!ok) {
          s.d = addDays(t, 1); s.x = (s.x || 0) + 1; s.u = Date.now(); res = "miss";
        } else {
          s.n++; s.x = 0; s.last = t; s.u = Date.now();
          if (s.n >= N) { s.g = t; delete s.d; res = "graduate"; }
          else { s.d = addDays(t, steps[s.n] - steps[s.n - 1]); res = "review"; }
        }
        if (info) s.i = info;
        write(db); emit(k, res);
        return res;
      },
      dueKeys(t) { t = t || today(); const db = read(); return Object.keys(db).filter(k => !db[k].g && db[k].d <= t).sort((a, b) => db[a].d < db[b].d ? -1 : db[a].d > db[b].d ? 1 : 0); },
      learningKeys() { const db = read(); return Object.keys(db).filter(k => !db[k].g); },
      gradKeys() { const db = read(); return Object.keys(db).filter(k => db[k].g).sort((a, b) => db[a].g < db[b].g ? 1 : -1); },
      counts(t) {
        t = t || today(); const db = read(); let due = 0, learning = 0, grad = 0, tomorrow = 0; const tm = addDays(t, 1);
        for (const k in db) { const s = db[k]; if (s.g) grad++; else { learning++; if (s.d <= t) due++; else if (s.d <= tm) tomorrow++; } }
        return { due, learning, grad, tomorrow };
      },
      label(k, t) {
        t = t || today(); const s = read()[k]; if (!s) return "";
        if (s.g) return "溫故知新";
        if (s.d <= t) return `今日複習 ${s.n + 1}/${N}` + (s.x ? `・連錯 ${s.x}` : "");
        const dd = daysBetween(t, s.d);
        return `複習 ${s.n}/${N}・${dd === 1 ? "明天" : s.d.slice(5).replace("-", "/")}`;
      },
      buckets() { const b = new Array(N + 1).fill(0), db = read(); for (const k in db) b[db[k].g ? N : db[k].n]++; return b; },
      onChange(f) { listeners.push(f); },
      restart(k) { const db = read(); if (!db[k]) return; const t = today(); db[k] = { n: 0, L: t, d: addDays(t, steps[0]), x: 0, u: Date.now(), i: db[k].i }; write(db); emit(k, "restart"); },
      exportCompact() {
        const db = read(), out = {};
        for (const k in db) {
          const s = db[k]; if (!s || typeof s !== "object") continue;
          const e = { n: Number(s.n) || 0, L: s.L || "", x: Number(s.x) || 0, u: Number(s.u) || 0 };
          if (s.g) e.g = s.g; else if (s.d) e.d = s.d;
          if (s.last) e.last = s.last;
          out[k] = e;
        }
        return out;
      },
      mergeRemote(remote) {
        if (!remote || typeof remote !== "object") return false;
        const db = read();
        let changed = false;
        const pickBetter = (a, b) => {
          if (!a) return b;
          const au = Number(a.u) || 0, bu = Number(b.u) || 0;
          if (au && bu && au !== bu) return bu > au ? b : a;
          if (b.g && !a.g) return b;
          if (a.g && !b.g) return a;
          if ((Number(b.n) || 0) !== (Number(a.n) || 0)) return (Number(b.n) || 0) > (Number(a.n) || 0) ? b : a;
          if (String(b.last || "") !== String(a.last || "")) return String(b.last || "") > String(a.last || "") ? b : a;
          return String(b.d || "") > String(a.d || "") ? b : a;
        };
        for (const k in remote) {
          const r = remote[k]; if (!r || typeof r !== "object") continue;
          const cur = db[k];
          const win = pickBetter(cur, r);
          if (win === r) {
            const next = { n: Number(r.n) || 0, L: r.L || today(), x: Number(r.x) || 0, u: Number(r.u) || 0 };
            if (r.g) next.g = r.g; else next.d = r.d || addDays(next.L, steps[0]);
            if (r.last) next.last = r.last;
            if (cur && cur.i) next.i = cur.i;
            const prevJson = cur ? JSON.stringify({ n: cur.n, L: cur.L, d: cur.d, x: cur.x, g: cur.g, last: cur.last, u: cur.u }) : "";
            const nextJson = JSON.stringify({ n: next.n, L: next.L, d: next.d, x: next.x, g: next.g, last: next.last, u: next.u });
            if (prevJson !== nextJson) { db[k] = next; changed = true; }
          }
        }
        if (changed) { write(db); emit("*", "merge"); }
        return changed;
      }
    };
    return api;
  }
  g.SRS = { create, STEPS };
})(window);
