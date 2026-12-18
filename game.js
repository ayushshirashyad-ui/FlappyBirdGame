(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayScore = document.getElementById("overlay-score");
  const overlayMeta = document.getElementById("overlay-meta");
  const overlaySub = document.getElementById("overlay-sub");
  const hintEl = document.getElementById("hint");
  const mode1pBtn = document.getElementById("mode-1p");
  const mode2pBtn = document.getElementById("mode-2p");

  const W = canvas.width;
  const H = canvas.height;
  const GROUND = 96;
  const PLAY_H = H - GROUND;

  const gravity = 0.42;
  const flapForce = -7.6;
  const maxFall = 11;
  const pipeW = 64;
  const gap = 148;
  const pipeSpeed = 2.55;
  const spawnEvery = 86;
  const RESTART_COOLDOWN_MS = 500;

  const PLAYER_CONFIGS = [
    {
      id: 0,
      label: "P1",
      name: "P1",
      yOffset2p: -28,
      body: "#f5d76e",
      wing: "#f7a541",
      beak: "#ef7d1a",
      badgeBg: "#f5d76e",
      badgeText: "#2d2a26",
    },
    {
      id: 1,
      label: "P2",
      name: "P2",
      yOffset2p: 28,
      body: "#ff6b6b",
      wing: "#d93848",
      beak: "#ffb703",
      badgeBg: "#ff6b6b",
      badgeText: "#ffffff",
    },
  ];

  let mode = "2p"; // "1p" | "2p"
  let birds = [];
  let pipes = [];
  let frame = 0;
  let best = Number(localStorage.getItem("flappy-best") || 0);
  let wins = [0, 0];
  let state = "ready"; // ready | playing | dead
  let deadAtTime = 0;
  let groundX = 0;
  let last = 0;

  function makeBirds() {
    const is2p = mode === "2p";
    const configs = is2p ? PLAYER_CONFIGS : [PLAYER_CONFIGS[0]];
    return configs.map((cfg) => {
      const baseY = PLAY_H / 2 + (is2p ? cfg.yOffset2p : 0);
      return {
        ...cfg,
        x: 96,
        y: baseY,
        baseY,
        w: 34,
        h: 24,
        vy: 0,
        rot: 0,
        alive: true,
        score: 0,
        diedAt: Infinity,
      };
    });
  }

  function updateHint() {
    if (mode === "2p") {
      hintEl.innerHTML =
        '<span class="p-tag p1-tag">P1</span>W / Space / Left tap &nbsp;·&nbsp; ' +
        '<span class="p-tag p2-tag">P2</span>↑ / Enter / Right tap';
    } else {
      hintEl.textContent = "Tap, click, or press Space / W / ↑";
    }
  }

  function showOverlay(title, sub, scoreText = "", metaText = "") {
    overlay.classList.remove("hidden");
    overlayTitle.textContent = title;
    overlaySub.textContent = sub;

    if (scoreText) {
      overlayScore.textContent = scoreText;
      overlayScore.classList.remove("hidden");
    } else {
      overlayScore.classList.add("hidden");
    }

    if (metaText) {
      overlayMeta.textContent = metaText;
      overlayMeta.classList.remove("hidden");
    } else {
      overlayMeta.classList.add("hidden");
    }
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function reset() {
    birds = makeBirds();
    pipes = [];
    frame = 0;
    groundX = 0;
    state = "ready";
    const sub = mode === "2p" ? "Either player flap to start" : "Flap to start";
    const meta =
      mode === "2p" && (wins[0] > 0 || wins[1] > 0)
        ? `Match Wins — P1: ${wins[0]}  ·  P2: ${wins[1]}`
        : "";
    showOverlay("Get Ready", sub, "", meta);
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    const is2p = mode === "2p";
    mode1pBtn.classList.toggle("active", !is2p);
    mode2pBtn.classList.toggle("active", is2p);
    mode1pBtn.setAttribute("aria-pressed", String(!is2p));
    mode2pBtn.setAttribute("aria-pressed", String(is2p));
    updateHint();
    reset();
  }

  function startRun() {
    birds = makeBirds();
    for (const b of birds) {
      b.vy = flapForce;
    }
    pipes = [];
    frame = 0;
    groundX = 0;
    state = "playing";
    hideOverlay();
  }

  function flap(playerIndex) {
    if (state === "ready") {
      startRun();
      return;
    }
    if (state === "dead") {
      if (performance.now() - deadAtTime >= RESTART_COOLDOWN_MS) {
        startRun();
      }
      return;
    }
    const bird = mode === "1p" ? birds[0] : birds[playerIndex];
    if (bird && bird.alive) {
      bird.vy = flapForce;
    }
  }

  function spawnPipe() {
    const minTop = 50;
    const maxTop = PLAY_H - gap - 70;
    const top = minTop + Math.random() * (maxTop - minTop);
    pipes.push({
      x: W + 10,
      top,
      passed: [false, false],
    });
  }

  function hitPipe(bird, p) {
    const inX = bird.x + bird.w > p.x && bird.x < p.x + pipeW;
    if (!inX) return false;
    const inTop = bird.y < p.top;
    const inBottom = bird.y + bird.h > p.top + gap;
    return inTop || inBottom;
  }

  function finishRun() {
    state = "dead";
    deadAtTime = performance.now();

    if (mode === "1p") {
      const score = birds[0].score;
      showOverlay("Game Over", "Flap to try again", `Score ${score}  ·  Best ${best}`);
      return;
    }

    const [p1, p2] = birds;
    let title = "It's a Tie!";
    if (p1.score > p2.score || (p1.score === p2.score && p1.diedAt > p2.diedAt)) {
      title = "P1 Wins!";
      wins[0] += 1;
    } else if (p2.score > p1.score || (p2.score === p1.score && p2.diedAt > p1.diedAt)) {
      title = "P2 Wins!";
      wins[1] += 1;
    }

    showOverlay(
      title,
      "Flap or press R for rematch",
      `P1: ${p1.score}  ·  P2: ${p2.score}`,
      `Wins — P1: ${wins[0]}  ·  P2: ${wins[1]}`
    );
  }

  function updateDeadBird(bird) {
    bird.vy = Math.min(bird.vy + gravity, maxFall);
    bird.y = Math.min(bird.y + bird.vy, PLAY_H - bird.h);
    bird.rot = Math.min(bird.rot + 0.08, 1.4);
  }

  function update() {
    if (state !== "dead") {
      groundX = (groundX - pipeSpeed) % 48;
    }

    if (state === "ready") {
      for (const b of birds) {
        b.y = b.baseY + Math.sin(frame / 10 + b.id * Math.PI) * 6;
        b.rot = 0;
      }
      frame += 1;
      return;
    }

    if (state === "dead") {
      for (const b of birds) {
        updateDeadBird(b);
      }
      frame += 1;
      return;
    }

    if (frame > 40 && frame % spawnEvery === 0) spawnPipe();

    for (const p of pipes) {
      p.x -= pipeSpeed;
    }

    for (const b of birds) {
      if (!b.alive) {
        updateDeadBird(b);
        continue;
      }

      b.vy = Math.min(b.vy + gravity, maxFall);
      b.y += b.vy;
      b.rot = Math.max(-0.45, Math.min(b.vy / 12, 1.15));

      for (const p of pipes) {
        if (!p.passed[b.id] && p.x + pipeW < b.x) {
          p.passed[b.id] = true;
          b.score += 1;
          if (mode === "1p" && b.score > best) {
            best = b.score;
            localStorage.setItem("flappy-best", String(best));
          }
        }
      }

      const hitGround = b.y + b.h >= PLAY_H;
      const hitCeil = b.y <= 0;
      if (hitGround || hitCeil || pipes.some((p) => hitPipe(b, p))) {
        b.alive = false;
        b.diedAt = frame;
        b.vy = Math.max(b.vy, 0);
        if (hitGround) b.y = PLAY_H - b.h;
        if (hitCeil) b.y = 0;
      }
    }

    pipes = pipes.filter((p) => p.x + pipeW > -20);

    if (birds.every((b) => !b.alive)) {
      finishRun();
    }

    frame += 1;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, PLAY_H);
    g.addColorStop(0, "#7ad4de");
    g.addColorStop(1, "#b8e9ef");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, PLAY_H);

    ctx.fillStyle = "rgba(255,255,255,0.88)";
    drawCloud(40, 70, 1);
    drawCloud(230, 110, 0.85);
    drawCloud(140, 40, 0.7);
  }

  function drawTouchZones() {
    if (mode !== "2p" || state !== "ready") return;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 24);
    ctx.lineTo(W / 2, PLAY_H - 16);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.font = "bold 13px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(45, 42, 38, 0.45)";
    ctx.fillText("LEFT TAP · P1", W / 4, PLAY_H - 18);
    ctx.fillText("RIGHT TAP · P2", (W * 3) / 4, PLAY_H - 18);
    ctx.restore();
  }

  function drawCloud(x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
    ctx.arc(x + 46 * s, y, 16 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPipes() {
    for (const p of pipes) {
      drawPipe(p.x, 0, pipeW, p.top, true);
      drawPipe(p.x, p.top + gap, pipeW, PLAY_H - (p.top + gap), false);
    }
  }

  function drawPipe(x, y, w, h, capDown) {
    ctx.fillStyle = "#73bf2e";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#5ea01f";
    ctx.fillRect(x + w - 14, y, 14, h);
    ctx.fillStyle = "#8fe03a";
    ctx.fillRect(x + 6, y, 8, h);

    const capH = 28;
    const capY = capDown ? y + h - capH : y;
    ctx.fillStyle = "#73bf2e";
    roundRect(x - 5, capY, w + 10, capH, 6);
    ctx.fill();
    ctx.fillStyle = "#4e8c16";
    ctx.fillRect(x - 5, capDown ? capY : capY + capH - 4, w + 10, 4);
  }

  function drawGround() {
    ctx.fillStyle = "#ded895";
    ctx.fillRect(0, PLAY_H, W, GROUND);
    ctx.fillStyle = "#5cbf2a";
    ctx.fillRect(0, PLAY_H, W, 18);

    ctx.fillStyle = "#73d13d";
    for (let i = -48; i < W + 48; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i + groundX, PLAY_H);
      ctx.lineTo(i + 12 + groundX, PLAY_H + 18);
      ctx.lineTo(i + 24 + groundX, PLAY_H);
      ctx.fill();
    }

    ctx.fillStyle = "#d1c37a";
    for (let i = -48; i < W + 48; i += 16) {
      ctx.fillRect(i + groundX * 0.6, PLAY_H + 36, 10, 6);
    }
  }

  function drawBird(bird, tagOffsetX) {
    ctx.save();
    if (!bird.alive) {
      ctx.globalAlpha = 0.65;
    }

    ctx.translate(bird.x + bird.w / 2, bird.y + bird.h / 2);
    ctx.rotate(bird.rot);

    ctx.fillStyle = bird.body;
    roundRect(-bird.w / 2, -bird.h / 2, bird.w, bird.h, 10);
    ctx.fill();
    ctx.strokeStyle = "#543847";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = bird.wing;
    roundRect(-bird.w / 2 + 2, 2, 16, 10, 4);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(8, -6, 7, 0, Math.PI * 2);
    ctx.fill();

    if (bird.alive) {
      ctx.fillStyle = "#2d2a26";
      ctx.beginPath();
      ctx.arc(11, -6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#2d2a26";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -9);
      ctx.lineTo(12, -3);
      ctx.moveTo(12, -9);
      ctx.lineTo(6, -3);
      ctx.stroke();
    }

    ctx.fillStyle = bird.beak;
    ctx.beginPath();
    ctx.moveTo(14, 1);
    ctx.lineTo(26, 5);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    if (mode === "2p") {
      ctx.save();
      if (!bird.alive) ctx.globalAlpha = 0.65;
      const tagW = 24;
      const tagH = 15;
      const tx = bird.x + bird.w / 2 - tagW / 2 + tagOffsetX;
      const ty = Math.max(4, bird.y - tagH - 6);
      ctx.fillStyle = bird.badgeBg;
      roundRect(tx, ty, tagW, tagH, 5);
      ctx.fill();
      ctx.strokeStyle = "#543847";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = bird.badgeText;
      ctx.font = "bold 10px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bird.label, tx + tagW / 2, ty + tagH / 2 + 0.5);
      ctx.restore();
    }
  }

  function drawBirds() {
    const closeTogether =
      mode === "2p" && birds.length === 2 && Math.abs(birds[0].y - birds[1].y) < 30;
    const sorted = [...birds].sort((a, b) => Number(a.alive) - Number(b.alive));
    for (const b of sorted) {
      const tagOffsetX = closeTogether ? (b.id === 0 ? -15 : 15) : 0;
      drawBird(b, tagOffsetX);
    }
  }

  function drawPlayerHudCard(bird, x, alignRight) {
    ctx.save();
    if (!bird.alive) ctx.globalAlpha = 0.6;

    const cardW = 104;
    const cardH = 44;
    const cardX = alignRight ? x - cardW : x;
    const cardY = 16;

    ctx.fillStyle = "rgba(45, 42, 38, 0.36)";
    roundRect(cardX, cardY, cardW, cardH, 12);
    ctx.fill();

    const pillW = 30;
    const pillH = 22;
    const pillX = cardX + 8;
    const pillY = cardY + (cardH - pillH) / 2;
    ctx.fillStyle = bird.badgeBg;
    roundRect(pillX, pillY, pillW, pillH, 7);
    ctx.fill();

    ctx.fillStyle = bird.badgeText;
    ctx.font = "bold 13px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bird.label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#543847";
    ctx.lineWidth = 4;
    ctx.font = "bold 26px Trebuchet MS, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const scoreX = cardX + cardW - 12;
    const scoreY = cardY + cardH / 2 + 1;
    ctx.strokeText(String(bird.score), scoreX, scoreY);
    ctx.fillText(String(bird.score), scoreX, scoreY);

    if (!bird.alive) {
      ctx.fillStyle = "#fff8e8";
      ctx.font = "bold 11px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("OUT", cardX + cardW / 2, cardY + cardH + 12);
    }

    ctx.restore();
  }

  function drawScore() {
    if (state !== "playing") return;

    if (mode === "1p") {
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#543847";
      ctx.lineWidth = 8;
      ctx.font = "bold 48px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.strokeText(String(birds[0].score), W / 2, 70);
      ctx.fillText(String(birds[0].score), W / 2, 70);
      return;
    }

    drawPlayerHudCard(birds[0], 14, false);
    drawPlayerHudCard(birds[1], W - 14, true);
  }

  function draw() {
    drawSky();
    drawTouchZones();
    drawPipes();
    drawGround();
    drawBirds();
    drawScore();
  }

  function loop(ts) {
    if (ts - last > 16) {
      update();
      draw();
      last = ts;
    }
    requestAnimationFrame(loop);
  }

  mode1pBtn.addEventListener("click", (e) => {
    e.currentTarget.blur();
    setMode("1p");
  });

  mode2pBtn.addEventListener("click", (e) => {
    e.currentTarget.blur();
    setMode("2p");
  });

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;

    if (state === "dead" && e.code === "KeyR") {
      e.preventDefault();
      startRun();
      return;
    }

    if (mode === "1p") {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        flap(0);
      }
      return;
    }

    if (e.code === "KeyW" || e.code === "Space") {
      e.preventDefault();
      flap(0);
    } else if (e.code === "ArrowUp" || e.code === "Enter") {
      e.preventDefault();
      flap(1);
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (mode === "1p") {
      flap(0);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const isLeft = e.clientX < rect.left + rect.width / 2;
    flap(isLeft ? 0 : 1);
  });

  updateHint();
  reset();
  requestAnimationFrame(loop);
})();
