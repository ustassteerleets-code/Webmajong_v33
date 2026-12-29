window.WEB_MINIGAMES.push({
  title: "Запомни фишки",
  triggerAfterLevel: 3,
  launch(sound, onDone) {
    const ROUNDS = [
      { pairs: 4, cols: 4, previewSec: 4, maxMistakes: 3, label: "Уровень 1/3: 8 карт" },
      { pairs: 5, cols: 5, previewSec: 5, maxMistakes: 3, label: "Уровень 2/3: 10 карт" },
      { pairs: 6, cols: 4, previewSec: 7, maxMistakes: 4, label: "Уровень 3/3: 12 карт" }
    ];
    const ATLASES = ["atlas_2.png", "atlas_3.png", "atlas_4.png", "atlas_5.png"];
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

    const showResultOverlay = (won, title, msg) => {
      const overlay = document.createElement("div");
      overlay.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.85);display:flex;align-items:center;justify-content:center;z-index:20;border-radius:6px;";
      overlay.innerHTML = `
        <div style="background:#1c2833;border:2px solid ${won ? "#00e676" : "#ff5252"};border-radius:12px;padding:18px 24px;text-align:center;width:300px;font-family:Arial,sans-serif;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,0.6);">
          <h3 style="margin:0 0 8px;color:${won ? "#00e676" : "#ff5252"};font-size:18px;">${title}</h3>
          <p style="margin:0 0 14px;color:#eceff1;font-size:14px;">${msg}</p>
          <button id="mem-res-ok" style="padding:8px 24px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:${won ? "#2e7d32" : "#0288d1"};color:#fff;">ОК</button>
        </div>
      `;
      stage.style.position = "relative";
      stage.appendChild(overlay);
      overlay.querySelector("#mem-res-ok").onclick = () => {
        sound.playSfx("click");
        finish(won);
      };
    };

    const startRound = (rIdx) => {
      if (closed) return;
      const cfg = ROUNDS[rIdx];
      const total = cfg.pairs * 2;
      let locked = true;
      let mistakes = 0;
      let flipped = [];
      const matched = new Set();

      const loadedAtlases = ATLASES.filter(name => MG_UI.getImage(name));
      const chosenAtlas = loadedAtlases.length > 0
        ? loadedAtlases[Math.floor(Math.random() * loadedAtlases.length)]
        : null;
      const hasBack = !!MG_UI.getImage("one_card.png");

      const indices = Array.from({ length: 24 }, (_, i) => i)
        .sort(() => Math.random() - 0.5)
        .slice(0, cfg.pairs);

      const cards = indices.concat(indices).sort(() => Math.random() - 0.5);

      gridBox.innerHTML = "";
      gridBox.style.gridTemplateColumns = `repeat(${cfg.cols}, 74px)`;

      const btns = cards.map(() => {
        const btn = document.createElement("button");
        btn.style.width = "74px";
        btn.style.height = "92px";
        btn.style.padding = "0";
        btn.style.borderRadius = "6px";
        btn.style.border = "none";
        btn.style.boxShadow = "none";
        btn.style.fontSize = "26px";
        btn.style.fontWeight = "bold";
        btn.style.cursor = "pointer";
        btn.style.backgroundRepeat = "no-repeat";
        gridBox.appendChild(btn);
        return btn;
      });

      const showFace = (i, isMatch = false) => {
        const tileIdx = cards[i];
        if (chosenAtlas) {
          const col = tileIdx % 6;
          const row = Math.floor(tileIdx / 6);
          btns[i].style.backgroundColor = "transparent";
          btns[i].style.backgroundImage = `url("tiles/${chosenAtlas}")`;
          btns[i].style.backgroundSize = "600% 400%";
          btns[i].style.backgroundPosition = `${col * 20}% ${(row * 100 / 3).toFixed(2)}%`;
          btns[i].style.outline = isMatch ? "3px solid #00e676" : "none";
          btns[i].textContent = "";
        } else {
          btns[i].style.backgroundColor = isMatch ? "#b9f6ca" : "#eceff1";
          btns[i].style.backgroundImage = "none";
          btns[i].style.color = "#263238";
          btns[i].textContent = `#${tileIdx + 1}`;
        }
      };

      const hideFace = (i) => {
        btns[i].style.outline = "none";
        if (hasBack) {
          btns[i].style.backgroundColor = "transparent";
          btns[i].style.backgroundImage = `url("tiles/one_card.png")`;
          btns[i].style.backgroundSize = "200% 100%";
          btns[i].style.backgroundPosition = "0% 0%";
          btns[i].textContent = "";
        } else {
          btns[i].style.backgroundColor = "#1a237e";
          btns[i].style.backgroundImage = "none";
          btns[i].style.outline = "2px solid #5c6bc0";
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
            if (cards[a] === cards[b]) {
              timer = setTimeout(() => {
                sound.playSfx("match");
                matched.add(a); matched.add(b);
                showFace(a, true); showFace(b, true);
                flipped = []; locked = false;
                if (matched.size === total) {
                  sound.playSfx("level_win");
                  if (rIdx + 1 < ROUNDS.length) {
                    locked = true;
                    MG_UI.setHint("Отлично! Переходим на следующий уровень...", "#00e676");
                    timer = setTimeout(() => startRound(rIdx + 1), 900);
                  } else {
                    showResultOverlay(true, "🎉 Победа!", `Все 3 уровня пройдены! Бонус: +${BONUS_SEC} сек!`);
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
                  showResultOverlay(false, "💥 Попытки закончились", `Допущено ошибок: ${mistakes}/${cfg.maxMistakes}. Бонус не начислен.`);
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

    MG_UI.preload(["one_card.png", ...ATLASES], () => startRound(0));
  }
});
