// Easter egg: "Ship It" — dodge bugs, collect commits. Konami code or `play` in the terminal.
(function () {
  const PF = (window.PF = window.PF || {});
  let running = false;
  PF.game = function () {
    if (running) return; running = true;
    const wrap = document.createElement("div"); wrap.id = "game";
    wrap.innerHTML = '<canvas></canvas><div class="ghud"><span>SHIP IT</span><span id="gScore">0 COMMITS</span><span id="gLives">♥♥♥</span><button id="gX" aria-label="Close game">ESC ✕</button></div><div class="gmsg" id="gMsg"></div>';
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = "hidden";
    const cv = wrap.querySelector("canvas"), x = cv.getContext("2d"), msg = wrap.querySelector("#gMsg");
    const DPR = Math.min(2, devicePixelRatio || 1);
    let W, H, lanes, laneW, roadX;
    const size = () => { W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; laneW = Math.min(140 * DPR, W / 4.2); lanes = 3; roadX = W / 2 - (laneW * lanes) / 2; };
    size(); addEventListener("resize", size);

    let car, things, score, lives, speed, t, over, last, spawnT, inv, raf, steer = 0;
    const reset = () => { car = { lane: 1, x: 1 }; things = []; score = 0; lives = 3; speed = 380; t = 0; over = false; spawnT = 0; inv = 0; msg.innerHTML = ""; hud(); };
    const hud = () => { wrap.querySelector("#gScore").textContent = `${score} COMMITS`; wrap.querySelector("#gLives").textContent = "♥".repeat(lives) + "♡".repeat(3 - lives); };
    const laneX = (l) => roadX + laneW * (l + 0.5);

    const key = (e) => {
      if (e.key === "Escape") return close();
      if (over && (e.key === "r" || e.key === "R" || e.key === "Enter")) return reset();
      if (["ArrowLeft", "a", "A"].includes(e.key)) car.lane = Math.max(0, car.lane - 1);
      if (["ArrowRight", "d", "D"].includes(e.key)) car.lane = Math.min(lanes - 1, car.lane + 1);
      e.preventDefault(); e.stopPropagation();
    };
    addEventListener("keydown", key, true);
    let tx0 = null;
    cv.addEventListener("pointerdown", (e) => { tx0 = e.clientX; if (over) reset(); });
    cv.addEventListener("pointerup", (e) => { if (tx0 === null) return; const d = e.clientX - tx0; if (Math.abs(d) > 20) car.lane = Math.max(0, Math.min(lanes - 1, car.lane + Math.sign(d))); else car.lane = e.clientX * DPR < laneX(car.lane) ? Math.max(0, car.lane - 1) : Math.min(lanes - 1, car.lane + 1); tx0 = null; });
    wrap.querySelector("#gX").addEventListener("click", () => close());

    function close() {
      cancelAnimationFrame(raf); removeEventListener("keydown", key, true); removeEventListener("resize", size);
      wrap.remove(); document.documentElement.style.overflow = ""; running = false;
    }

    function spawn() {
      const bug = Math.random() < 0.62, lane = Math.floor(Math.random() * lanes);
      const labels = ["BUG", "NULL", "CORS", "MERGE CONFLICT", "404", "FLAKY TEST"];
      things.push({ lane, y: -60 * DPR, bug, label: bug ? labels[Math.floor(Math.random() * labels.length)] : "+1" });
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!over) {
        t += dt; speed += dt * 9; spawnT -= dt; inv = Math.max(0, inv - dt);
        if (spawnT <= 0) { spawn(); spawnT = Math.max(0.32, 0.9 - t * 0.012); }
        car.x += (car.lane - car.x) * Math.min(1, dt * 14);
        const cy = H - 120 * DPR;
        things.forEach((o) => { o.y += speed * DPR * dt; });
        things = things.filter((o) => {
          if (o.y > H + 80 * DPR) return false;
          const hit = Math.abs(o.lane - car.x) < 0.45 && Math.abs(o.y - cy) < 46 * DPR;
          if (!hit) return true;
          if (o.bug) { if (inv > 0) return true; lives--; inv = 1.2; PF.sound && PF.sound.light(); if (lives <= 0) { over = true; msg.innerHTML = `<b>BUILD FAILED</b><br>${score} commits shipped<br><small>R or tap to retry · ESC to quit</small>`; } }
          else { score++; PF.sound && PF.sound.tick(); }
          hud(); return false;
        });
      }
      draw(now / 1000);
      raf = requestAnimationFrame(frame);
    }

    function draw(time) {
      x.fillStyle = "#07080a"; x.fillRect(0, 0, W, H);
      // road with scrolling dashes and kerbs
      x.fillStyle = "#0e1013"; x.fillRect(roadX, 0, laneW * lanes, H);
      const off = (time * speed * DPR) % (60 * DPR);
      x.fillStyle = "rgba(255,255,255,.18)";
      for (let l = 1; l < lanes; l++) for (let y = -60 * DPR + off; y < H; y += 60 * DPR) x.fillRect(roadX + laneW * l - 2 * DPR, y, 4 * DPR, 28 * DPR);
      for (let y = -40 * DPR + off; y < H; y += 40 * DPR) { const k = Math.floor((y - off) / (40 * DPR)) % 2 === 0; x.fillStyle = k ? "#00d7c3" : "#fff"; x.fillRect(roadX - 10 * DPR, y, 10 * DPR, 20 * DPR); x.fillRect(roadX + laneW * lanes, y, 10 * DPR, 20 * DPR); }
      // obstacles and commits
      x.textAlign = "center"; x.textBaseline = "middle";
      things.forEach((o) => {
        const cx = laneX(o.lane);
        if (o.bug) { x.fillStyle = "#ff2a3a"; x.shadowColor = "#ff2a3a"; x.shadowBlur = 16 * DPR; x.fillRect(cx - 44 * DPR, o.y - 20 * DPR, 88 * DPR, 40 * DPR); x.shadowBlur = 0; x.fillStyle = "#07080a"; x.font = `700 ${o.label.length > 8 ? 9 : 13}px "JetBrains Mono"`.replace(/(\d+)px/, (m, n) => n * DPR + "px"); x.fillText(o.label, cx, o.y); }
        else { x.fillStyle = "#00d7c3"; x.shadowColor = "#00d7c3"; x.shadowBlur = 18 * DPR; x.beginPath(); x.arc(cx, o.y, 14 * DPR, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0; }
      });
      // the car
      const cx = roadX + laneW * (car.x + 0.5), cy = H - 120 * DPR, s = DPR;
      if (!(inv > 0 && Math.floor(time * 12) % 2)) {
        x.save(); x.translate(cx, cy);
        x.fillStyle = "#00d7c3"; x.fillRect(-30 * s, -44 * s, 60 * s, 8 * s); x.fillRect(-26 * s, 34 * s, 52 * s, 10 * s); // wings
        x.fillStyle = "#e9ecef"; x.fillRect(-9 * s, -46 * s, 18 * s, 90 * s); // body
        x.fillStyle = "#07080a"; x.fillRect(-6 * s, -6 * s, 12 * s, 16 * s); // cockpit
        x.fillStyle = "#1b1e22"; [[-24, -30], [16, -30], [-26, 18], [16, 18]].forEach(([a, b]) => x.fillRect(a * s, b * s, 10 * s, 20 * s)); // wheels
        x.restore();
      }
    }
    reset(); raf = requestAnimationFrame(frame);
  };
})();
