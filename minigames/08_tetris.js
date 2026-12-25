window.WEB_MINIGAMES.push({
  title: "Волк ловит яйца",
  triggerAfterLevel: 15,
  launch(sound, onDone) {
    const CW = 860, CH = 520;
    const WOLF_W = 150, WOLF_H = 240, HEN_W = 76, HEN_H = 76, EGG_W = 30, EGG_H = 36;
    const EGG_STEPS = 6, MAX_LIVES = 3;

    const CHUTES = {
      TL: { hen: new Array(65, 90),  start: new Array(105, 130), end: new Array(275, 265), side: "L" },
      BL: { hen: new Array(65, 275),  start: new Array(105, 290), end: new Array(275, 385), side: "L" },
      TR: { hen: new Array(795, 90), start: new Array(755, 130), end: new Array(585, 265), side: "R" },
      BR: { hen: new Array(795, 275), start: new Array(755, 290), end: new Array(585, 385), side: "R" }
    };

    let wolfPos = "TL";
    let caughtCount = 0;
    let lives = MAX_LIVES;
    let eggs = [];
    let brokenEffects = [];
    const henLayTimers = { TL: 0, BL: 0, TR: 0, BR: 0 };

    let startTime = performance.now();
    let lastFrameTime = startTime;
    let lastSpawnTime = 0;
    let gameOver = false, closed = false, rafId = null, timer = null;

    const finish = (won, bonus) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, bonus);
    };

    const stage = MG_UI.open("Волк ловит яйца", () => {
      const b = Math.floor(caughtCount / 3);
      finish(b > 0, b);
    });
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });
    MG_UI.setStatus("🥚 Поймано: 0 | ⏳ Бонус (1 сек за 3 яйца): +0 с | ❤️❤️❤️");
    MG_UI.setHint("Кликайте / касайтесь нужной четверти экрана, чтобы ловить яйца!");

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.background = "#263238";
    canvas.style.border = "2px solid #37474f";
    canvas.style.borderRadius = "6px";
    canvas.style.cursor = "pointer";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const drawMirrored = (img, cx, cy, w, h, flipX) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    };

    const drawScene = () => {
      ctx.clearRect(0, 0, CW, CH);
      const bgImg = MG_UI.getImage("wolf_bg.png");
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, CW, CH);
      } else {
        ctx.fillStyle = "#3e2723";
        ctx.fillRect(0, CH - 45, CW, 45);
      }

      // Насесты, лотки и курицы
      Object.entries(CHUTES).forEach(([cid, cfg]) => {
        const [hx, hy] = cfg.hen;
        const [sx, sy] = cfg.start;
        const [ex, ey] = cfg.end;
        const isRight = cfg.side === "R";

        if (!bgImg) {
          ctx.strokeStyle = "#8d6e63";
          ctx.lineWidth = 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(sx, sy + 14);
          ctx.lineTo(ex, ey + 14);
          ctx.stroke();
        }

        const isLaying = henLayTimers[cid] > 0;
        const henImg = (isLaying && MG_UI.getImage("hen_lay.png")) || MG_UI.getImage("hen_idle.png");
        if (henImg) {
          drawMirrored(henImg, hx, hy, HEN_W, HEN_H, isRight);
        } else {
          ctx.fillStyle = isLaying ? "#fff59d" : "#ffe082";
          ctx.strokeStyle = "#f57f17";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = "30px 'Segoe UI Emoji', Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🐔", hx, hy);
        }
      });

      // Волк (2 спрайта: верх/низ, зеркалится вправо)
      const isRight = CHUTES[wolfPos].side === "R";
      const isTop = wolfPos.startsWith("T");
      const wolfX = CW / 2 + (isRight ? 80 : -80);
      const wolfY = CH - WOLF_H / 2 - 20;
      const wolfImg = MG_UI.getImage(isTop ? "wolf_top.png" : "wolf_bottom.png");

      if (wolfImg) {
        drawMirrored(wolfImg, wolfX, wolfY, WOLF_W, WOLF_H, isRight);
      } else {
        ctx.fillStyle = "#546e7a";
        ctx.strokeStyle = "#b0bec5";
        ctx.lineWidth = 2;
        ctx.fillRect(wolfX - 55, wolfY - 70, 110, 150);
        ctx.strokeRect(wolfX - 55, wolfY - 70, 110, 150);
        ctx.font = "46px 'Segoe UI Emoji', Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🐺", wolfX, wolfY);
        const [bx, by] = CHUTES[wolfPos].end;
        ctx.fillStyle = "#d84315";
        ctx.beginPath();
        ctx.arc(bx + (isRight ? 15 : -15), by, 26, 0, Math.PI);
        ctx.fill();
      }

      // Яйца (плавное качение и смена 6 фаз из атласа)
      eggs.forEach(egg => {
        const cfg = CHUTES[egg.chute];
        const [sx, sy] = cfg.start;
        const [ex, ey] = cfg.end;
        const t = Math.min(1, egg.progress);
        const cx = sx + (ex - sx) * t;
        const cy = sy + (ey - sy) * t;

        // Стало (крутится в 2 раза быстрее — 2 полных оборота по лотку):
        const spins = 2; // 2 = в 2 раза быстрее, 3 = в 3 раза быстрее
        const rawStep = Math.floor(t * EGG_STEPS * spins) % EGG_STEPS;
        const frameIdx = cfg.side === "L" ? rawStep : (EGG_STEPS - 1 - rawStep);

        const eggsAtlas = MG_UI.getImage("eggs_atlas.png");
        if (eggsAtlas) {
          const frameW = eggsAtlas.width / 6;
          const frameH = eggsAtlas.height;
          const srcX = frameIdx * frameW;
          ctx.drawImage(eggsAtlas, srcX, 0, frameW, frameH, cx - EGG_W / 2, cy - EGG_H / 2, EGG_W, EGG_H);
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 11, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Разбитые яйца
      const brokenImg = MG_UI.getImage("egg_broken.png");
      brokenEffects.forEach(eff => {
        if (brokenImg) {
          ctx.drawImage(brokenImg, eff.x - 22, eff.y - 14, 44, 28);
        } else {
          ctx.font = "24px 'Segoe UI Emoji', Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🍳", eff.x, eff.y);
        }
      });
    };
    const loop = (now) => {
      if (closed || gameOver) return;
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      const elapsedSec = (now - startTime) / 1000;
      const tier = Math.floor(elapsedSec / 5);
      const spawnInt = Math.max(380, 1350 - tier * 110);
      const stepInt = Math.max(160, 420 - tier * 25);
      const rollDurationSec = (stepInt * EGG_STEPS) / 1000;

      if (now - lastSpawnTime >= spawnInt) {
        lastSpawnTime = now;
        const busy = new Set(eggs.filter(e => e.progress < 0.18).map(e => e.chute));
        const free = Object.keys(CHUTES).filter(k => !busy.has(k));
        if (free.length > 0) {
          const cid = free[Math.floor(Math.random() * free.length)];
          eggs.push({ chute: cid, progress: 0 });
          henLayTimers[cid] = 8;
        }
      }

      const nextEggs = [];
      eggs.forEach(egg => {
        egg.progress += dt / rollDurationSec;
        if (egg.progress < 1) {
          nextEggs.push(egg);
        } else if (wolfPos === egg.chute) {
          caughtCount++;
          sound.playSfx("match");
        } else {
          lives--;
          sound.playSfx("error");
          const cfg = CHUTES[egg.chute];
          brokenEffects.push({ x: cfg.end[0] + (cfg.side === "L" ? -25 : 25), y: CH - 35, ttl: 18 });
        }
      });
      eggs = nextEggs;

      Object.keys(henLayTimers).forEach(k => {
        if (henLayTimers[k] > 0) henLayTimers[k]--;
      });
      if (brokenEffects.length > 0) {
        brokenEffects.forEach(e => e.ttl--);
        brokenEffects = brokenEffects.filter(e => e.ttl > 0);
      }

      const bonusSec = Math.floor(caughtCount / 3);
      const hearts = "❤️".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, MAX_LIVES - lives));
      MG_UI.setStatus(`🥚 Поймано: ${caughtCount} | ⏳ Бонус: +${bonusSec} с | ${hearts}`);

      if (lives <= 0) {
        gameOver = true;
        drawScene();
        if (bonusSec > 0) {
          MG_UI.setHint(`Игра окончена! Вы поймали ${caughtCount} яиц и заработали +${bonusSec} сек!`, "#00e676");
          timer = setTimeout(() => finish(true, bonusSec), 1900);
        } else {
          MG_UI.setHint(`Поймано ${caughtCount} яиц (нужно минимум 3 для бонуса).`, "#ff5252");
          timer = setTimeout(() => finish(false, 0), 1900);
        }
        return;
      }

      drawScene();
      rafId = requestAnimationFrame(loop);
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (closed || gameOver) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (CW / rect.width);
      const my = (e.clientY - rect.top) * (CH / rect.height);
      const pos = `${my < CH / 2 ? "T" : "B"}${mx < CW / 2 ? "L" : "R"}`;
      if (wolfPos !== pos) {
        wolfPos = pos;
        sound.playSfx("click");
        drawScene();
      }
    });

    const files = ["wolf_bg.png", "wolf_top.png", "wolf_bottom.png", "hen_idle.png", "hen_lay.png", "eggs_atlas.png"];
    MG_UI.preload(files, () => {
      lastFrameTime = performance.now();
      drawScene();
      rafId = requestAnimationFrame(loop);
    });
  }
});

