/**
 * app.js — CricketX Esports Logic
 * 1. Accurate Cricket Over-Ball NRR & Qualify Margin Simulator
 * 2. 120 FPS Pro Sensitivity + HyperCast Keymap Exporter + VSync Hz Benchmark
 * 3. Canvas HD Highlight Card & Meme Generator
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);

  function toast(msg) {
    const el = $("toast-bar");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), 3200);
  }
  function setProgress(pct, title, sub, stage = 1) {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    if (title) $("loader-title").textContent = title;
    if (sub) $("loader-sub").textContent = sub;
    $("loader-pct").textContent = `${p}%`;
    $("loader-bar").style.width = `${p}%`;
    const ring = $("loader-ring-prog");
    if (ring) ring.style.strokeDashoffset = String(377 - (377 * p) / 100);
    ["st-0", "st-1", "st-2"].forEach((id, idx) => $(id)?.classList.toggle("on", idx <= stage));
  }
  function showLoader(title, sub, pct = 0, stage = 0) {
    setProgress(pct, title, sub, stage);
    $("loader-overlay").classList.remove("hidden");
    $("btn-loader-cancel").onclick = () => { hideLoader(); toast("Cancelled."); };
  }
  function hideLoader() { $("loader-overlay").classList.add("hidden"); }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const t = btn.dataset.tab;
      document.querySelectorAll(".studio-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `panel-${t}`));
      if (t === "cards") renderCardCanvas();
    };
  });

  // ── 1. Cricket Over Notation & NRR Math ─────────────────────────────────────
  function parseOvers(str) {
    const raw = String(str || "0").trim();
    const parts = raw.split(".");
    const whole = Math.max(0, parseInt(parts[0] || "0", 10) || 0);
    const balls = Math.min(5, Math.max(0, parseInt((parts[1] || "0")[0] || "0", 10) || 0));
    return whole + balls / 6;
  }
  function decOversToStr(dec) {
    const totalBalls = Math.max(0, Math.floor(dec * 6 + 1e-6));
    return `${Math.floor(totalBalls / 6)}.${totalBalls % 6}`;
  }

  function calcNRR() {
    const rs = Math.max(0, Number($("nrr-rs").value) || 0);
    const of = Math.max(0.166, parseOvers($("nrr-of").value));
    const rc = Math.max(0, Number($("nrr-rc").value) || 0);
    const ob = Math.max(0.166, parseOvers($("nrr-ob").value));

    const rrFor = rs / of;
    const rrAg = rc / ob;
    const nrr = rrFor - rrAg;

    $("out-rr-for").textContent = rrFor.toFixed(3);
    $("out-rr-ag").textContent = rrAg.toFixed(3);
    $("out-nrr").textContent = (nrr >= 0 ? "+" : "") + nrr.toFixed(3);
    return { rs, of, rc, ob, nrr };
  }
  ["nrr-rs", "nrr-of", "nrr-rc", "nrr-ob"].forEach((id) => $(id).oninput = calcNRR);

  $("btn-sim-run").onclick = () => {
    const cur = calcNRR();
    const rival = Number($("sim-rival-nrr").value) || 0;
    const target = Math.max(1, Number($("sim-target").value) || 176);
    const maxOv = Math.max(1, Number($("sim-max-ov").value) || 20);

    showLoader("Simulating NRR Target Chase", "Solving exact ball-by-ball NRR inequality...", 15, 0);
    setTimeout(() => setProgress(62, "Evaluating Ball Thresholds", `Comparing against rival NRR +${rival.toFixed(3)}...`, 1), 150);
    setTimeout(() => {
      const newRc = cur.rc + (target - 1);
      const newOb = cur.ob + maxOv;
      const newAg = newRc / newOb;
      // Want (cur.rs + target) / (cur.of + chaseOv) - newAg >= rival
      const reqForRate = rival + newAg;
      const newRs = cur.rs + target;
      const maxTotalOvFor = newRs / Math.max(0.1, reqForRate);
      const chaseOvAllowed = maxTotalOvFor - cur.of;

      let msg = "";
      if (chaseOvAllowed >= maxOv) {
        msg = `Safe! Simply win within ${maxOv}.0 overs — NRR passes +${rival.toFixed(3)}.`;
      } else if (chaseOvAllowed < 1) {
        msg = `Even a 1.0-over chase falls short; restrict opponent lower or boost score heavily.`;
      } else {
        msg = `Win & Chase ${target} in <= ${decOversToStr(chaseOvAllowed)} overs to beat NRR +${rival.toFixed(3)}!`;
      }
      $("out-sim-verdict").textContent = msg;
      setProgress(100, "Verdict Ready", "Scenario solved cleanly!", 2);
      hideLoader();
      toast("Qualification chase target calculated!");
    }, 320);
  };

  // ── 2. 120 FPS Pro Sensitivity & Keymapper + VSync Hz Bench ───────────────────
  const PRESETS = {
    bgmi: { camFree: 118, redDot: 62, x2: 38, x3: 27, x4: 20, gyro3: 265, gyroRed: 340 },
    ff: { camFree: 96, redDot: 92, x2: 84, x4: 72, sniper: 54, dpi: 440 },
    codm: { camFree: 95, redDot: 88, x2: 66, x4: 48, gyroAds: 135, fov: 75 }
  };

  function renderSens() {
    const g = $("es-game").value;
    const mult = (Number($("es-boost").value) || 100) / 100;
    const base = PRESETS[g] || PRESETS.bgmi;
    const grid = $("es-out-grid");
    grid.innerHTML = "";
    const scaled = {};
    Object.entries(base).forEach(([k, v]) => {
      const val = k === "dpi" || k === "fov" ? v : Math.min(400, Math.round(v * mult));
      scaled[k] = val;
      const box = document.createElement("div");
      box.className = "metric-box";
      box.innerHTML = `<div class="metric-label">${k.toUpperCase()}</div><div class="metric-val cyan">${val}%</div>`;
      if (k === "dpi" || k === "fov") box.querySelector(".metric-val").textContent = String(val);
      grid.appendChild(box);
    });
    return scaled;
  }
  ["es-game", "es-grip", "es-boost"].forEach((id) => $(id).oninput = renderSens);

  $("btn-es-copy").onclick = () => {
    const s = renderSens();
    const txt = `CricketX 120FPS (${$("es-game").value.toUpperCase()} / ${$("es-grip").value}): ` + JSON.stringify(s);
    navigator.clipboard?.writeText(txt);
    toast("Pro 120 FPS sensitivity copied!");
  };
  $("btn-es-json").onclick = () => {
    const cfg = {
      profile: `CricketX-${$("es-game").value}-120fps`,
      grip: $("es-grip").value,
      sensitivity: renderSens(),
      hypercast_keymap: {
        move_pad: { key: "WASD", cx: 0.16, cy: 0.72, radius: 0.09 },
        fire: { key: "MouseLeft", x: 0.86, y: 0.75 },
        aim_scope: { key: "MouseRight", x: 0.91, y: 0.56 },
        jump: { key: "Space", x: 0.92, y: 0.68 },
        reload: { key: "R", x: 0.74, y: 0.86 }
      }
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" }));
    a.download = `cricketx-${$("es-game").value}-keymap.json`;
    a.click();
    toast("Downloaded Keymapper JSON!");
  };

  $("btn-fps-bench").onclick = () => {
    showLoader("Measuring VSync Display Hz", "Sampling 60 animation frames...", 5, 1);
    const diffs = [];
    let last = performance.now();
    let count = 0;
    const step = (now) => {
      const dt = now - last;
      if (dt > 1 && dt < 100) diffs.push(dt);
      last = now;
      count++;
      setProgress(Math.min(98, Math.round((count / 60) * 100)), "Sampling Display Refresh", `Frame ${count}/60...`, 1);
      if (count < 60) {
        requestAnimationFrame(step);
      } else {
        const avgMs = diffs.reduce((a, b) => a + b, 0) / Math.max(1, diffs.length);
        const hz = Math.round(1000 / avgMs);
        const variance = Math.max(...diffs) - Math.min(...diffs);
        const stab = Math.max(50, Math.min(100, Math.round(100 - variance * 1.4)));
        $("fps-hz").textContent = `${hz} Hz`;
        $("fps-ms").textContent = `${avgMs.toFixed(1)} ms`;
        $("fps-stab").textContent = `${stab}%`;
        setProgress(100, "Benchmark Done", `${hz} Hz Display Confirmed`, 2);
        hideLoader();
        toast(`Display Refresh Measured: ${hz} Hz!`);
      }
    };
    requestAnimationFrame(step);
  };

  // ── 3. Highlight Card & Meme Studio ─────────────────────────────────────────
  let uploadedBgImg = null;
  $("mc-file").onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => { uploadedBgImg = img; renderCardCanvas(); toast("Custom photo loaded onto card!"); };
    img.src = URL.createObjectURL(f);
  };

  function renderCardCanvas() {
    const c = $("cx-card-canvas");
    const x = c.getContext("2d");
    const w = c.width, h = c.height;

    if (uploadedBgImg) {
      x.drawImage(uploadedBgImg, 0, 0, w, h);
      x.fillStyle = "rgba(5, 8, 17, 0.42)";
      x.fillRect(0, 0, w, h);
    } else {
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#1f0711");
      g.addColorStop(0.5, "#0f172a");
      g.addColorStop(1, "#082f49");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(244,63,94,0.35)";
      x.lineWidth = 3;
      x.strokeRect(24, 24, w - 48, h - 48);
    }

    const badge = $("mc-badge").value.trim();
    if (badge) {
      x.fillStyle = "#f43f5e";
      x.fillRect(42, 42, Math.min(340, badge.length * 14 + 34), 40);
      x.fillStyle = "#ffffff";
      x.font = "800 18px system-ui, sans-serif";
      x.textAlign = "left";
      x.fillText(badge.toUpperCase(), 58, 68);
    }

    const drawOutlined = (txt, yPos, sz) => {
      x.font = `900 ${sz}px system-ui, sans-serif`;
      x.textAlign = "center";
      x.lineWidth = 8;
      x.strokeStyle = "#030712";
      x.strokeText(txt, w / 2, yPos);
      x.fillStyle = "#ffffff";
      x.fillText(txt, w / 2, yPos);
    };
    drawOutlined(($("mc-top").value || "").toUpperCase(), 145, 48);
    drawOutlined(($("mc-bot").value || "").toUpperCase(), h - 62, 42);
  }

  ["mc-top", "mc-bot", "mc-badge"].forEach((id) => $(id).oninput = renderCardCanvas);
  $("btn-mc-render").onclick = renderCardCanvas;
  $("btn-mc-export").onclick = () => {
    showLoader("Rendering HD Card PNG", "Compositing typography & frame buffers...", 35, 1);
    setTimeout(() => {
      renderCardCanvas();
      setProgress(100, "Export Ready", "Downloading 960x540 PNG...", 2);
      hideLoader();
      $("cx-card-canvas").toBlob((b) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = "cricketx-highlight-card.png";
        a.click();
        toast("Downloaded cricketx-highlight-card.png!");
      }, "image/png");
    }, 220);
  };

  calcNRR();
  renderSens();
  renderCardCanvas();
})();
