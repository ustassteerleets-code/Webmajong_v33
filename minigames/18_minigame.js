window.WEB_MINIGAMES.push({
  title: "Арканоид (5 уровней)",
  triggerAfterLevel: 7,
  launch(sound, onDone) {
    const CW = 760, CH = 480;
    const PAD_W = 116, PAD_H = 16, PAD_Y = CH - 34;
    const BOT_W = 110, BOT_H = 16, BOT_Y = 24;
    const BALL_R = 9;
    const COLS = 10;
    const BRICK_W = 66, BRICK_H = 22, BRICK_GAP = 6;
    const OFFSET_X = Math.floor((CW - (COLS * (BRICK_W + BRICK_GAP) - BRICK_GAP)) / 2);
    const ROW_COLORS = ["#ff5252", "#ff9100", "#ffd54f", "#00e676", "#40c4ff"];

    const LEVELS = [
      { num: 1, rows: 5, offsetY: 48,  baseSpeed: 390, maxSpeed: 540, bonus: 10, mode: "normal", label: "Ур. 1/5: Обычный" },
      { num: 2, rows: 5, offsetY: 48,  baseSpeed: 700, maxSpeed: 880, bonus: 10, mode: "fast",   label: "Ур. 2/5: Скорость x2" },
      { num: 3, rows: 5, offsetY: 48,  baseSpeed: 480, maxSpeed: 880, bonus: 10, mode: "chaos",  label: "Ур. 3/5: Хаос-скорость" },
      { num: 4, rows: 4, offsetY: 185, baseSpeed: 500, maxSpeed: 720, bonus: 10, mode: "bot1",   botSpeed: 260, label: "Ур. 4/5: Лёгкий Босс" },
      { num: 5, rows: 4, offsetY: 185, baseSpeed: 640, maxSpeed: 920, bonus: 20, mode: "bot2",   botSpeed: 410, label: "Ур. 5/5: Сложный Босс" }
    ];

    let levelIdx = 0;
    let totalBonus = 0;
    let padX = (CW - PAD_W) / 2;
    let botX = (CW - BOT_W) / 2;
    let ballX = CW / 2, ballY = PAD_Y - BALL_R - 2;
    let vx = 0, vy = 0;
    let launched = false;
    let lives = 3;
    let bricks = [];
    let bricksLeft = 0;
    let goalPhase = false;
    let closed = false, gameOver = false, transitioning = false, rafId = null, timer = null, lastTs = 0;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, totalBonus);
    };

    const stage = MG_UI.open("Арканоид — 5 уровней", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "background:#141a1f;border:2px solid #37474f;border-radius:6px;cursor:pointer;";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const isBotLevel = () => LEVELS[levelIdx].mode.startsWith("bot");

    const buildBricks = () => {
      const cfg = LEVELS[levelIdx];
      bricks = [];
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < COLS; c++) {
          bricks.push({
            x: OFFSET_X + c * (BRICK_W + BRICK_GAP),
            y: cfg.offsetY + r * (BRICK_H + BRICK_GAP),
            w: BRICK_W,
            h: BRICK_H,
            color: ROW_COLORS[r % ROW_COLORS.length],
            alive: true
          });
        }
      }
      bricksLeft = cfg.rows * COLS;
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
      const targetText = isBotLevel() && goalPhase ? "⚽ ЗАБЕЙ ГОЛ!" : `🧱 ${bricksLeft}`;
      MG_UI.setStatus(`${cfg.label} | ${targetText} | ${hearts} | Накоплено: +${totalBonus} с`, "#ffd54f");
    };

    const startLevel = (idx) => {
      levelIdx = idx;
      transitioning = false;
      goalPhase = false;
      botX = (CW - BOT_W) / 2;
      buildBricks();
      resetBallOnPaddle();
      updateStatus();

      const hints = [
        "Уровень 1: кликните для запуска, водите мышью или пальцем!",
        "Уровень 2: скорость шарика увеличена в 2 раза! Кликните для старта!",
        "Уровень 3: после каждого удара шарик случайно меняет скорость!",
        "Уровень 4: разбейте стену вместе с лёгким ботом, затем забейте ему ГОЛ!",
        "Уровень 5 (Финал): быстрый босс! Разбейте кирпичи и забейте гол (+20 с)!"
      ];
      MG_UI.setHint(hints[idx], idx >= 3 ? "#ffd54f" : "#80deea");
    };

    const launchBall = () => {
      if (launched || gameOver || transitioning) return;
      launched = true;
      const cfg = LEVELS[levelIdx];
      const angle = (-Math.PI / 2) + (Math.random() * 0.5 - 0.25);
      vx = Math.cos(angle) * cfg.baseSpeed;
      vy = Math.sin(angle) * cfg.baseSpeed;
      sound.playSfx("click");
    };

    const applyChaosSpeed = () => {
      if (LEVELS[levelIdx].mode !== "chaos") return;
      const cur = Math.hypot(vx, vy) || 480;
      const newSpeed = 330 + Math.random() * 550; // рандом от 330 до 880
      const ratio = newSpeed / cur;
      vx *= ratio;
      vy *= ratio;
    };
    const draw = () => {
      const cfg = LEVELS[levelIdx];
      ctx.clearRect(0, 0, CW, CH);

      if (isBotLevel() && goalPhase) {
        ctx.fillStyle = "rgba(255, 82, 82, 0.16)";
        ctx.fillRect(0, 0, CW, 14);
        ctx.fillStyle = "rgba(79, 195, 247, 0.16)";
        ctx.fillRect(0, CH - 14, CW, 14);
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = "#141a1f";
        ctx.lineWidth = 1.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      if (isBotLevel()) {
        ctx.fillStyle = cfg.mode === "bot2" ? "#d50000" : "#ff5252";
        ctx.strokeStyle = "#ffcdd2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(botX, BOT_Y, BOT_W, BOT_H, 8);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = "#4fc3f7";
      ctx.strokeStyle = "#e1f5fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX, PAD_Y, PAD_W, PAD_H, 8);
      ctx.fill();
      ctx.stroke();

      const ballColors = { normal: "#ffffff", fast: "#ffd54f", chaos: "#e040fb", bot1: "#ff8a80", bot2: "#ff1744" };
      ctx.fillStyle = ballColors[cfg.mode] || "#ffffff";
      ctx.beginPath();
      ctx.arc(ballX, ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now) => {
      if (closed || gameOver) return;
      const dt = Math.min(0.03, (now - lastTs) / 1000);
      lastTs = now;
      const cfg = LEVELS[levelIdx];

      if (isBotLevel() && !transitioning) {
        const targetX = launched ? (ballX - BOT_W / 2) : (CW / 2 - BOT_W / 2);
        const curBotSpeed = goalPhase ? cfg.botSpeed * 0.85 : cfg.botSpeed;
        const diff = targetX - botX;
        if (Math.abs(diff) > 3) {
          botX += Math.sign(diff) * Math.min(Math.abs(diff), curBotSpeed * dt);
          botX = Math.max(0, Math.min(CW - BOT_W, botX));
        }
      }

      if (!launched || transitioning) {
        ballX = padX + PAD_W / 2;
        ballY = PAD_Y - BALL_R - 2;
        draw();
        rafId = requestAnimationFrame(loop);
        return;
      }

      const subSteps = 2;
      const subDt = dt / subSteps;

      for (let s = 0; s < subSteps; s++) {
        ballX += vx * subDt;
        ballY += vy * subDt;

        if (ballX - BALL_R <= 0) { ballX = BALL_R; vx = Math.abs(vx); sound.playSfx("arkanoid_wall"); applyChaosSpeed(); }
        if (ballX + BALL_R >= CW) { ballX = CW - BALL_R; vx = -Math.abs(vx); sound.playSfx("arkanoid_wall"); applyChaosSpeed(); }

        if (!isBotLevel() || !goalPhase) {
          if (ballY - BALL_R <= 0) { ballY = BALL_R; vy = Math.abs(vy); sound.playSfx("arkanoid_wall"); applyChaosSpeed(); }
        }

        // Отскок от платформы БОТА
        if (isBotLevel() && vy < 0 &&
            ballY - BALL_R <= BOT_Y + BOT_H && ballY + BALL_R >= BOT_Y &&
            ballX >= botX - 4 && ballX <= botX + BOT_W + 4) {
          const hitNorm = (ballX - (botX + BOT_W / 2)) / (BOT_W / 2);
          const clamped = Math.max(-0.88, Math.min(0.88, hitNorm));
          const speed = Math.min(cfg.maxSpeed, Math.hypot(vx, vy) * (goalPhase ? 1.03 : 1.005));
          const bounceAngle = clamped * (Math.PI / 3);
          vx = Math.sin(bounceAngle) * speed;
          vy = Math.cos(bounceAngle) * speed;
          ballY = BOT_Y + BOT_H + BALL_R + 1;
          sound.playSfx("arkanoid_click");
        }

        // Отскок от платформы ИГРОКА
        if (vy > 0 && ballY + BALL_R >= PAD_Y && ballY - BALL_R <= PAD_Y + PAD_H &&
            ballX >= padX - 4 && ballX <= padX + PAD_W + 4) {
          const hitNorm = (ballX - (padX + PAD_W / 2)) / (PAD_W / 2);
          const clamped = Math.max(-0.92, Math.min(0.92, hitNorm));
          const speed = Math.min(cfg.maxSpeed, Math.hypot(vx, vy) * (goalPhase ? 1.03 : 1.01));
          const bounceAngle = clamped * (Math.PI / 3);
          vx = Math.sin(bounceAngle) * speed;
          vy = -Math.cos(bounceAngle) * speed;
          ballY = PAD_Y - BALL_R - 1;
          sound.playSfx("arkanoid_click");
          applyChaosSpeed();
        }

        for (const b of bricks) {
          if (!b.alive) continue;
          if (ballX + BALL_R > b.x && ballX - BALL_R < b.x + b.w &&
              ballY + BALL_R > b.y && ballY - BALL_R < b.y + b.h) {
            b.alive = false;
            bricksLeft--;
            sound.playSfx("arkanoid_brick");
            updateStatus();

            const overlapLeft = (ballX + BALL_R) - b.x;
            const overlapRight = (b.x + b.w) - (ballX - BALL_R);
            const overlapTop = (ballY + BALL_R) - b.y;
            const overlapBottom = (b.y + b.h) - (ballY - BALL_R);
            if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) vx = -vx;
            else vy = -vy;
            applyChaosSpeed();
            break;
          }
        }
        if (bricksLeft <= 0 && !goalPhase) break;
      }

      if (bricksLeft <= 0) {
        if (isBotLevel()) {
          if (!goalPhase) {
            goalPhase = true;
            updateStatus();
            sound.playSfx("level_up");
            MG_UI.setHint("СТЕНА РАЗРУШЕНА! Забейте мяч за спину бота (режьте углы)!", "#00e676");
          }
        } else {
          totalBonus += cfg.bonus;
          transitioning = true;
          resetBallOnPaddle();
          updateStatus();
          draw();
          sound.playSfx("level_up");
          MG_UI.setHint(`Уровень ${cfg.num} пройден (+${cfg.bonus} с)! Готовьтесь к следующему!`, "#00e676");
          timer = setTimeout(() => { if (!closed) startLevel(levelIdx + 1); }, 1400);
        }
      }

      if (isBotLevel() && goalPhase && ballY + BALL_R < 0) {
        totalBonus += cfg.bonus;
        updateStatus();
        sound.playSfx("level_up");
        if (levelIdx + 1 < LEVELS.length) {
          transitioning = true;
          resetBallOnPaddle();
          draw();
          MG_UI.setHint(`ГОООЛ! Уровень 4 пройден (+${cfg.bonus} с)! Впереди Финальный Босс!`, "#00e676");
          timer = setTimeout(() => { if (!closed) startLevel(levelIdx + 1); }, 1600);
        } else {
          gameOver = true;
          draw();
          MG_UI.setHint(`ПОБЕДА! Все 5 уровней пройдены! Итоговый бонус: +${totalBonus} сек!`, "#00e676");
          timer = setTimeout(() => finish(true), 1800);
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
          MG_UI.setHint(`Жизни закончились! Заработанный бонус: +${totalBonus} сек.`, "#ff5252");
          timer = setTimeout(() => finish(totalBonus > 0), 1600);
          return;
        }
        resetBallOnPaddle();
        MG_UI.setHint(isBotLevel() && goalPhase ? "Бот забил гол! Кликните, чтобы продолжить." : "Шарик упущен! Кликните для запуска.", "#ffd54f");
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
