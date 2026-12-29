window.WEB_MINIGAMES.push({
  title: "Пятнашки",
  triggerAfterLevel: 9,
  launch(sound, onDone) {
    const SIZE = 4;
    const TOTAL = SIZE * SIZE;
    const BONUS_SEC = 45;
    const TILE_PX = 82;

    // Список атласов 4x4 в папке tiles/ (выбирается случайный при старте)
    const ATLAS_LIST = ["fifteen_atlas_1.png", "fifteen_atlas_2.png", "fifteen_atlas_3.png"];
    const chosenAtlas = ATLAS_LIST[Math.floor(Math.random() * ATLAS_LIST.length)];
    let hasAtlas = false;

    let board = new Array(TOTAL);
    let moves = 0;
    let closed = false;
    let timer = null;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, won ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Пятнашки — Соберите числа от 1 до 15", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; clearTimeout(timer); });
    MG_UI.setStatus(`Ходов: 0 | Награда за сборку: +${BONUS_SEC} с`, "#ffd54f");
    MG_UI.setHint("Нажимайте на костяшки рядом с пустым полем, чтобы выстроить 1–15 по порядку!", "#80deea");

    const gridBox = document.createElement("div");
    gridBox.style.display = "grid";
    gridBox.style.gridTemplateColumns = `repeat(4, ${TILE_PX}px)`;
    gridBox.style.gap = "8px";
    gridBox.style.padding = "12px";
    gridBox.style.background = "#141a1f";
    gridBox.style.border = "2px solid #37474f";
    gridBox.style.borderRadius = "8px";
    stage.appendChild(gridBox);

    // Инициализируем собранное поле: 1..15 и 0 (пустая клетка в конце)
    for (let i = 0; i < TOTAL - 1; i++) board[i] = i + 1;
    board[TOTAL - 1] = 0;

    // Перемешиваем 220 случайными легальными ходами
    let emptyIdx = TOTAL - 1;
    let prevIdx = -1;
    for (let step = 0; step < 220; step++) {
      const er = Math.floor(emptyIdx / SIZE);
      const ec = emptyIdx % SIZE;
      const neighbors = [];
      if (er > 0) neighbors.push(emptyIdx - SIZE);
      if (er < SIZE - 1) neighbors.push(emptyIdx + SIZE);
      if (ec > 0) neighbors.push(emptyIdx - 1);
      if (ec < SIZE - 1) neighbors.push(emptyIdx + 1);

      const filtered = neighbors.filter(idx => idx !== prevIdx);
      const pick = filtered[Math.floor(Math.random() * filtered.length)];
      board[emptyIdx] = board[pick];
      board[pick] = 0;
      prevIdx = emptyIdx;
      emptyIdx = pick;
    }

    const isSolved = () => {
      for (let i = 0; i < TOTAL - 1; i++) {
        if (board[i] !== i + 1) return false;
      }
      return board[TOTAL - 1] === 0;
    };

    const render = (won = false) => {
      gridBox.innerHTML = "";
      for (let idx = 0; idx < TOTAL; idx++) {
        const val = board[idx];
        const cell = document.createElement("button");
        cell.style.width = `${TILE_PX}px`;
        cell.style.height = `${TILE_PX}px`;
        cell.style.borderRadius = "6px";
        cell.style.fontSize = "28px";
        cell.style.fontWeight = "bold";
        cell.style.border = "2px solid #546e7a";
        cell.style.transition = "transform 0.06s ease";
        cell.style.position = "relative";
        cell.style.overflow = "hidden";

        if (val === 0) {
          cell.style.background = "#0d1318";
          cell.style.borderColor = "#263238";
          cell.style.cursor = "default";
          cell.textContent = "";
        } else {
          const inPlace = (val === idx + 1);
          cell.style.borderColor = won ? "#00e676" : (inPlace ? "#ffd54f" : "#64b5f6");
          cell.style.cursor = won ? "default" : "pointer";

          if (hasAtlas) {
            // Вырезаем нужный квадрат из атласа 4x4 по номеру костяшки (val - 1)
            const origCol = (val - 1) % SIZE;
            const origRow = Math.floor((val - 1) / SIZE);
            cell.style.border = "none";
            cell.style.backgroundColor = "#141a1f";
            cell.style.backgroundImage = `url("tiles/${chosenAtlas}")`;
            cell.style.backgroundSize = `${TILE_PX * SIZE}px ${TILE_PX * SIZE}px`;
            cell.style.backgroundPosition = `-${origCol * TILE_PX}px -${origRow * TILE_PX}px`;
            cell.textContent = "";
          } else {

            cell.style.background = won ? "#2e7d32" : (inPlace ? "#f57f17" : "#1565c0");
            cell.style.color = "#ffffff";
            cell.textContent = String(val);
          }

          if (!won) {
            cell.onclick = () => {
              if (closed) return;
              const eIdx = board.indexOf(0);
              const r1 = Math.floor(idx / SIZE), c1 = idx % SIZE;
              const r2 = Math.floor(eIdx / SIZE), c2 = eIdx % SIZE;

              if (r1 === r2 && c1 !== c2) {
                const step = c1 < c2 ? -1 : 1;
                for (let c = c2; c !== c1; c += step) {
                  board[r1 * SIZE + c] = board[r1 * SIZE + (c + step)];
                }
                board[idx] = 0;
              } else if (c1 === c2 && r1 !== r2) {
                const step = r1 < r2 ? -1 : 1;
                for (let r = r2; r !== r1; r += step) {
                  board[r * SIZE + c1] = board[(r + step) * SIZE + c1];
                }
                board[idx] = 0;
              } else {
                return;
              }

              moves++;
              sound.playSfx("click");
              MG_UI.setStatus(`Ходов: ${moves} | Награда за сборку: +${BONUS_SEC} с`, "#ffd54f");

              if (isSolved()) {
                sound.playSfx("level_win");
                render(true);
                MG_UI.setHint(`Поздравляем! Собрано за ${moves} ходов! Награда: +${BONUS_SEC} сек!`, "#00e676");
                timer = setTimeout(() => finish(true), 1600);
              } else {
                render(false);
              }
            };
          }
        }
        gridBox.appendChild(cell);
      }
    };

    // Загружаем атлас; если файл есть в папке tiles/ — включаем кастомный скин
    const testImg = new Image();
    testImg.src = `tiles/${chosenAtlas}`;
    testImg.onload = () => { hasAtlas = true; render(false); };
    testImg.onerror = () => { hasAtlas = false; render(false); };
  }
});
