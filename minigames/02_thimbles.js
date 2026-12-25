window.WEB_MINIGAMES.push({
  title: "Запомни карты",
  triggerAfterLevel: 3,
  launch(sound, onDone) {
    const ROUNDS = [
      { pairs: 4, cols: 4, previewSec: 4, maxMistakes: 3, label: "Уровень 1/3: 8 карт" },
      { pairs: 5, cols: 5, previewSec: 5, maxMistakes: 3, label: "Уровень 2/3: 10 карт" },
      { pairs: 6, cols: 4, previewSec: 7, maxMistakes: 4, label: "Уровень 3/3: 12 карт" }
    ];
    const TYPES = [
      ["mem_1.png", "🀄", "#B71C1C", "#FFEBEE"],
      ["mem_2.png", "💎", "#006064", "#E0F7FA"],
      ["mem_3.png", "👑", "#4A148C", "#F3E5F5"],
      ["mem_4.png", "🍀", "#33691E", "#DCEDC8"],
      ["mem_5.png", "🔥", "#E65100", "#FFF3E0"],
      ["mem_6.png", "🦋", "#00838F", "#E0F7FA"]
    ];
    const BONUS_SEC = 10;
    let timer = null;
    let closed = false;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, won ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Запомни карты", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; clearTimeout(timer); });

    const gridBox = document.createElement("div");
    gridBox.style.display = "grid";
    gridBox.style.gap = "12px";
    gridBox.style.padding = "10px";
    stage.appendChild(gridBox);

    const startRound = (rIdx) => {
      if (closed) return;
      const cfg = ROUNDS[rIdx];
      const total = cfg.pairs * 2;
      let locked = true;
      let mistakes = 0;
      let flipped = [];
      const matched = new Set();

      const chosen = [...TYPES].sort(() => Math.random() - 0.5).slice(0, cfg.pairs);
      const cards = chosen.concat(chosen).sort(() => Math.random() - 0.5);

      gridBox.innerHTML = "";
      gridBox.style.gridTemplateColumns = `repeat(${cfg.cols}, 74px)`;

      const btns = cards.map((card, idx) => {
        const btn = document.createElement("button");
        btn.style.width = "74px";
        btn.style.height = "92px";
        btn.style.borderRadius = "6px";
        btn.style.border = "2px solid #5c6bc0";
        btn.style.fontSize = "30px";
        btn.style.fontWeight = "bold";
        btn.style.cursor = "pointer";
        btn.style.backgroundSize = "contain";
        btn.style.backgroundRepeat = "no-repeat";
        btn.style.backgroundPosition = "center";
        gridBox.appendChild(btn);
        return btn;
      });

      const showFace = (i, isMatch = false) => {
        const [fn, sym, fg, bg] = cards[i];
        const img = MG_UI.getImage(fn);
        btns[i].style.backgroundColor = isMatch ? "#b9f6ca" : bg;
        btns[i].style.borderColor = isMatch ? "#00c853" : "#ffb300";
        if (img) {
          btns[i].style.backgroundImage = `url("tiles/${fn}")`;
          btns[i].textContent = "";
        } else {
          btns[i].style.backgroundImage = "none";
          btns[i].style.color = fg;
          btns[i].textContent = sym;
        }
      };

      const hideFace = (i) => {
        const back = MG_UI.getImage("mem_back.png");
        btns[i].style.backgroundColor = "#1a237e";
        btns[i].style.borderColor = "#5c6bc0";
        if (back) {
          btns[i].style.backgroundImage = `url("tiles/mem_back.png")`;
          btns[i].textContent = "";
        } else {
          btns[i].style.backgroundImage = "none";
          btns[i].style.color = "#9fa8da";
          btns[i].textContent = "?";
        }
      };

      btns.forEach((btn, idx) => {
        btn.onclick = () => {
          if (locked || matched.has(idx) || flipped.includes(idx)) return;
          sound.playSfx("click");
          showFace(idx);
          flipped.push(idx);
          if (flipped.length === 2) {
            locked = true;
            const [a, b] = flipped;
            if (cards[a][0] === cards[b][0]) {
              timer = setTimeout(() => {
                sound.playSfx("match");
                matched.add(a); matched.add(b);
                showFace(a, true); showFace(b, true);
                flipped = []; locked = false;
                if (matched.size === total) {
                  sound.playSfx("level_up");
                  if (rIdx + 1 < ROUNDS.length) {
                    locked = true;
                    MG_UI.setHint("Отлично! Переходим на следующий уровень...", "#00e676");
                    timer = setTimeout(() => startRound(rIdx + 1), 900);
                  } else {
                    alert(`Победа! Все 3 уровня пройдены! Бонус: +${BONUS_SEC} сек!`);
                    finish(true);
                  }
                }
              }, 260);
            } else {
              timer = setTimeout(() => {
                sound.playSfx("error");
                mistakes++;
                hideFace(a); hideFace(b);
                flipped = [];
                if (mistakes >= cfg.maxMistakes) {
                  alert(`Попытки закончились (${mistakes}/${cfg.maxMistakes}).`);
                  finish(false);
                } else {
                  locked = false;
                  MG_UI.setHint(`Не совпало! Ошибок: ${mistakes}/${cfg.maxMistakes}`, "#ffab91");
                }
              }, 520);
            }
          }
        };
      });

      cards.forEach((_, i) => showFace(i));
      let sec = cfg.previewSec;
      const tick = () => {
        if (closed) return;
        if (sec > 0) {
          MG_UI.setStatus(`${cfg.label} — Запоминайте: ${sec} сек...`, "#00e676");
          MG_UI.setHint(`Награда за 3 уровня: +${BONUS_SEC} сек к уровням`);
          sec--;
          timer = setTimeout(tick, 1000);
        } else {
          cards.forEach((_, i) => hideFace(i));
          locked = false;
          MG_UI.setStatus(cfg.label, "#ffd54f");
          MG_UI.setHint(`Найдите все пары! Ошибок: 0/${cfg.maxMistakes}`, "#81d4fa");
        }
      };
      tick();
    };

    MG_UI.preload(["mem_back.png", ...TYPES.map(t => t[0])], () => startRound(0));
  }
});
