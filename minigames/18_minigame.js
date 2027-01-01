window.WEB_MINIGAMES.push({
  title: "Арканоид (5 уровней)",
  triggerAfterLevel: 7,
  launch(sound, onDone) {
    const CW = 760, CH = 480;
    const PAD_W = 132, PAD_H = 20, PAD_Y = CH - 26;
    const BOT_W = 122, BOT_H = 18, BOT_Y = 24;
    const BALL_R = 9;
    const COLS = 6;
    const BRICK_W = 118, BRICK_H = 29, BRICK_GAP = 5;
    const OFFSET_X = Math.floor((CW - (COLS * (BRICK_W + BRICK_GAP) - BRICK_GAP)) / 2);
    const ROW_COLORS = ["#ff5252", "#ff9100", "#ffd54f", "#00e676", "#40c4ff"];


    const LEVELS = [
      { num: 1, rows: 5, offsetY: 48,  baseSpeed: 390, maxSpeed: 540, bonus: 10, mode: "normal", label: "Ур. 1/5: Обычный" },
      { num: 2, rows: 5, offsetY: 48,  baseSpeed: 600, maxSpeed: 680, bonus: 10, mode: "fast",   label: "Ур. 2/5: Скорость x2" },
      { num: 3, rows: 5, offsetY: 48,  baseSpeed: 480, maxSpeed: 840, bonus: 10, mode: "chaos",  label: "Ур. 3/5: Хаос-скорость" },
      { num: 4, rows: 4, offsetY: 185, baseSpeed: 500, maxSpeed: 720, bonus: 10, mode: "bot1",   botSpeed: 260, label: "Ур. 4/5: Лёгкий Босс" },
      { num: 5, rows: 4, offsetY: 185, baseSpeed: 600, maxSpeed: 820, bonus: 20, mode: "bot2",   botSpeed: 410, label: "Ур. 5/5: Сложный Босс" }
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

    const DPR = 2.0;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(CW * DPR);
    canvas.height = Math.round(CH * DPR);
    canvas.style.cssText = `width:${CW}px;height:${CH}px;background:#141a1f;border:2px solid #37474f;border-radius:6px;cursor:pointer;`;
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";


    // === ЗАГРУЗКА И ПРЕДВАРИТЕЛЬНОЕ ЗАПЕКАНИЕ ФОНА И АТЛАСА ===
    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = CW;
    bgCanvas.height = CH;
    let bgReady = false;
    const bgImg = new Image();
    bgImg.src = "tiles/arkanoid_back.png";
    bgImg.onload = () => {
      bgCanvas.getContext("2d").drawImage(bgImg, 0, 0, CW, CH);
      bgReady = true;
    };

    const SPR = {
      bricks: [],
      paddle: null,
      botPaddle: null,
      ball: null,
      ready: false
    };


    const atlasImg = new Image();
    atlasImg.src = "tiles/arkanoid.png";
    atlasImg.onload = () => {
      const cut = (rx, ry, rw, rh) => {
        const c = document.createElement("canvas");
        c.width = Math.round(atlasImg.width * rw);
        c.height = Math.round(atlasImg.height * rh);
        c.getContext("2d").drawImage(
          atlasImg,
          atlasImg.width * rx, atlasImg.height * ry, c.width, c.height,
          0, 0, c.width, c.height
        );
        return c;
      };


      // Вспомогательная функция поворота вертикальных полос на 90 градусов по точным пикселям
      const cutRotatedPx = (sx, sy, sw, sh) => {
        const c = document.createElement("canvas");
        c.width = sh;  // ширина и высота меняются местами
        c.height = sw;
        const rctx = c.getContext("2d");
        rctx.translate(c.width / 2, c.height / 2);
        rctx.rotate(-Math.PI / 2);
        rctx.drawImage(atlasImg, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
        return c;
      };

      // Точная нарезка 10 плашек с их родными прозрачными краями
      SPR.bricks = [
        cut(0.000, 0.000, 0.642, 0.096), // 0: морское стекло
        cut(0.000, 0.099, 0.642, 0.096), // 1: чёрное дерево с гвоздями
        cut(0.000, 0.203, 0.642, 0.092), // 2: жемчужная галька
        cut(0.000, 0.298, 0.642, 0.096), // 3: бирюзовый камень
        cut(0.000, 0.398, 0.642, 0.096), // 4: фиолетовые кораллы
        cut(0.000, 0.498, 0.642, 0.096), // 5: чёрный риф с актиниями
        cut(0.000, 0.597, 0.642, 0.096), // 6: зелёные водоросли
        cut(0.000, 0.697, 0.642, 0.096), // 7: бежевый камень с аммонитом
        cutRotatedPx(731, 206, 164, 772), // 8: розовые кораллы (точные пиксели Paint.NET)
        cutRotatedPx(900, 206, 156, 772)  // 9: песок с ракушками (точные пиксели Paint.NET)
      ];


      // Нижняя ржавая металлическая пластина — платформа игрока
      SPR.paddle = cut(0.000, 0.896, 0.682, 0.104);


      // Точная вырезка жемчужины по новым пикселям из Paint.NET (x: 896, y: 1267, w: 118, h: 108)
      const makeTintedBall = (tintColor) => {
        const c = document.createElement("canvas");
        c.width = 118;
        c.height = 108;
        const bctx = c.getContext("2d");
        bctx.drawImage(atlasImg, 896, 1267, 118, 108, 0, 0, 118, 108);
        if (tintColor) {
          bctx.globalCompositeOperation = "source-atop";
          bctx.fillStyle = tintColor;
          bctx.fillRect(0, 0, 118, 108);
        }
        return c;
      };


      SPR.ball = makeTintedBall(null);
      SPR.ballMed = makeTintedBall("rgba(255, 213, 79, 0.45)");  // жёлтый (средняя скорость)
      SPR.ballFast = makeTintedBall("rgba(255, 23, 68, 0.55)");  // красный/малиновый (высокая скорость)

      // Запекаем красное весло бота 1 раз, чтобы не грузить CPU в draw()
      const bp = document.createElement("canvas");
      bp.width = SPR.paddle.width;
      bp.height = SPR.paddle.height;
      const bctx = bp.getContext("2d");
      bctx.drawImage(SPR.paddle, 0, 0);
      bctx.globalCompositeOperation = "source-atop";
      bctx.fillStyle = "rgba(255, 30, 30, 0.45)";
      bctx.fillRect(0, 0, bp.width, bp.height);
      SPR.botPaddle = bp;
      SPR.ready = true;
    };

    // === ЛЁГКИЕ СПЕЦЭФФЕКТЫ (ДО 45 ЧАСТИЦ) ===
    let fxParticles = [];
    let ballTrail = [];
    const BRICK_PALETTE = [
      ["#00e5ff", "#ffb300", "#ffffff"], // 0: стекло
      ["#4e342e", "#8d6e63", "#ffcc80"], // 1: чёрное дерево (2 HP)
      ["#cfd8dc", "#90a4ae", "#ffffff"], // 2: жемчужная галька
      ["#1de9b6", "#00bfa5", "#e0f2f1"], // 3: бирюза
      ["#ea80fc", "#aa00ff", "#f3e5f5"], // 4: фиолетовый коралл
      ["#ff6e40", "#37474f", "#ffccbc"], // 5: актинии
      ["#69f0ae", "#2e7d32", "#b9f6ca"], // 6: водоросли
      ["#ffe0b2", "#d7ccc8", "#ffffff"], // 7: аммонит
      ["#ff80ab", "#ff4081", "#fce4ec"], // 8: розовый коралл
      ["#ffe082", "#e0e0e0", "#ffffff"]  // 9: песок с ракушками
    ];


    const spawnBrickFx = (x, y, w, h, type, isArmorHit = false) => {
      const cols = BRICK_PALETTE[type] || ROW_COLORS;
      const count = isArmorHit ? 7 : 6;
      for (let i = 0; i < count; i++) {
        if (fxParticles.length > 45) fxParticles.shift();
        const isBubble = !isArmorHit && (i % 3 === 0);
        fxParticles.push({
          x: x + w * (0.2 + Math.random() * 0.6),
          y: y + h * (0.2 + Math.random() * 0.6),
          vx: (Math.random() - 0.5) * (isArmorHit ? 220 : 150),
          vy: isBubble ? (-45 - Math.random() * 65) : (-40 - Math.random() * 110),
          size: isBubble ? (3 + Math.random() * 3) : (3.5 + Math.random() * 3),
          color: cols[i % cols.length],
          bubble: isBubble,
          life: 1.0
        });
      }
    };


    const isBotLevel = () => LEVELS[levelIdx].mode.startsWith("bot");

    const drawNextSkins = (count) => {
      if (!window._arkSkinDeck || window._arkSkinDeck.length < count) {
        const fresh = new Array(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
        for (let i = fresh.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = fresh[i];
          fresh[i] = fresh[j];
          fresh[j] = tmp;
        }
        window._arkSkinDeck = fresh;
      }
      return window._arkSkinDeck.splice(0, count);
    };

    const buildBricks = () => {
      const cfg = LEVELS[levelIdx];
      bricks = [];
      const rowSkins = drawNextSkins(cfg.rows);

      for (let r = 0; r < cfg.rows; r++) {
        const rowSkin = rowSkins[r];
        for (let c = 0; c < COLS; c++) {
          bricks.push({
            x: OFFSET_X + c * (BRICK_W + BRICK_GAP),
            y: cfg.offsetY + r * (BRICK_H + BRICK_GAP),
            w: BRICK_W,
            h: BRICK_H,
            type: rowSkin,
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
      ballTrail = [];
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
      if (bgReady) {
        ctx.drawImage(bgCanvas, 0, 0);
      } else {
        ctx.fillStyle = "#0b2e3d";
        ctx.fillRect(0, 0, CW, CH);
      }

      if (isBotLevel() && goalPhase) {
        ctx.fillStyle = "rgba(255, 82, 82, 0.22)";
        ctx.fillRect(0, 0, CW, 14);
        ctx.fillStyle = "rgba(79, 195, 247, 0.22)";
        ctx.fillRect(0, CH - 14, CW, 14);
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        if (SPR.ready && SPR.bricks[b.type]) {
          ctx.drawImage(SPR.bricks[b.type], b.x, b.y, b.w, b.h);
          if (b.hitFlash > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${b.hitFlash * 0.55})`;
            ctx.fillRect(b.x, b.y, b.w, b.h);
          }
        } else {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
      }

      // Платформа бота (заранее запечённая красная пластина)
      if (isBotLevel()) {
        if (SPR.ready && SPR.botPaddle) {
          ctx.drawImage(SPR.botPaddle, botX - 6, BOT_Y - 2, BOT_W + 12, 22);
        } else {
          ctx.fillStyle = cfg.mode === "bot2" ? "#d50000" : "#ff5252";
          ctx.beginPath();
          ctx.roundRect(botX, BOT_Y, BOT_W, BOT_H, 8);
          ctx.fill();
        }
      }

      // Платформа игрока (ржавая пластина в родных пропорциях)
      if (SPR.ready && SPR.paddle) {
        ctx.drawImage(SPR.paddle, padX - 6, PAD_Y - 2, PAD_W + 12, 23);
      } else {

        ctx.fillStyle = "#4fc3f7";
        ctx.beginPath();
        ctx.roundRect(padX, PAD_Y, PAD_W, PAD_H, 8);
        ctx.fill();
      }

      // Частицы осколков и пузырьков (без save/restore)
      if (fxParticles.length > 0) {
        ctx.strokeStyle = "#e0f7fa";
        ctx.lineWidth = 1.2;
        for (const p of fxParticles) {
          ctx.globalAlpha = p.life > 0 ? p.life : 0;
          if (p.bubble) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Шлейф и шар (жемчужина со сменой цвета на уровне с хаос-скоростью)
      const spd = launched ? Math.hypot(vx, vy) : 0;
      const isChaosFast = (cfg.mode === "chaos" && spd >= 550);

      if (isChaosFast && ballTrail.length > 0) {
        ctx.fillStyle = spd >= 700 ? "#ff1744" : "#ffd54f";
        for (let i = 0; i < ballTrail.length; i++) {
          const t = ballTrail[i];
          const ratio = (i + 1) / (ballTrail.length + 1);
          ctx.globalAlpha = ratio * 0.35;
          ctx.beginPath();
          ctx.arc(t.x, t.y, BALL_R * (0.45 + ratio * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (SPR.ready && SPR.ball) {
        let curBall = SPR.ball;
        if (isChaosFast) {
          if (spd >= 700 && SPR.ballFast) curBall = SPR.ballFast;
          else if (SPR.ballMed) curBall = SPR.ballMed;
        }
        ctx.drawImage(curBall, ballX - BALL_R - 1, ballY - BALL_R - 1, (BALL_R + 1) * 2, (BALL_R + 1) * 2);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ballX, ballY, BALL_R, 0, Math.PI * 2);
        ctx.fill();
      }

    };

    const loop = (now) => {
      if (closed || gameOver) return;
      const dt = Math.min(0.03, (now - lastTs) / 1000);
      lastTs = now;
	  for (let i = fxParticles.length - 1; i >= 0; i--) {
        const p = fxParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.bubble) p.vy += 260 * dt;
        p.life -= 2.2 * dt;
        if (p.life <= 0) fxParticles.splice(i, 1);
      }
      for (const b of bricks) {
        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - 4 * dt);
      }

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
	        if (cfg.mode === "chaos" && Math.hypot(vx, vy) >= 550) {
        ballTrail.push({ x: ballX, y: ballY });
        if (ballTrail.length > 5) ballTrail.shift();
      } else if (ballTrail.length > 0) {
        ballTrail.length = 0;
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
            spawnBrickFx(b.x, b.y, b.w, b.h, b.type, false);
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
