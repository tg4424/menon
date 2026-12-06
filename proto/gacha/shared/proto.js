// MENON 抽卡原型共用程式（2026-12-04，第十一波）
// 不依賴任何套件：動畫用 Web Animations API（只動 transform／opacity）＋一張全螢幕 canvas 畫粒子。
// 網址參數：n=1|10（單抽／十連）、best=3|4|5（這次最高星數）、frag=1（含角色碎片）、
//           motion=low（強制減少動態）、embed=1（嵌在總覽頁，隱藏小控制列）、seed=數字
"use strict";
const P = (() => {
  const qs = new URLSearchParams(location.search);
  const IMG = "../../../img/";
  const n = qs.get("n") === "10" ? 10 : 1;
  const best = Math.min(5, Math.max(3, Number(qs.get("best")) || 4));
  const frag = qs.get("frag") === "1";
  const embed = qs.get("embed") === "1";
  const seed0 = Number(qs.get("seed")) || 7;
  const reduced = qs.get("motion") === "low" || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (reduced) document.documentElement.classList.add("low");
  document.addEventListener("DOMContentLoaded", () => reduced && document.body.classList.add("low"));

  const STAR = ["#fff", "#b87333", "#9aa3ab", "#d4af37", "#f0a020", "#a070d8"];
  const FRAG = "#d2455a";
  // 遊戲裡真的有的牌（src/data/cards.json，獎勵池），數值取第一個效果
  const CARDS = {
    1: [["青銅長矛", "attack", "6"], ["牛皮盾", "defense", "6"], ["麵包與酒", "skill", "+5"]],
    2: [["長矛突刺", "attack", "9"], ["塔盾", "defense", "10"], ["戰嚎", "skill", "+2"]],
    3: [["野豬牙盔", "defense", "12"], ["重擊", "attack", "12"], ["盾牆", "defense", "14"], ["夢之門", "skill", "3"]],
    4: [["神盾的回聲", "defense", "20"], ["英雄衝鋒", "attack", "16"], ["向海祈禱", "skill", "+10"]],
    5: [["他們口中的名字", "attack", "10×3"], ["宙斯的雷霆", "attack", "30"], ["不倒之牆", "defense", "34"]],
  };
  const COST = [0, 4, 6, 7, 9, 12];
  const TYPE = { attack: "攻擊", defense: "防禦", skill: "技能" };
  // 角色碎片卡池（另一個角色在做）：只能從碎片解鎖的三個角色
  const CHARS = [
    { id: "aivenna", name: "Aivenna", have: 3 },
    { id: "vempolas", name: "Vempolas", have: 6 },
    { id: "nightmare", name: "夢魘", have: 8 },
  ];
  const NEED = 10; // 示意：幾片解鎖，實際數字等角色卡池那邊定

  let s = seed0;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  function roll() {
    const mk = (star, kind = "card") => {
      if (kind === "frag") {
        const c = star >= 5 ? CHARS[2] : pick(CHARS.slice(0, 2));
        const add = star >= 5 ? 2 : 1;
        return { kind, star, char: c.id, name: c.name, add, have: Math.min(NEED, c.have + add), need: NEED };
      }
      const [name, type, val] = pick(CARDS[star]);
      return { kind, star, name, type, val, cost: COST[star], isNew: rnd() < (star >= 4 ? 0.8 : 0.35), dust: 0 };
    };
    if (n === 1) return [mk(best, frag ? "frag" : "card")];
    // 十連：一張最高星；5★ 那次再附一張 4★；3★ 保底 2～3 張；其他 1～2★
    const tiers = [best];
    if (best === 5) tiers.push(4);
    while (tiers.length < 4) tiers.push(3);
    while (tiers.length < 10) tiers.push(rnd() < 0.5 ? 1 : 2);
    for (let i = tiers.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [tiers[i], tiers[j]] = [tiers[j], tiers[i]];
    }
    let fragLeft = frag ? 2 : 0;
    const list = tiers.map((t) => {
      if (fragLeft && (t === best || (t === 3 && fragLeft === 1 && best !== 3))) {
        fragLeft--;
        return mk(t, "frag");
      }
      const c = mk(t);
      if (!c.isNew && t <= 3 && rnd() < 0.5) c.dust = [0, 2, 3, 5][t];
      return c;
    });
    return list;
  }

  // ---------- 卡面 ----------
  function el(tag, cls, text, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function face(it) {
    const f = el("div", "pc-face s" + it.star + (it.kind === "frag" ? " frag" : " t-" + it.type));
    f.style.setProperty("--sc", it.kind === "frag" ? FRAG : STAR[it.star]);
    if (it.kind === "frag") {
      const sh = el("div", "pc-shard", null, f);
      sh.style.backgroundImage = `url(${IMG}${it.char}.webp)`;
      el("div", "pc-ftag", "碎片 +" + it.add, f);
      el("div", "pc-fname", it.name, f);
      const bar = el("div", "pc-fbar", null, f);
      el("i", "", null, bar).style.width = (it.have / it.need) * 100 + "%";
      el("div", "pc-fcount", `${it.have} / ${it.need}`, f);
    } else {
      el("div", "pc-stars", "★".repeat(it.star), f);
      el("div", "pc-cost", String(it.cost), f);
      el("div", "pc-name", it.name, f);
      el("div", "pc-val", it.val, f);
      el("div", "pc-type", TYPE[it.type], f);
    }
    const fr = el("img", "pc-frame", null, f);
    fr.alt = "";
    fr.decoding = "async";
    fr.src = IMG + "frame_s" + Math.max(it.star, it.kind === "frag" ? 4 : 1) + ".webp";
    if (it.star >= 5) el("div", "pc-opal", null, f);
    return f;
  }
  function back() {
    const b = el("div", "pc-back");
    b.style.backgroundImage = `url(${IMG}card_back.webp)`;
    return b;
  }
  const color = (it) => (it.kind === "frag" ? FRAG : STAR[it.star]);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  // ---------- 動畫小工具 ----------
  const speed = reduced ? 0.25 : 1;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms * speed));
  // WAAPI：完成後把最後一格留下來（fill:forwards），回傳 Promise
  function anim(e, kf, o = {}) {
    const opt = Object.assign({ duration: 400, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }, o);
    opt.duration *= speed;
    if (opt.delay) opt.delay *= speed;
    const a = e.animate(kf, opt);
    return a.finished.catch(() => {});
  }

  // ---------- 粒子層：一張 canvas，沒有粒子時停掉 RAF ----------
  const fx = (() => {
    let cv, c, w, h, dpr, running = false;
    const parts = [], rings = [];
    function ensure() {
      if (cv) return;
      cv = el("canvas", "pc-fx", null, document.body);
      c = cv.getContext("2d");
      size();
      addEventListener("resize", size);
    }
    function size() {
      dpr = Math.min(reduced ? 1 : 1.5, devicePixelRatio || 1);
      w = innerWidth;
      h = innerHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
    }
    let last = 0;
    function frame(t) {
      const dt = Math.max(0, Math.min(3, (t - last) / 16.7 || 1));
      last = t;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt / r.life;
        if (r.t >= 1) { rings.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - r.t, 3);
        c.strokeStyle = `rgba(${r.c[0]},${r.c[1]},${r.c[2]},${(1 - r.t) * 0.85})`;
        c.lineWidth = r.wd * (1 - r.t) + 0.5;
        c.beginPath();
        c.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, 7);
        c.stroke();
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.l += dt;
        if (p.l > p.m) { parts.splice(i, 1); continue; }
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const k = 1 - p.l / p.m;
        c.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${Math.min(1, k * 1.4)})`;
        if (p.star) {
          // 小十字星（比圓點更像遊戲裡的星光）
          const r = p.s * (0.6 + k);
          c.beginPath();
          c.moveTo(p.x, p.y - r * 2); c.lineTo(p.x + r * 0.45, p.y); c.lineTo(p.x, p.y + r * 2); c.lineTo(p.x - r * 0.45, p.y);
          c.moveTo(p.x - r * 2, p.y); c.lineTo(p.x, p.y + r * 0.45); c.lineTo(p.x + r * 2, p.y); c.lineTo(p.x, p.y - r * 0.45);
          c.fill();
        } else {
          c.beginPath(); c.arc(p.x, p.y, p.s * k + 0.3, 0, 7); c.fill();
        }
      }
      if (parts.length || rings.length) requestAnimationFrame(frame);
      else { running = false; c.clearRect(0, 0, w, h); }
    }
    function kick() {
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    }
    return {
      burst(x, y, o = {}) {
        if (reduced) return;
        ensure();
        const cols = [].concat(o.color || "#fff6dc").map(rgb);
        const cnt = o.count || 24;
        for (let i = 0; i < cnt; i++) {
          const a = o.dir != null ? o.dir + (Math.random() - 0.5) * (o.spread || 1) : Math.random() * 6.283;
          const v = (o.speed || 4) * (0.35 + Math.random() * 0.8);
          parts.push({ x: x + (Math.random() - 0.5) * (o.jitter || 0), y: y + (Math.random() - 0.5) * (o.jitter || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 0.06, drag: o.drag || 0.965, l: 0, m: (o.life || 50) * (0.6 + Math.random() * 0.6), s: (o.size || 2) * (0.6 + Math.random() * 0.8), c: cols[i % cols.length], star: o.star !== false && Math.random() < 0.45 });
        }
        kick();
      },
      ring(x, y, o = {}) {
        if (reduced) return;
        ensure();
        rings.push({ x, y, r0: o.r0 || 10, r1: o.r1 || 160, wd: o.width || 6, life: o.life || 40, t: 0, c: rgb(o.color || "#fff6dc") });
        kick();
      },
    };
  })();

  // ---------- 音效（WebAudio，第一次手勢才建立） ----------
  let ac = null;
  function actx() {
    if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
    if (ac && ac.state === "suspended") ac.resume();
    return ac;
  }
  addEventListener("pointerdown", actx, { once: true, capture: true });
  const sfx = {
    tone(f, d = 0.4, type = "sine", v = 0.06, f2 = 0, delay = 0) {
      const a = ac; if (!a) return;
      const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05);
    },
    noise(d = 0.3, freq = 1200, v = 0.08, type = "bandpass") {
      const a = ac; if (!a) return;
      const len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; fl.type = type; fl.frequency.value = freq; g.gain.value = v;
      src.connect(fl).connect(g).connect(a.destination); src.start();
    },
    // 五聲音階往上走：每一步都比上一步亮
    step(i) { const sc = [523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760]; this.tone(sc[i % sc.length], 0.5, "triangle", 0.05, 0); },
    thump() { this.tone(110, 0.35, "sine", 0.18, 55); },
    reveal(star) {
      const ch = star >= 5 ? [523, 659, 784, 1046, 1318] : star >= 4 ? [523, 659, 784, 1046] : star >= 3 ? [587, 740, 880] : [660, 880];
      ch.forEach((f, i) => this.tone(f, 0.9, "triangle", 0.045, 0, i * 0.06));
    },
    paper() { this.noise(0.05, 2600 + Math.random() * 1600, 0.05, "highpass"); },
  };
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

  // ---------- 標題字（4★「井底有光」、5★「睡神醒了」：沿用遊戲 wc_label_4／5） ----------
  function label(it, count) {
    const top = it.star;
    if (top < 4) return Promise.resolve();
    const lb = el("div", "pc-label", null, document.body);
    lb.style.setProperty("--lc", color(it));
    el("b", "", it.kind === "frag" ? "有人在等你" : top >= 5 ? "睡神醒了" : "井底有光", lb);
    el("span", "", "★".repeat(top) + (count > 1 ? "  ×" + count : ""), lb);
    return anim(lb, [{ opacity: 0, transform: "translateY(14px)", letterSpacing: "0.6em" }, { opacity: 1, transform: "none", letterSpacing: "0.3em" }], { duration: 700 }).then(() => lb);
  }

  // ---------- 跳過、提示 ----------
  function skip(fn) {
    const b = el("button", "pc-skip", "跳過", document.body);
    b.type = "button";
    b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
    b.addEventListener("pointerdown", (e) => e.stopPropagation());
    return b;
  }
  function hint(text) {
    const h = el("div", "pc-hint", text, document.body);
    return { set: (t) => (h.textContent = t), hide: () => (h.style.opacity = 0), show: () => (h.style.opacity = 1), el: h };
  }

  // ---------- 結果總覽 ----------
  let sumShown = false;
  function summary(list) {
    if (sumShown) return;
    sumShown = true;
    document.querySelectorAll(".pc-skip,.pc-hint,.pc-label").forEach((e) => e.remove());
    const s = el("div", "pc-sum", null, document.body);
    el("h2", "", list.length > 1 ? "夢井回應了十次" : "夢井回應了", s);
    const g = el("div", "grid" + (list.length === 1 ? " one" : ""), null, s);
    list.forEach((it, i) => {
      const c = el("div", "cell s" + it.star, null, g);
      c.appendChild(face(it));
      if (it.kind === "frag") el("span", "tag new", `${it.name} ${it.have}/${it.need}`, c);
      else if (it.isNew) el("span", "tag new", "新", c);
      else if (it.dust) el("span", "tag", "✧ +" + it.dust, c);
      anim(c, [{ opacity: 0, transform: "translateY(10px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: i * 40 });
    });
    const cnt = el("div", "counts", null, s);
    for (let st = 5; st >= 1; st--) {
      const k = list.filter((x) => x.star === st && x.kind === "card").length;
      if (k) el("span", "", "★" + st + " ×" + k, cnt).style.color = STAR[st];
    }
    const fr = list.filter((x) => x.kind === "frag");
    if (fr.length) el("span", "", "角色碎片 ×" + fr.reduce((a, x) => a + x.add, 0), cnt).style.color = FRAG;
    const nw = list.filter((x) => x.isNew).length;
    if (nw) el("span", "", "新牌 " + nw, cnt).style.color = "#ffe9a8";
    const bt = el("div", "btns", null, s);
    const again = el("button", "pc-btn primary", n === 10 ? "再撈十次（✿ 90）" : "再撈（✿ 10）", bt);
    again.type = "button";
    again.addEventListener("click", () => {
      const q = new URLSearchParams(location.search);
      q.set("seed", String(seed0 + 1));
      location.search = q.toString();
    });
    if (!embed) {
      const ov = el("a", "pc-btn", "回到總覽", bt);
      ov.href = "../index.html";
      ov.style.textDecoration = "none";
      ov.style.textAlign = "center";
    }
    window.__done = true;
  }

  // ---------- 獨立打開時的小控制列 ----------
  function devbar() {
    if (embed) return;
    const d = el("div", "pc-dev", null, document.body);
    const link = (txt, key, val) => {
      const q = new URLSearchParams(location.search);
      const on = (q.get(key) || { n: "1", best: "4", frag: "0", motion: "" }[key]) === val;
      q.set(key, val);
      q.delete("seed");
      const a = el("a", on ? "on" : "", txt, d);
      a.href = "?" + q.toString();
      a.addEventListener("pointerdown", (e) => e.stopPropagation());
    };
    link("單抽", "n", "1"); link("十連", "n", "10");
    link("3★", "best", "3"); link("4★", "best", "4"); link("5★", "best", "5");
    link("卡牌", "frag", "0"); link("碎片", "frag", "1");
  }

  return { IMG, n, best, frag, embed, reduced, STAR, FRAG, roll, el, face, back, color, rgb, wait, anim, fx, sfx, buzz, label, skip, hint, summary, devbar };
})();
