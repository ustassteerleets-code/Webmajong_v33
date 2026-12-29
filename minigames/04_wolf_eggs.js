window.WEB_MINIGAMES.push({
  title: "Напёрстки",
  triggerAfterLevel: 6,
  launch(sound, onDone) {
    const ROUNDS = [
      { cards: 4, swaps: 8,  durationMs: 520, label: "Уровень 1/4: Низкая скорость" },
      { cards: 5, swaps: 12, durationMs: 400, label: "Уровень 2/4: Средняя скорость" },
      { cards: 6, swaps: 15, durationMs: 250, label: "Уровень 3/4: Высокая скорость" },
      { cards: 6, swaps: 20, durationMs: 190, label: "Уровень 4/4: Очень высокая скорость" }
    ];
    const BONUS_SEC = 5;
    const CW = 86, CH = 112;
    let roundIdx = 0, cards = [], state = "idle", closed = false, rafId = null, timer = null;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, won ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Напёрстки", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });

    const canvas = document.createElement("canvas");
    canvas.width = 660;
    canvas.height = 260;
    canvas.style.background = "#263238";
    canvas.style.border = "2px solid #37474f";
    canvas.style.borderRadius = "6px";
    canvas.style.cursor = "pointer";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const drawCards = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cardAtlas = MG_UI.getImage("one_card.png");
      const emptyImg = MG_UI.getImage("thimble_empty.png");

      // Вычисляем ширину половины атласа (если картинка загрузилась)
      const halfW = cardAtlas ? Math.floor(cardAtlas.width / 2) : 0;
      const fullH = cardAtlas ? cardAtlas.height : 0;

      cards.forEach(c => {
        const x = Math.round(c.x - CW / 2);
        const y = Math.round(c.y - CH / 2);
        
        if (!c.faceUp) {
          // Закрытая карта (левая половина атласа: x от 0 до halfW)
          if (cardAtlas && halfW > 0) {
            ctx.drawImage(cardAtlas, 0, 0, halfW, fullH, x, y, CW, CH);
          } else {
            ctx.fillStyle = "#1a237e";
            ctx.strokeStyle = "#5c6bc0";
            ctx.lineWidth = 2;
            ctx.fillRect(x, y, CW, CH);
            ctx.strokeRect(x, y, CW, CH);
            ctx.fillStyle = "#9fa8da";
            ctx.font = "bold 28px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("?", c.x, c.y);
          }
        } else if (c.isTarget) {
          // Открытая призовая карта (правая половина атласа: x от halfW до конца)
          if (cardAtlas && halfW > 0) {
            ctx.drawImage(cardAtlas, halfW, 0, halfW, fullH, x, y, CW, CH);
          } else {
            ctx.fillStyle = "#fff8e1";
            ctx.strokeStyle = "#ffb300";
            ctx.lineWidth = 3;
            ctx.fillRect(x, y, CW, CH);
            ctx.strokeRect(x, y, CW, CH);
            ctx.fillStyle = "#d84315";
            ctx.font = "36px 'Segoe UI Emoji', Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🀄", c.x, c.y);
          }
        } else {
          // Открытая пустая карта
          ctx.fillStyle = "#eceff1";
          ctx.strokeStyle = "#90a4ae";
          ctx.lineWidth = 2;
          ctx.fillRect(x, y, CW, CH);
          ctx.strokeRect(x, y, CW, CH);
          if (emptyImg) {
            ctx.drawImage(emptyImg, x + 5, y + 5, CW - 10, CH - 10);
          } else {
            ctx.fillStyle = "#78909c";
            ctx.font = "bold 26px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("✖", c.x, c.y);
          }
        }
      });
    };


    const runSwap = (swapNum) => {
      if (closed) return;
      const cfg = ROUNDS[roundIdx];
      if (swapNum >= cfg.swaps) {
        state = "pick";
        MG_UI.setHint("Где призовая фишка? Нажмите на карту!", "#00e676");
        return;
      }
      const n = cards.length;
      const tIdx = cards.findIndex(c => c.isTarget);
      let idxA, idxB;
      if (Math.random() < 0.7) {
        idxA = tIdx;
        const others = cards.map((_, i) => i).filter(i => i !== tIdx);
        idxB = others[Math.floor(Math.random() * others.length)];
      } else {
        idxA = Math.floor(Math.random() * n);
        do { idxB = Math.floor(Math.random() * n); } while (idxB === idxA);
      }

      const sax = cards[idxA].x, say = cards[idxA].y;
      const sbx = cards[idxB].x, sby = cards[idxB].y;
      const arcH = (swapNum % 2 === 0) ? 48 : -48;
      const t0 = performance.now();

      const stepAnim = (now) => {
        if (closed) return;
        const t = Math.min(1, (now - t0) / cfg.durationMs);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
        const arc = Math.sin(Math.PI * t) * arcH;

        cards[idxA].x = sax + (sbx - sax) * ease;
        cards[idxA].y = say + arc;
        cards[idxB].x = sbx + (sax - sbx) * ease;
        cards[idxB].y = sby - arc;
        drawCards();

        if (t < 1) {
          rafId = requestAnimationFrame(stepAnim);
        } else {
          cards[idxA].x = sbx; cards[idxA].y = sby;
          cards[idxB].x = sax; cards[idxB].y = say;
          drawCards();
          timer = setTimeout(() => runSwap(swapNum + 1), 40);
        }
      };
      rafId = requestAnimationFrame(stepAnim);
    };

    const startRound = (rIdx) => {
      if (closed) return;
      roundIdx = rIdx;
      const cfg = ROUNDS[rIdx];
      MG_UI.setStatus(cfg.label, "#ffd54f");
      MG_UI.setHint("Запомните призовую фишку!", "#80deea");
      state = "preview";

      const spacing = canvas.width / (cfg.cards + 1);
      const targetI = Math.floor(Math.random() * cfg.cards);
      cards = Array.from({ length: cfg.cards }, (_, i) => ({
        x: spacing * (i + 1),
        y: canvas.height / 2,
        isTarget: i === targetI,
        faceUp: true
      }));
      drawCards();

      timer = setTimeout(() => {
        if (closed) return;
        sound.playSfx("click");
        cards.forEach(c => c.faceUp = false);
        drawCards();
        MG_UI.setHint("Следите за перемешиванием...", "#ffd54f");
        state = "shuffling";
        timer = setTimeout(() => runSwap(0), 350);
      }, 1700);
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (state !== "pick" || closed) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const hit = cards.findIndex(c => Math.abs(mx - c.x) <= CW / 2 && Math.abs(my - c.y) <= CH / 2);
      if (hit === -1) return;

      state = "result";
      cards.forEach(c => c.faceUp = true);
      drawCards();

      if (cards[hit].isTarget) {
        sound.playSfx("match");
        if (roundIdx + 1 < ROUNDS.length) {
          MG_UI.setHint("Верно! Переходим к следующему раунду...", "#00e676");
          timer = setTimeout(() => startRound(roundIdx + 1), 1000);
        } else {
          MG_UI.setHint(`Победа во всех 4 раундах! Награда: +${BONUS_SEC} сек!`, "#00e676");
          timer = setTimeout(() => finish(true), 1400);
        }
      } else {
        sound.playSfx("error");
        MG_UI.setHint("Не угадали! Бонус не начислен.", "#ff5252");
        timer = setTimeout(() => finish(false), 1400);
      }
    });

    MG_UI.preload(["one_card.png", "thimble_empty.png"], () => startRound(0));
  }
});
