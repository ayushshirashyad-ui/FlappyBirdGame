(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayScore = document.getElementById("overlay-score");
  const overlaySub = document.getElementById("overlay-sub");

  const W = canvas.width;
  const H = canvas.height;
  const GROUND = 96;
  const PLAY_H = H - GROUND;

  const bird = {
    x: 96,
    y: PLAY_H / 2,
    w: 34,
    h: 24,
    vy: 0,
    rot: 0,
  };

  const gravity = 0.42;
  const flapForce = -7.6;
  const maxFall = 11;
  const pipeW = 64;
  const gap = 148;
  const pipeSpeed = 2.55;
  const spawnEvery = 86;

  let pipes = [];
  let frame = 0;
  let score = 0;
  let best = Number(localStorage.getItem("flappy-best") || 0);
  let state = "ready"; // ready | playing | dead
  let groundX = 0;
  let last = 0;

  function reset() {
    bird.y = PLAY_H / 2;
    bird.vy = 0;
    bird.rot = 0;
    pipes = [];
    frame = 0;
    score = 0;
    groundX = 0;
    state = "ready";
    showOverlay("Get Ready", "Flap to start", "");
  }

  function showOverlay(title, sub, scoreText) {
    overlay.classList.remove("hidden");
    overlayTitle.textContent = title;
    overlaySub.textContent = sub;
    if (scoreText) {
      overlayScore.textContent = scoreText;
      overlayScore.classList.remove("hidden");
    } else {
      overlayScore.classList.add("hidden");
    }
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function startRun() {
    bird.y = PLAY_H / 2;
    bird.vy = flapForce;
    bird.rot = 0;
    pipes = [];
    frame = 0;
    score = 0;
    groundX = 0;
    state = "playing";
    hideOverlay();
  }

  function flap() {
    if (state === "dead" || state === "ready") {
      startRun();
      return;
    }
    bird.vy = flapForce;
  }

  function spawnPipe() {
    const minTop = 50;
    const maxTop = PLAY_H - gap - 70;
    const top = minTop + Math.random() * (maxTop - minTop);
    pipes.push({
      x: W + 10,
      top,
      passed: false,
    });
  }

  function hitPipe(p) {
    const bx = bird.x;
    const by = bird.y;
    const bw = bird.w;
    const bh = bird.h;
    const inX = bx + bw > p.x && bx < p.x + pipeW;
    if (!inX) return false;
    const inTop = by < p.top;
    const inBottom = by + bh > p.top + gap;
    return inTop || inBottom;
  }

  function update() {
    groundX = (groundX - pipeSpeed) % 48;

    if (state !== "playing") {
      if (state === "ready") {
        bird.y = PLAY_H / 2 + Math.sin(frame / 10) * 6;
        bird.rot = 0;
      }
      if (state === "dead") {
        bird.vy = Math.min(bird.vy + gravity, maxFall);
        bird.y += bird.vy;
        bird.rot = Math.min(bird.rot + 0.08, 1.4);
        if (bird.y + bird.h > PLAY_H) bird.y = PLAY_H - bird.h;
      }
      frame += 1;
      return;
    }

    bird.vy = Math.min(bird.vy + gravity, maxFall);
    bird.y += bird.vy;
    bird.rot = Math.max(-0.45, Math.min(bird.vy / 12, 1.15));

    if (frame > 40 && frame % spawnEvery === 0) spawnPipe();

    for (const p of pipes) {
      p.x -= pipeSpeed;
      if (!p.passed && p.x + pipeW < bird.x) {
        p.passed = true;
        score += 1;
        if (score > best) {
          best = score;
          localStorage.setItem("flappy-best", String(best));
        }
      }
    }
    pipes = pipes.filter((p) => p.x + pipeW > -20);

    const hitGround = bird.y + bird.h >= PLAY_H;
    const hitCeil = bird.y <= 0;
    if (hitGround || hitCeil || pipes.some(hitPipe)) {
      state = "dead";
      showOverlay("Game Over", "Flap to try again", `Score ${score}  ·  Best ${best}`);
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

  function drawBird() {
    ctx.save();
    ctx.translate(bird.x + bird.w / 2, bird.y + bird.h / 2);
    ctx.rotate(bird.rot);

    ctx.fillStyle = "#f5d76e";
    roundRect(-bird.w / 2, -bird.h / 2, bird.w, bird.h, 10);
    ctx.fill();

    ctx.fillStyle = "#f7a541";
    roundRect(-bird.w / 2 + 2, 2, 16, 10, 4);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(8, -6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2d2a26";
    ctx.beginPath();
    ctx.arc(11, -6, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ef7d1a";
    ctx.beginPath();
    ctx.moveTo(14, 1);
    ctx.lineTo(26, 5);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawScore() {
    if (state !== "playing") return;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#543847";
    ctx.lineWidth = 8;
    ctx.font = "bold 48px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText(String(score), W / 2, 70);
    ctx.fillText(String(score), W / 2, 70);
  }

  function draw() {
    drawSky();
    drawPipes();
    drawGround();
    drawBird();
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

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      flap();
    }
  });
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    flap();
  });

  reset();
  requestAnimationFrame(loop);
})();
