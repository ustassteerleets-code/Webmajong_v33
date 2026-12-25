window.WEB_MINIGAMES.push({
  title: "Подводный заплыв",
  triggerAfterLevel: 8,
  launch(sound, onDone) {
    const CW = 860, CH = 440;
    const PX = 130, PW = 46, PH = 38;
    const BONUS_SEC = 10;
    const COIN_BONUS = 5;
    const FISH_SKINS = new Array(
      { img: "swim_player_1.png", emoji: "🐠", fill: "#ffca28", stroke: "#fff8e1" },
      { img: "swim_player_2.png", emoji: "🐡", fill: "#ffb74d", stroke: "#ffe0b2" },
      { img: "swim_player_3.png", emoji: "🐟", fill: "#4fc3f7", stroke: "#e1f5fe" }
    );
    const chosenFish = FISH_SKINS[Math.floor(Math.random() * FISH_SKINS.length)];

    const TARGET_SEC = 60 + Math.floor(Math.random() * 121);

    let state = "ready";
    let py = CH / 2 - PH / 2;
    let vy = 0;
    const waterGravity = 560;
    const swimImpulse = -275;
    const maxFallSpeed = 290;
    const maxRiseSpeed = -340;

    let lives = 3;
    let extraBonusSec = 0;
    let coinPending = Math.random() < 0.5; // Шанс 50% на появление 1 монетки за всю игру
    const coinAtProgress = 0.2 + Math.random() * 0.65; // Появится между 20% и 85% пути
    let invulnUntil = 0;
    let elapsedSec = 0;
    let swimSpeed = 240;
    let nextSpawnX = CW + 120;
	let bgX = 0;

    let obstacles = new Array();
    let bubbles = new Array();
    let closed = false, rafId = null, timer = null, lastTs = 0;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, won ? (BONUS_SEC + extraBonusSec) : 0);
    };

    const stage = MG_UI.open("Подводный заплыв — Доплывите до берега!", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });
    MG_UI.setStatus(`❤️❤️❤️ | До берега: 0% | Награда: +${BONUS_SEC} с`, "#ffd54f");
    MG_UI.setHint("Кликните / коснитесь поля, чтобы плыть вверх", "#80deea");

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "background:#0a2e46;border:2px solid #1e6091;border-radius:6px;cursor:pointer;";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const waterGrad = ctx.createLinearGradient(0, 0, 0, CH);
    waterGrad.addColorStop(0, "#0e4d64");
    waterGrad.addColorStop(1, "#072233");

    const spawnBubble = (x, y, r = 4) => {
      bubbles.push({ x, y, r, vy: 45 + Math.random() * 45, alpha: 0.75 });
    };

    const doSwimStroke = () => {
      vy = Math.max(maxRiseSpeed, vy + swimImpulse);
      const sfx = ["babble1", "babble2", null][Math.floor(Math.random() * 3)];
      if (sfx) sound.playSfx(sfx);
      for (let i = 0; i < 3; i++) {
        spawnBubble(PX + 6 + Math.random() * 12, py + PH / 2 + (Math.random() * 14 - 7), 3 + Math.random() * 3);
      }
    };

    const spawnObstacle = () => {
      const progress = Math.min(1, elapsedSec / TARGET_SEC);
      const roll = Math.random();
      let coinY = CH / 2;

      if (roll < 0.65) {
        const gapH = Math.max(145, 195 - progress * 35);
        const minTop = 45;
        const maxTop = CH - 55 - gapH;
        const topH = minTop + Math.random() * Math.max(20, maxTop - minTop);
        const botY = topH + gapH;
        const w = 54;

        obstacles.push({ type: "hook", x: CW + 30, y: 0, w, h: topH });
        obstacles.push({ type: "reef", x: CW + 30, y: botY, w, h: CH - botY });
        coinY = topH + gapH / 2;
      } else {
        const baseY = 90 + Math.random() * (CH - 190);
        obstacles.push({
          type: "jelly",
          x: CW + 30,
          y: baseY,
          baseY,
          w: 38,
          h: 44,
          phase: Math.random() * Math.PI * 2
        });
        coinY = baseY > CH / 2 ? 75 : CH - 95;
      }

      const minStep = Math.max(260, 360 - progress * 70);
      const step = minStep + Math.random() * 160;
      nextSpawnX = CW + step;

      if (Math.random() < 0.65) {
        const uW = 63, uH = 39;
        obstacles.push({
          type: "urchin",
          x: CW + 30 + step * 0.5,
          y: CH - 18 - uH + 4,
          w: uW,
          h: uH
        });
      }

      // Единственная монетка за игру (+5 сек)
      if (coinPending && progress >= coinAtProgress) {
        coinPending = false;
        const cSize = 30;
        obstacles.push({
          type: "coin",
          x: CW + 30 + 27 - cSize / 2,
          y: coinY - cSize / 2,
          baseY: coinY - cSize / 2,
          w: cSize,
          h: cSize,
          phase: Math.random() * Math.PI * 2
        });
      }
    };

    const updateStatus = () => {
      const pct = Math.min(100, Math.floor((elapsedSec / TARGET_SEC) * 100));
      const hearts = "❤️".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, 3 - lives));
      const totalBonus = BONUS_SEC + extraBonusSec;
      MG_UI.setStatus(`${hearts} | До берега: ${pct}% | Награда: +${totalBonus} с`, "#ffd54f");
    };

        const drawScene = (now) => {
      const bgImg = MG_UI.getImage("swim_bg.png");
      if (bgImg) {
        const shift = Math.floor(bgX % CW);
        ctx.drawImage(bgImg, shift, 0, CW, CH);
        ctx.drawImage(bgImg, shift + CW, 0, CW, CH);
      } else {
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, 0, CW, CH);
      }

      ctx.fillStyle = "#e0f7fa";
      bubbles.forEach(b => {
        ctx.globalAlpha = Math.max(0, b.alpha);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      obstacles.forEach(o => {
        if (o.type === "hook") {
          const hookImg = MG_UI.getImage("hook.png");
          if (hookImg) {
            const aspect = hookImg.height / hookImg.width;
            const drawH = o.w * aspect;
            ctx.drawImage(hookImg, o.x, o.y + o.h - drawH, o.w, drawH);
          } else {
            ctx.fillStyle = "#90a4ae";
            ctx.fillRect(o.x, o.y, o.w, o.h);
          }
        } else if (o.type === "reef") {
          const weedImg = MG_UI.getImage("seaweed.png");
          if (weedImg) {
            const aspect = weedImg.height / weedImg.width;
            const drawH = o.w * aspect;
            ctx.drawImage(weedImg, o.x, o.y, o.w, drawH);
          } else {
            ctx.fillStyle = "#2e7d32";
            ctx.strokeStyle = "#66bb6a";
            ctx.lineWidth = 2;
            ctx.fillRect(o.x, o.y, o.w, o.h);
            ctx.strokeRect(o.x, o.y, o.w, o.h);
          }
        } else if (o.type === "urchin") {
          const urchinImg = MG_UI.getImage("urchin.png");
          if (urchinImg) {
            ctx.drawImage(urchinImg, o.x, o.y, o.w, o.h);
          } else {
            const cx = o.x + o.w / 2;
            const cy = o.y + o.h;
            ctx.strokeStyle = "#4a148c";
            ctx.lineWidth = 2;
            for (let i = 0; i <= 6; i++) {
              const ang = Math.PI + (Math.PI * i) / 6;
              ctx.beginPath();
              ctx.moveTo(cx, cy - 4);
              ctx.lineTo(cx + Math.cos(ang) * (o.w / 2 + 4), cy + Math.sin(ang) * (o.h + 4));
              ctx.stroke();
            }
            ctx.fillStyle = "#1a0033";
            ctx.beginPath();
            ctx.arc(cx, cy - 2, o.w / 2 - 3, Math.PI, 0);
            ctx.fill();
          }
        } else if (o.type === "coin") {
          const coinImg = MG_UI.getImage("coin.png");
          if (coinImg) {
            ctx.drawImage(coinImg, o.x, o.y, o.w, o.h);
          } else {
            const cx = o.x + o.w / 2;
            const cy = o.y + o.h / 2;
            ctx.fillStyle = "#ffd700";
            ctx.strokeStyle = "#ff8f00";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, o.w / 2 - 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#b26a00";
            ctx.font = "bold 13px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("+5", cx, cy + 1);
          }
        } else {
          ctx.fillStyle = "#e040fb";
          ctx.strokeStyle = "#f8bbd0";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(o.x + o.w / 2, o.y + 18, 18, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          for (let t = 0; t < 4; t++) {
            const tx = o.x + 8 + t * 7;
            ctx.beginPath();
            ctx.moveTo(tx, o.y + 18);
            ctx.lineTo(tx + Math.sin(o.phase + t) * 4, o.y + o.h);
            ctx.stroke();
          }
        }
      });

      ctx.fillStyle = "#c2b280";
      ctx.fillRect(0, CH - 18, CW, 18);
      ctx.fillStyle = "#a39161";
      ctx.fillRect(0, CH - 18, CW, 4);

      const isInvuln = now < invulnUntil;
      if (!isInvuln || Math.floor(now / 110) % 2 === 0) {
        const tilt = Math.max(-0.55, Math.min(0.65, vy / 480));
        ctx.save();
        ctx.translate(PX + PW / 2, py + PH / 2);
        ctx.rotate(tilt);

        const playerImg = MG_UI.getImage(chosenFish.img);
        if (playerImg) {
          ctx.drawImage(playerImg, -PW / 2, -PH / 2, PW, PH);
        } else {
          ctx.fillStyle = chosenFish.fill;
          ctx.strokeStyle = chosenFish.stroke;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, PW / 2, PH / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.scale(-1, 1);
          ctx.font = "26px 'Segoe UI Emoji', Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(chosenFish.emoji, 0, 0);
        }

        ctx.restore();
      }

      const pct = Math.min(1, elapsedSec / TARGET_SEC);
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(18, 12, CW - 36, 10);
      ctx.fillStyle = "#00e676";
      ctx.fillRect(18, 12, (CW - 36) * pct, 10);
    };
    const loop = (now) => {
      if (closed || state !== "playing") return;
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      elapsedSec += dt;
      updateStatus();

      if (elapsedSec >= TARGET_SEC) {
        state = "ended";
        drawScene(now);
        sound.playSfx("level_up");
        const totalBonus = BONUS_SEC + extraBonusSec;
        MG_UI.setHint(`Берег достигнут! Заплыв завершён! Награда: +${totalBonus} сек!`, "#00e676");
        timer = setTimeout(() => finish(true), 1700);
        return;
      }

      vy = Math.min(maxFallSpeed, vy + waterGravity * dt);
      py += vy * dt;

      if (py < 24) { py = 24; vy = 0; }
      if (py > CH - 18 - PH) { py = CH - 18 - PH; vy = 0; }

      const progress = elapsedSec / TARGET_SEC;
      swimSpeed = 240 + progress * 95;
	  bgX -= swimSpeed * 0.5 * dt;
      nextSpawnX -= swimSpeed * dt;
      if (nextSpawnX <= CW) spawnObstacle();

      obstacles.forEach(o => {
        o.x -= swimSpeed * dt;
        if (o.type === "jelly") {
          o.phase += dt * 3.5;
          o.y = o.baseY + Math.sin(o.phase) * 34;
        } else if (o.type === "coin") {
          o.phase += dt * 4;
          o.y = o.baseY + Math.sin(o.phase) * 6;
        }
      });
      obstacles = obstacles.filter(o => o.x + o.w > -40);

      if (Math.random() < 0.18) spawnBubble(PX + 10, py + PH / 2, 2 + Math.random() * 3);
      bubbles.forEach(b => { b.y -= b.vy * dt; b.x -= 35 * dt; b.alpha -= dt * 0.45; });
      bubbles = bubbles.filter(b => b.y > 0 && b.alpha > 0.05);

      // Подбор монетки
      const px1 = PX + 7, py1 = py + 6, px2 = PX + PW - 7, py2 = py + PH - 6;
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if (o.type === "coin") {
          if (px1 < o.x + o.w && px2 > o.x && py1 < o.y + o.h && py2 > o.y) {
            extraBonusSec += COIN_BONUS;
            sound.playSfx("match");
            obstacles.splice(i, 1);
            updateStatus();
          }
        }
      }

      // Столкновение с врагами и препятствиями
      if (now >= invulnUntil) {
        for (const o of obstacles) {
          if (o.type === "coin") continue;
          const ox1 = o.x + 4, oy1 = o.y + 4, ox2 = o.x + o.w - 4, oy2 = o.y + o.h - 4;
          if (px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1) {
            lives--;
            invulnUntil = now + 1500;
            sound.playSfx("error");
            updateStatus();
            if (lives <= 0) {
              state = "ended";
              drawScene(now);
              MG_UI.setHint("Персонаж выбился из сил! Бонус не начислен.", "#ff5252");
              timer = setTimeout(() => finish(false), 1700);
              return;
            }
            break;
          }
        }
      }

      drawScene(now);
      rafId = requestAnimationFrame(loop);
    };

    canvas.addEventListener("pointerdown", () => {
      if (closed || state === "ended") return;
      if (state === "ready") {
        state = "playing";
        lastTs = performance.now();
        MG_UI.setHint("Кликайте чаще, чтобы всплывать, или отпустите, чтобы опуститься глубже!", "#00e676");
        doSwimStroke();
        rafId = requestAnimationFrame(loop);
      } else if (state === "playing") {
        doSwimStroke();
      }
    });

        MG_UI.preload([...FISH_SKINS.map(f => f.img), "swim_bg.png", "hook.png", "seaweed.png", "urchin.png", "coin.png"], () => drawScene(performance.now()));
  }
});
