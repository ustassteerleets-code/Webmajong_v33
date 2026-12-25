window.WEB_MINIGAMES.push({
  title: "Попрыгун",
  triggerAfterLevel: 4,
  launch(sound, onDone) {
    const CW = 920, CH = 320, GROUND_Y = 265;
    const PX = 75, PW = 44, PH = 56, OW = 34;
    const THRESHOLD_SEC = 20;

    let state = "ready"; // "ready", "playing", "gameover"
    let playerY = GROUND_Y - PH;
    let velY = 0;
    const gravity = 2850;      // px/sec^2
    const jumpForce = -840;    // px/sec
    let jumpBufferUntil = 0;

    let obstacles = [];
    let nextGapPx = 300 + Math.random() * 200;
    let speed = 420;           // px/sec
    let startTime = 0;
    let elapsedSec = 0;
    let bonusEarned = 0;
    let groundOff = 0;
    let bgOff = 0;

    let closed = false, rafId = null, timer = null, lastTs = 0;

    const finish = (won, bonus) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, bonus);
    };

    const stage = MG_UI.open("Попрыгун", () => finish(false, 0));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });
    MG_UI.setStatus(`Время: 0.0 с | Бонус (после ${THRESHOLD_SEC} с): +0 с`);
    MG_UI.setHint("КЛИКНИТЕ ПО ПОЛЮ, чтобы начать и перепрыгивать препятствия!");

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.background = "#263238";
    canvas.style.border = "2px solid #37474f";
    canvas.style.borderRadius = "6px";
    canvas.style.cursor = "pointer";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const obsFiles = ["runner_obs.png", "runner_obs_2.png", "runner_obs_3.png", "runner_obs_4.png", "runner_obs_5.png"];
    const allFiles = ["runner_player.png", "runner_player_2.png", "runner_jump.png", "runner_ground.png", "runner_bg.png", ...obsFiles];

    const tryJump = () => {
      const groundTop = GROUND_Y - PH;
      if (playerY >= groundTop - 14) {
        playerY = groundTop;
        velY = jumpForce;
        jumpBufferUntil = 0;
        sound.playSfx("click");
      }
    };

    const drawScene = (crashed = false) => {
      ctx.clearRect(0, 0, CW, CH);

      const bgImg = MG_UI.getImage("runner_bg.png");
      if (bgImg) {
        const bx = Math.floor(bgOff);
        ctx.drawImage(bgImg, -bx, 0, CW, CH);
        ctx.drawImage(bgImg, CW - bx, 0, CW, CH);
      }

      const grImg = MG_UI.getImage("runner_ground.png");
      if (grImg) {
        const gx = Math.floor(groundOff);
        ctx.drawImage(grImg, -gx, GROUND_Y, CW, CH - GROUND_Y);
        ctx.drawImage(grImg, CW - gx, GROUND_Y, CW, CH - GROUND_Y);
      } else {
        ctx.strokeStyle = "#78909c";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        ctx.lineTo(CW, GROUND_Y);
        ctx.stroke();
      }

      // Препятствия
      obstacles.forEach(o => {
        const ox = Math.round(o.x);
        const oy = GROUND_Y - o.h;
        if (o.img) {
          ctx.drawImage(o.img, ox, oy, o.w, o.h);
        } else {
          ctx.fillStyle = "#e53935";
          ctx.strokeStyle = "#ffcdd2";
          ctx.lineWidth = 2;
          ctx.fillRect(ox, oy, o.w, o.h);
          ctx.strokeRect(ox, oy, o.w, o.h);
          ctx.font = "22px 'Segoe UI Emoji', Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(o.emoji, ox + o.w / 2, oy + o.h / 2);
        }
      });

      // Игрок
      const py = Math.round(playerY);
      const inAir = py < GROUND_Y - PH - 2;
      const runImgs = [MG_UI.getImage("runner_player.png"), MG_UI.getImage("runner_player_2.png")].filter(Boolean);
      const jumpImg = MG_UI.getImage("runner_jump.png");
      let pImg = null;
      if (inAir && jumpImg) pImg = jumpImg;
      else if (runImgs.length > 0) {
        const idx = state === "playing" ? Math.floor(elapsedSec / 0.12) % runImgs.length : 0;
        pImg = runImgs[idx];
      }

      if (pImg) {
        ctx.drawImage(pImg, PX, py, PW, PH);
      } else {
        ctx.fillStyle = crashed ? "#ff5252" : "#4fc3f7";
        ctx.strokeStyle = "#e1f5fe";
        ctx.lineWidth = 2;
        ctx.fillRect(PX, py, PW, PH);
        ctx.strokeRect(PX, py, PW, PH);
        ctx.font = "26px 'Segoe UI Emoji', Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(inAir ? "🦘" : "🏃", PX + PW / 2, py + PH / 2);
      }
    };

    const loop = (now) => {
      if (closed || state !== "playing") return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      elapsedSec = (now - startTime) / 1000;
      bonusEarned = Math.max(0, Math.floor(elapsedSec) - THRESHOLD_SEC);
      MG_UI.setStatus(
        `Время: ${elapsedSec.toFixed(1)} с | Бонус (после ${THRESHOLD_SEC} с): +${bonusEarned} с`,
        bonusEarned > 0 ? "#00e676" : "#ffd54f"
      );

      speed = elapsedSec <= THRESHOLD_SEC ? 420 : Math.min(920, 420 + (elapsedSec - THRESHOLD_SEC) * 16);

      playerY += velY * dt;
      velY += gravity * dt;
      const groundTop = GROUND_Y - PH;
      if (playerY >= groundTop) {
        playerY = groundTop;
        velY = 0;
        if (performance.now() <= jumpBufferUntil) tryJump();
      }

      groundOff = (groundOff + speed * dt) % CW;
      bgOff = (bgOff + speed * 0.3 * dt) % CW;

      if (obstacles.length === 0 || (CW - obstacles[obstacles.length - 1].x) >= nextGapPx) {
        const loadedObs = obsFiles.map(fn => MG_UI.getImage(fn)).filter(Boolean);
        const chosenImg = loadedObs.length > 0 ? loadedObs[Math.floor(Math.random() * loadedObs.length)] : null;
        const emojis = ["🌵", "🪨", "🔥", "🪵", "🚧"];
        obstacles.push({
          x: CW + 20,
          w: OW,
          h: [38, 46, 54][Math.floor(Math.random() * 3)],
          img: chosenImg,
          emoji: emojis[Math.floor(Math.random() * emojis.length)]
        });
        const minGap = 240 + (speed - 420) * 0.45;
        const maxGap = 540 + (speed - 420) * 0.65;
        nextGapPx = minGap + Math.random() * (maxGap - minGap);
      }

      obstacles.forEach(o => { o.x -= speed * dt; });
      obstacles = obstacles.filter(o => o.x + o.w > -20);

      // Столкновения
      const px1 = PX + 5, py1 = playerY + 5, px2 = PX + PW - 5, py2 = playerY + PH - 3;
      for (const o of obstacles) {
        const ox1 = o.x + 4, oy1 = GROUND_Y - o.h + 4, ox2 = o.x + o.w - 4, oy2 = GROUND_Y;
        if (px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1) {
          state = "gameover";
          drawScene(true);
          if (bonusEarned > 0) {
            sound.playSfx("match");
            MG_UI.setHint(`Столкновение на ${elapsedSec.toFixed(1)} с! Награда: +${bonusEarned} сек!`, "#00e676");
            timer = setTimeout(() => finish(true, bonusEarned), 1700);
          } else {
            sound.playSfx("error");
            MG_UI.setHint(`Вы продержались ${elapsedSec.toFixed(1)} с (нужно больше ${THRESHOLD_SEC} с).`, "#ff5252");
            timer = setTimeout(() => finish(false, 0), 1700);
          }
          return;
        }
      }

      drawScene(false);
      rafId = requestAnimationFrame(loop);
    };

    canvas.addEventListener("pointerdown", () => {
      if (closed) return;
      if (state === "ready") {
        state = "playing";
        startTime = performance.now();
        lastTs = startTime;
        MG_UI.setHint("Кликайте по полю, чтобы прыгать!", "#00e676");
        tryJump();
        rafId = requestAnimationFrame(loop);
      } else if (state === "playing") {
        jumpBufferUntil = performance.now() + 120;
        tryJump();
      }
    });

    MG_UI.preload(allFiles, () => drawScene(false));
  }
});
