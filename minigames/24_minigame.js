window.WEB_MINIGAMES.push({
  title: "Слияние",
  triggerAfterLevel: 10,
  launch(sound, onDone) {
 const CW = 860, CH = 530;
 const DPR = 2.5;
 const BOX_W = 310, BOX_H = 455;
 const BOX_X = Math.floor((CW - BOX_W) / 2);
 const BOX_Y = 58;
 const DANGER_Y = BOX_Y + 46;


    // 9 уровней слияния (от самого мелкого к гигантскому).
    // Если положить в tiles/ файл из поля img — возьмётся он, иначе вырежется из atlas_1.png
    const BALL_TYPES = [
      { r: 16, img: "merge_1.png", atlasIdx: 0,  color: "#ef5350", emoji: "🀄" },
      { r: 21, img: "merge_2.png", atlasIdx: 1,  color: "#ec407a", emoji: "🦀" },
      { r: 27, img: "merge_3.png", atlasIdx: 2,  color: "#ab47bc", emoji: "🌸" },
      { r: 33, img: "merge_4.png", atlasIdx: 3,  color: "#26a69a", emoji: "🐢" },
      { r: 40, img: "merge_5.png", atlasIdx: 5,  color: "#ffa726", emoji: "🔥" },
      { r: 48, img: "merge_6.png", atlasIdx: 6,  color: "#7e57c2", emoji: "🐙" },
      { r: 57, img: "merge_7.png", atlasIdx: 8,  color: "#66bb6a", emoji: "🍀" },
      { r: 67, img: "merge_8.png", atlasIdx: 11, color: "#ffee58", emoji: "☀️" },
      { r: 78, img: "merge_9.png", atlasIdx: 19, color: "#29b6f6", emoji: "🔮" }
    ];

    let score = 0;
    let balls = [];
	let shards = [];
    let currentLevel = Math.floor(Math.random() * 3);
    let nextLevel = Math.floor(Math.random() * 3);
    let aimX = BOX_X + BOX_W / 2;
    let canDrop = true;
    let dropCooldown = 0;
    let dangerTimer = 0;
    let gameOver = false;
    let closed = false, rafId = null, endTimer = null, lastTs = 0;

    // Награда: за каждые 10 очков +2 секунды
    const calcBonusSec = () => Math.floor(score / 10) * 2;

    const finish = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(endTimer);
      MG_UI.close(true);
      onDone(score >= 10, calcBonusSec());
    };
    let endOverlay = null;

    const restartGame = () => {
      if (endOverlay) { endOverlay.remove(); endOverlay = null; }
      score = 0;
      balls = [];
	  shards = [];
      currentLevel = Math.floor(Math.random() * 3);
      nextLevel = Math.floor(Math.random() * 3);
      aimX = BOX_X + BOX_W / 2;
      canDrop = true;
      dropCooldown = 0;
      dangerTimer = 0;
      gameOver = false;
      updateStatus();
      MG_UI.setHint("Двигайте курсор и кликайте, чтобы сбросить шар в стакан", "#80deea");
    };

    const showEndDialog = (bonus) => {
      if (endOverlay) return;
      const won = bonus > 0;
      endOverlay = document.createElement("div");
      endOverlay.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.82);display:flex;align-items:center;justify-content:center;z-index:20;border-radius:6px;";
      endOverlay.innerHTML = `
        <div style="background:#1c2833;border:2px solid ${won ? "#00e676" : "#ff5252"};border-radius:12px;padding:22px 28px;text-align:center;max-width:340px;box-shadow:0 10px 30px rgba(0,0,0,0.65);font-family:Arial,sans-serif;">
          <h2 style="margin:0 0 10px;color:${won ? "#00e676" : "#ff5252"};font-size:22px;">
            ${won ? "🎉 Отличный результат!" : "💥 Стакан заполнен!"}
          </h2>
          <p style="margin:0 0 18px;color:#eceff1;font-size:16px;line-height:1.5;">
            Слияний выполнено: <b style="color:#ffd54f;">${score}</b><br>
            Бонус времени: <b style="color:#00e676;">+${bonus} сек</b>
          </p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="mg-merge-retry" style="padding:10px 16px;font-size:15px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#0288d1;color:#fff;">🔄 Ещё раз</button>
            <button id="mg-merge-ok" style="padding:10px 22px;font-size:15px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#2e7d32;color:#fff;">ОК</button>
          </div>
        </div>
      `;
      stage.style.position = "relative";
      stage.appendChild(endOverlay);

      endOverlay.querySelector("#mg-merge-retry").onclick = () => {
        sound.playSfx("click");
        restartGame();
      };
      endOverlay.querySelector("#mg-merge-ok").onclick = () => {
        sound.playSfx("click");
        finish();
      };
    };


    const stage = MG_UI.open("Слияние фишек — Соединяйте одинаковые шары!", () => finish());
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(endTimer); });
    MG_UI.setStatus("Слияний: 0 | Награда: +0 с (нужно 10 слияний = +2 с)", "#ffd54f");
    MG_UI.setHint("Двигайте курсор и кликайте, чтобы сбросить шар в стакан", "#80deea");

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(CW * DPR);
    canvas.height = Math.round(CH * DPR);
    canvas.style.cssText = `width:${CW}px;height:${CH}px;background:#162029;border:2px solid #37474f;border-radius:6px;cursor:pointer;touch-action:none;`;
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Готовим круглые спрайты из кастомных PNG или из atlas_1.png
    const sprites = new Array(BALL_TYPES.length).fill(null);
    const buildSprite = (idx, sourceImg, sx, sy, sw, sh) => {
      const c = document.createElement("canvas");
      c.width = Math.round(sw);
      c.height = Math.round(sh);
      const cctx = c.getContext("2d");
      cctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, c.width, c.height);
      sprites[idx] = c;
    };

    const bgImg = new Image();
    let bgLoaded = false;
    bgImg.src = "tiles/merge_bg.png";
    bgImg.onload = () => { bgLoaded = true; };
	const atlasImg = new Image();
    atlasImg.src = "tiles/merge_atlas.png";
    atlasImg.onload = () => {
      const cols = 3, rows = 3;
      const cw = atlasImg.width / cols, ch = atlasImg.height / rows;
      BALL_TYPES.forEach((b, idx) => {
        if (!sprites[idx]) {
          const col = idx % cols, row = Math.floor(idx / cols);
          buildSprite(idx, atlasImg, col * cw, row * ch, cw, ch);
        }
      });
    };

    BALL_TYPES.forEach((b, idx) => {
      const custom = new Image();
      custom.src = "tiles/" + b.img;
      custom.onload = () => buildSprite(idx, custom, 0, 0, custom.width, custom.height);
    });
    const updateStatus = () => {
      const bonus = calcBonusSec();
      MG_UI.setStatus(`Слияний: ${score} | Награда: +${bonus} с`, "#ffd54f");
    };

    const clampAim = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (clientX - rect.left) * (CW / rect.width);
      const r = BALL_TYPES[currentLevel].r;
      aimX = Math.max(BOX_X + r + 4, Math.min(BOX_X + BOX_W - r - 4, mx));
    };

    const spawnBallShatter = (x, y, lvl, angle) => {
      const spr = sprites[lvl];
      const info = BALL_TYPES[lvl];
      const r = info.r;
      const cols = 4, rows = 4;
      const sw = (r * 2) / cols, sh = (r * 2) / rows;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const lx = -r + (col + 0.5) * sw;
          const ly = -r + (row + 0.5) * sh;
          // Пропускаем углы квадрата за пределами круга
          if (lx * lx + ly * ly > r * r * 1.05) continue;

          const cos = Math.cos(angle), sin = Math.sin(angle);
          const wx = x + lx * cos - ly * sin;
          const wy = y + lx * sin + ly * cos;

          shards.push({
            x: wx,
            y: wy,
            w: sw,
            h: sh,
            sx: spr ? col * (spr.width / cols) : 0,
            sy: spr ? row * (spr.height / rows) : 0,
            sWidth: spr ? spr.width / cols : 0,
            sHeight: spr ? spr.height / rows : 0,
            img: spr,
            color: info.color,
            vx: lx * 4.5 + (Math.random() - 0.5) * 90,
            vy: ly * 4.5 - 90 - Math.random() * 90,
            angle,
            vAngle: (Math.random() - 0.5) * 10,
            life: 1.0,
            decay: 0.75 + Math.random() * 0.25
          });
        }
      }
    };


    const dropBall = () => {
      if (closed || gameOver || !canDrop) return;
      const r = BALL_TYPES[currentLevel].r;
      const safeX = Math.max(BOX_X + r + 4, Math.min(BOX_X + BOX_W - r - 4, aimX));
      balls.push({
        x: safeX,
        y: BOX_Y - 12,
        vx: (Math.random() - 0.5) * 8,
        vy: 60,
		angle: 0,
        vAngle: (Math.random() - 0.5) * 1.5,
        level: currentLevel,
        r,
        bornAt: performance.now()
      });
      sound.playSfx("click");
      canDrop = false;
      dropCooldown = 0.42;
      currentLevel = nextLevel;
      nextLevel = Math.floor(Math.random() * 4);
    };

    canvas.addEventListener("pointermove", (e) => clampAim(e.clientX));
    canvas.addEventListener("pointerdown", (e) => {
      clampAim(e.clientX);
      dropBall();
    });

    const stepPhysics = (dt, now) => {
      const subSteps = 4;
      const subDt = dt / subSteps;
      const gravity = 820;

      for (let step = 0; step < subSteps; step++) {
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          b.vy += gravity * subDt;
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
          b.vAngle *= 0.96;
          b.vAngle = Math.max(-6, Math.min(6, b.vAngle));
          b.angle += b.vAngle * subDt;

          // Стенки и дно стакана
          if (b.x - b.r < BOX_X) { b.x = BOX_X + b.r; b.vx = -b.vx * 0.35; b.vAngle = -b.vy / b.r; }
          if (b.x + b.r > BOX_X + BOX_W) { b.x = BOX_X + BOX_W - b.r; b.vx = -b.vx * 0.35; b.vAngle = b.vy / b.r; }
          if (b.y + b.r > BOX_Y + BOX_H) {
            b.y = BOX_Y + BOX_H - b.r;
            b.vy = -b.vy * 0.25;
            b.vx *= 0.88;
            b.vAngle = b.vx / b.r;
          }

        }

        // Столкновения и слияния одинаковых шаров
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j];
            if (!a || !b) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.r + b.r;
            const distSq = dx * dx + dy * dy;

            if (distSq < minDist * minDist) {
              // Схлопывание двух самых больших (9-х) шаров с разлётом осколков и +5 очками
              if (a.level === b.level && a.level === BALL_TYPES.length - 1) {
                const nx = (a.x + b.x) / 2;
                const ny = (a.y + b.y) / 2;
                spawnBallShatter(a.x, a.y, a.level, a.angle);
                spawnBallShatter(b.x, b.y, b.level, b.angle);
                balls.splice(j, 1);
                balls.splice(i, 1);

                // Лёгкая взрывная волна расталкивает соседние шары
                balls.forEach(other => {
                  const odx = other.x - nx, ody = other.y - ny;
                  const odist = Math.hypot(odx, ody) || 1;
                  if (odist < 180) {
                    const push = (180 - odist) * 1.4;
                    other.vx += (odx / odist) * push;
                    other.vy += (ody / odist) * push - 60;
                  }
                });

                score += 5;
                sound.playSfx("level_up");
                updateStatus();
                i--;
                break;
              }


			  // Слияние одинаковых уровней
              if (a.level === b.level && a.level < BALL_TYPES.length - 1) {
                const newLvl = a.level + 1;
                const nx = (a.x + b.x) / 2;
                const ny = (a.y + b.y) / 2;
                balls.splice(j, 1);
                balls.splice(i, 1);
                balls.push({
                  x: nx,
                  y: ny,
                  vx: 0,
                  vy: -60,
				  angle: 0,
                  vAngle: 0,
                  level: newLvl,
                  r: BALL_TYPES[newLvl].r,
                  bornAt: now
                });
                score += 1;
                sound.playSfx("match_1");
                updateStatus();
                i--;
                break;
              }

              // Упругое расталкивание разных шаров
              const dist = Math.sqrt(distSq) || 0.01;
              const overlap = (minDist - dist) * 0.5;
              const nx = dx / dist, ny = dy / dist;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;

              const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                const imp = -1.18 * velAlongNormal * 0.5;
                a.vx -= imp * nx;
                a.vy -= imp * ny;
                b.vx += imp * nx;
                b.vy += imp * ny;
				const tangentVel = -rvx * ny + rvy * nx;
                if (Math.abs(tangentVel) > 15) {
                  a.vAngle += (tangentVel * 0.12) / a.r;
                  b.vAngle -= (tangentVel * 0.12) / b.r;
                }
              }
            }
          }
        }
      }
    };

    const drawBall = (x, y, lvl, angle = 0) => {
      const spr = sprites[lvl];
      const info = BALL_TYPES[lvl];
      ctx.save();
      ctx.translate(x, y);
      if (angle !== 0) ctx.rotate(angle);

      if (spr) {
        ctx.drawImage(spr, -info.r, -info.r, info.r * 2, info.r * 2);
      } else {
        ctx.fillStyle = info.color;
        ctx.beginPath();
        ctx.arc(0, 0, info.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = `${Math.round(info.r * 1.1)}px 'Segoe UI Emoji', Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(info.emoji, 0, 1);
      }
      ctx.restore();
    };


    const drawScene = () => {
      if (bgLoaded) {
        ctx.drawImage(bgImg, 0, 0, CW, CH);
      } else {
        ctx.fillStyle = "#162029";
        ctx.fillRect(0, 0, CW, CH);
      }

      
      // Красная линия переполнения
      ctx.strokeStyle = dangerTimer > 0 ? "#ff5252" : "rgba(255, 82, 82, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(BOX_X, DANGER_Y);
      ctx.lineTo(BOX_X + BOX_W, DANGER_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Прицельный шар и линия сброса
      if (!gameOver && canDrop) {
        const curR = BALL_TYPES[currentLevel].r;
        const dropX = Math.max(BOX_X + curR + 4, Math.min(BOX_X + BOX_W - curR - 4, aimX));
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dropX, BOX_Y - 12);
        ctx.lineTo(dropX, BOX_Y + BOX_H);
        ctx.stroke();
        drawBall(dropX, BOX_Y - 14, currentLevel);
      }

      // Все шары в стакане
      balls.forEach(b => drawBall(b.x, b.y, b.level, b.angle));
	  // Разлетающиеся осколки взорвавшихся гигантов
      shards.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        if (s.img) {
          ctx.drawImage(s.img, s.sx, s.sy, s.sWidth, s.sHeight, -s.w / 2, -s.h / 2, s.w, s.h);
        } else {
          ctx.fillStyle = s.color;
          ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        }
        ctx.restore();
      });

      // Панель справа: следующий шар и шкала награды
      const panelX = BOX_X + BOX_W + 36;
      ctx.fillStyle = "#90a4ae";
      ctx.font = "bold 16px Arial";
      ctx.textAlign = "left";
      ctx.fillText("Следующий:", panelX, BOX_Y + 35);
      drawBall(panelX + 48, BOX_Y + 95, nextLevel);

      ctx.fillStyle = "#ffd54f";
      ctx.fillText(`Очки: ${score}`, panelX, BOX_Y + 185);
      ctx.fillStyle = "#00e676";
      ctx.fillText(`Бонус: +${calcBonusSec()} с`, panelX, BOX_Y + 215);
      ctx.fillStyle = "#78909c";
      ctx.font = "13px Arial";
      ctx.fillText("10 очков = +2 сек", panelX, BOX_Y + 240);
    };

    const loop = (now) => {
      if (closed) return;
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      if (!gameOver) {
        if (!canDrop) {
          dropCooldown -= dt;
          if (dropCooldown <= 0) canDrop = true;
        }
        stepPhysics(dt, now);

        // Проверка переполнения стакана (если шар лежит выше красной линии дольше 1.5 сек)
        const overflowing = balls.some(b => (now - b.bornAt > 900) && (b.y - b.r < DANGER_Y));
        if (overflowing) {
          dangerTimer += dt;
          if (dangerTimer >= 1.5) {
            gameOver = true;
            const bonus = calcBonusSec();
            sound.playSfx(bonus > 0 ? "level_up" : "timeout");
            MG_UI.setHint(`Стакан заполнен! Итог: ${score} слияний -> награда +${bonus} сек!`, bonus > 0 ? "#00e676" : "#ff5252");
            showEndDialog(bonus);
          }
        } else {
          dangerTimer = 0;
        }
      }

      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 680 * dt;
        s.angle += s.vAngle * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0 || s.y > CH + 40) shards.splice(i, 1);
      }


	  drawScene();
      rafId = requestAnimationFrame(loop);
    };

    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }
});
