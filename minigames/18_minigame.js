window.WEB_MINIGAMES.push({
  title: "Арканоид (2 уровня)",
  triggerAfterLevel: 7,
  launch(sound, onDone) {
    const CW = 760, CH = 480;
    const PAD_W = 116, PAD_H = 16, PAD_Y = CH - 34;
    const BALL_R = 9;
    const ROWS = 5, COLS = 10;
    const BRICK_W = 66, BRICK_H = 22, BRICK_GAP = 6;
    const OFFSET_X = Math.floor((CW - (COLS * (BRICK_W + BRICK_GAP) - BRICK_GAP)) / 2);
    const OFFSET_Y = 48;
    const ROW_COLORS = new Array("#ff5252", "#ff9100", "#ffd54f", "#00e676", "#40c4ff");
    const BONUS_SEC = 20;

    const LEVELS = new Array(
      { num: 1, baseSpeed: 390, maxSpeed: 540, label: "Уровень 1/2: Обычная скорость" },
      { num: 2, baseSpeed: 780, maxSpeed: 960, label: "Уровень 2/2: Скорость x2!" }
    );

    let levelIdx = 0;
    let padX = (CW - PAD_W) / 2;
    let ballX = CW / 2, ballY = PAD_Y - BALL_R - 2;
    let vx = 0, vy = 0;
    let launched = false;
    let lives = 3;
    let bricks = new Array();
    let bricksLeft = ROWS * COLS;
    let closed = false, gameOver = false, transitioning = false, rafId = null, timer = null, lastTs = 0;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, won ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Арканоид — Пройдите 2 уровня", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "background:#141a1f;border:2px solid #37474f;border-radius:6px;cursor:pointer;";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const buildBricks = () => {
      bricks = new Array();
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          bricks.push({
            x: OFFSET_X + c * (BRICK_W + BRICK_GAP),
            y: OFFSET_Y + r * (BRICK_H + BRICK_GAP),
            w: BRICK_W,
            h: BRICK_H,
            color: ROW_COLORS[r],
            alive: true
          });
        }
      }
      bricksLeft = ROWS * COLS;
    };

    const resetBallOnPaddle = () => {
      launched = false;
      vx = 0;
      vy = 0;
      ballX = padX + PAD_W / 2;
      ballY = PAD_Y - BALL_R - 2;
    };

    const updateStatus = () => {
      const cfg = LEVELS[levelIdx];
      const hearts = "❤️".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, 3 - lives));
      MG_UI.setStatus(`${cfg.label} | 🧱 ${bricksLeft} | ${hearts} | Награда: +${BONUS_SEC} с`, "#ffd54f");
    };

    const startLevel = (idx) => {
      levelIdx = idx;
      transitioning = false;
      buildBricks();
      resetBallOnPaddle();
      updateStatus();
      MG_UI.setHint(
        idx === 0
          ? "Кликните для запуска шарика, затем водите мышью или пальцем!"
          : "Уровень 2: скорость шарика увеличена в 2 раза! Кликните для старта!",
        idx === 0 ? "#80deea" : "#ffab91"
      );
    };

    const launchBall = () => {
      if (launched || gameOver || transitioning) return;
      launched = true;
      const cfg = LEVELS[levelIdx];
      const angle = (-Math.PI / 2) + (Math.random() * 0.5 - 0.25);
      vx = Math.cos(angle) * cfg.baseSpeed;
      vy = Math.sin(angle) * cfg.baseSpeed;
      sound.playSfx("click");
      MG_UI.setHint("Отбивайте шарик краями платформы, чтобы менять угол!", "#00e676");
    };

    const draw = () => {
      ctx.clearRect(0, 0, CW, CH);

      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = "#141a1f";
        ctx.lineWidth = 1.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      ctx.fillStyle = "#4fc3f7";
      ctx.strokeStyle = "#e1f5fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX, PAD_Y, PAD_W, PAD_H, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = levelIdx === 1 ? "#ffd54f" : "#ffffff";
      ctx.beginPath();
      ctx.arc(ballX, ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now) => {
      if (closed || gameOver) return;
      const dt = Math.min(0.03, (now - lastTs) / 1000);
      lastTs = now;

      if (!launched || transitioning) {
        ballX = padX + PAD_W / 2;
        ballY = PAD_Y - BALL_R - 2;
        draw();
        rafId = requestAnimationFrame(loop);
        return;
      }

      // Делим шаг на 2 подшага, чтобы на высокой скорости x2 шарик не проскакивал сквозь кирпичи
      const subSteps = 2;
      const subDt = dt / subSteps;
      const cfg = LEVELS[levelIdx];

      for (let s = 0; s < subSteps; s++) {
        ballX += vx * subDt;
        ballY += vy * subDt;

        if (ballX - BALL_R <= 0) { ballX = BALL_R; vx = Math.abs(vx); sound.playSfx("click"); }
        if (ballX + BALL_R >= CW) { ballX = CW - BALL_R; vx = -Math.abs(vx); sound.playSfx("click"); }
        if (ballY - BALL_R <= 0) { ballY = BALL_R; vy = Math.abs(vy); sound.playSfx("click"); }

        if (vy > 0 && ballY + BALL_R >= PAD_Y && ballY - BALL_R <= PAD_Y + PAD_H &&
            ballX >= padX - 4 && ballX <= padX + PAD_W + 4) {
          const hitNorm = (ballX - (padX + PAD_W / 2)) / (PAD_W / 2);
          const clamped = Math.max(-0.92, Math.min(0.92, hitNorm));
          const speed = Math.min(cfg.maxSpeed, Math.hypot(vx, vy) * 1.01);
          const bounceAngle = clamped * (Math.PI / 3);
          vx = Math.sin(bounceAngle) * speed;
          vy = -Math.cos(bounceAngle) * speed;
          ballY = PAD_Y - BALL_R - 1;
          sound.playSfx("click");
        }

        for (const b of bricks) {
          if (!b.alive) continue;
          if (ballX + BALL_R > b.x && ballX - BALL_R < b.x + b.w &&
              ballY + BALL_R > b.y && ballY - BALL_R < b.y + b.h) {
            b.alive = false;
            bricksLeft--;
            sound.playSfx("match");
            updateStatus();

            const overlapLeft = (ballX + BALL_R) - b.x;
            const overlapRight = (b.x + b.w) - (ballX - BALL_R);
            const overlapTop = (ballY + BALL_R) - b.y;
            const overlapBottom = (b.y + b.h) - (ballY - BALL_R);
            if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) vx = -vx;
            else vy = -vy;
            break;
          }
        }
        if (bricksLeft <= 0) break;
      }

      if (bricksLeft <= 0) {
        if (levelIdx + 1 < LEVELS.length) {
          transitioning = true;
          resetBallOnPaddle();
          draw();
          sound.playSfx("level_up");
          MG_UI.setHint("Уровень 1 пройден! Приготовьтесь: скорость шарика x2!", "#00e676");
          timer = setTimeout(() => { if (!closed) startLevel(levelIdx + 1); }, 1400);
        } else {
          gameOver = true;
          draw();
          sound.playSfx("level_up");
          MG_UI.setHint(`Победа! Оба уровня пройдены! Награда: +${BONUS_SEC} сек!`, "#00e676");
          timer = setTimeout(() => finish(true), 1600);
          return;
        }
      }

      if (ballY - BALL_R > CH && !transitioning) {
        lives--;
        sound.playSfx("error");
        updateStatus();
        if (lives <= 0) {
          gameOver = true;
          draw();
          MG_UI.setHint("Жизни закончились! Бонус не начислен.", "#ff5252");
          timer = setTimeout(() => finish(false), 1600);
          return;
        }
        resetBallOnPaddle();
        MG_UI.setHint("Шарик упущен! Кликните, чтобы запустить снова.", "#ffd54f");
      }

      draw();
      rafId = requestAnimationFrame(loop);
    };

    const movePaddle = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (clientX - rect.left) * (CW / rect.width);
      padX = Math.max(0, Math.min(CW - PAD_W, mx - PAD_W / 2));
    };

    canvas.addEventListener("pointermove", (e) => movePaddle(e.clientX));
    canvas.addEventListener("pointerdown", (e) => {
      movePaddle(e.clientX);
      launchBall();
    });

    startLevel(0);
    lastTs = performance.now();
    draw();
    rafId = requestAnimationFrame(loop);
  }
});
