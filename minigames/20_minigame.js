window.WEB_MINIGAMES.push({
  title: "Пасьянс Косынка",
  triggerAfterLevel: 17,
  launch(sound, onDone) {
    const BONUS_SEC = 25;
    const SUITS = new Array(
      { id: "s", sym: "♠", color: "#212121", isRed: false },
      { id: "c", sym: "♣", color: "#212121", isRed: false },
      { id: "h", sym: "♥", color: "#d32f2f", isRed: true },
      { id: "d", sym: "♦", color: "#d32f2f", isRed: true }
    );
    const RANK_LABELS = new Array("", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K");

    let stock = new Array();
    let waste = new Array();
    const foundations = new Array(new Array(), new Array(), new Array(), new Array());
    const tableau = Array.from({ length: 7 }, () => new Array());

    let selected = null; // { zone: "waste"|"tab"|"found", col: number, idx: number }
    let moves = 0;
    let closed = false, won = false, timer = null;

    const finish = (isWin) => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(isWin, isWin ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Пасьянс Косынка — Соберите 4 масти в Дом", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; clearTimeout(timer); });
    MG_UI.setStatus(`Ходов: 0 | Награда за сборку: +${BONUS_SEC} с`, "#ffd54f");
    MG_UI.setHint("Кликните карту/стопку, затем место хода. Повторный клик по карте — отправить в Дом!", "#80deea");

    const boardEl = document.createElement("div");
    boardEl.style.cssText = "width:760px;height:520px;background:#1b4332;border:3px solid #2d6a4f;border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:14px;position:relative;";
    stage.appendChild(boardEl);

    const topRow = document.createElement("div");
    topRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;height:108px;";
    const stockArea = document.createElement("div");
    stockArea.style.cssText = "display:flex;gap:12px;align-items:center;";
    const autoBtn = document.createElement("button");
    autoBtn.className = "bar-btn btn-orange hidden";
    autoBtn.textContent = "✨ Авто-сбор";
    const foundArea = document.createElement("div");
    foundArea.style.cssText = "display:flex;gap:10px;";
    topRow.append(stockArea, autoBtn, foundArea);

    const tabRow = document.createElement("div");
    tabRow.style.cssText = "display:grid;grid-template-columns:repeat(7, 1fr);gap:10px;flex:1;";
    boardEl.append(topRow, tabRow);

    // Инициализация и тасовка колоды из 52 карт
    const initGame = () => {
      const deck = new Array();
      for (let s = 0; s < 4; s++) {
        for (let r = 1; r <= 13; r++) {
          deck.push({ suitIdx: s, rank: r, faceUp: false });
        }
      }
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
      }

      for (let col = 0; col < 7; col++) {
        for (let row = 0; row <= col; row++) {
          const card = deck.pop();
          card.faceUp = (row === col);
          tableau[col].push(card);
        }
      }
      stock = deck;
    };

    const createSlotBox = (label = "") => {
      const slot = document.createElement("div");
      slot.style.cssText = "width:84px;height:106px;border:2px dashed rgba(255,255,255,0.28);border-radius:6px;display:flex;justify-content:center;align-items:center;color:rgba(255,255,255,0.35);font-size:24px;font-weight:bold;cursor:pointer;position:relative;";
      slot.textContent = label;
      return slot;
    };

    const createCardEl = (card, isSelected = false) => {
      const el = document.createElement("div");
      el.style.cssText = "width:84px;height:106px;border-radius:6px;box-sizing:border-box;cursor:pointer;box-shadow:0 2px 5px rgba(0,0,0,0.45);position:relative;user-select:none;";
      if (!card.faceUp) {
        const back = MG_UI.getImage("mem_back.png");
        el.style.background = "#1a237e";
        el.style.border = "2px solid #5c6bc0";
        if (back) {
          el.style.backgroundImage = 'url("tiles/mem_back.png")';
          el.style.backgroundSize = "cover";
        } else {
          el.style.display = "flex";
          el.style.justifyContent = "center";
          el.style.alignItems = "center";
          el.style.color = "#9fa8da";
          el.style.fontSize = "22px";
          el.textContent = "❖";
        }
        return el;
      }

      const suit = SUITS[card.suitIdx];
      const customName = `card_${suit.id}_${card.rank}.png`;
      const customImg = MG_UI.getImage(customName);
      el.style.border = isSelected ? "3px solid #ffd54f" : "2px solid #b0bec5";
      if (isSelected) el.style.boxShadow = "0 0 12px #ffd54f";

      if (customImg) {
        el.style.backgroundImage = `url("tiles/${customName}")`;
        el.style.backgroundSize = "cover";
        el.style.backgroundColor = "#ffffff";
      } else {
        el.style.background = isSelected ? "#fffde7" : "#ffffff";
        el.style.color = suit.color;
        el.style.padding = "5px 7px";
        el.style.display = "flex";
        el.style.flexDirection = "column";
        el.style.justifyContent = "space-between";
        el.style.fontWeight = "bold";
        const rStr = RANK_LABELS[card.rank];
        el.innerHTML = `<div style="font-size:15px;line-height:1;">${rStr}${suit.sym}</div>` +
                       `<div style="font-size:28px;text-align:center;line-height:1;">${suit.sym}</div>` +
                       `<div style="font-size:15px;line-height:1;text-align:right;">${rStr}${suit.sym}</div>`;
      }
      return el;
    };

    const canMoveToFoundation = (card, fIdx) => {
      const pile = foundations[fIdx];
      if (pile.length === 0) return card.rank === 1 && card.suitIdx === fIdx;
      const top = pile[pile.length - 1];
      return top.suitIdx === card.suitIdx && card.rank === top.rank + 1;
    };

    const canMoveToTableau = (card, colIdx) => {
      const pile = tableau[colIdx];
      if (pile.length === 0) return card.rank === 13;
      const top = pile[pile.length - 1];
      if (!top.faceUp) return false;
      const red1 = SUITS[card.suitIdx].isRed;
      const red2 = SUITS[top.suitIdx].isRed;
      return red1 !== red2 && card.rank === top.rank - 1;
    };
    const getSelectedCards = () => {
      if (!selected) return null;
      if (selected.zone === "waste") {
        return waste.length > 0 ? new Array(waste[waste.length - 1]) : null;
      }
      if (selected.zone === "found") {
        const pile = foundations[selected.col];
        return pile.length > 0 ? new Array(pile[pile.length - 1]) : null;
      }
      if (selected.zone === "tab") {
        return tableau[selected.col].slice(selected.idx);
      }
      return null;
    };

    const popSelectedCards = () => {
      if (!selected) return;
      if (selected.zone === "waste") {
        waste.pop();
      } else if (selected.zone === "found") {
        foundations[selected.col].pop();
      } else if (selected.zone === "tab") {
        const pile = tableau[selected.col];
        pile.splice(selected.idx);
        if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
          pile[pile.length - 1].faceUp = true;
        }
      }
      selected = null;
    };

    const tryAutoFoundation = () => {
      const cards = getSelectedCards();
      if (!cards || cards.length !== 1) return false;
      const card = cards[0];
      const fIdx = card.suitIdx;
      if (canMoveToFoundation(card, fIdx)) {
        popSelectedCards();
        foundations[fIdx].push(card);
        moves++;
        sound.playSfx("match");
        return true;
      }
      return false;
    };

    const checkWinAndAutoBtn = () => {
      const totalInHome = foundations.reduce((acc, p) => acc + p.length, 0);
      if (totalInHome === 52 && !won) {
        won = true;
        sound.playSfx("level_up");
        MG_UI.setHint(`Поздравляем! Пасьянс собран за ${moves} ходов! Награда: +${BONUS_SEC} сек!`, "#00e676");
        timer = setTimeout(() => finish(true), 1700);
        return;
      }
      const allRevealed = stock.length === 0 && waste.length === 0 &&
        tableau.every(col => col.every(c => c.faceUp));
      if (allRevealed && !won) autoBtn.classList.remove("hidden");
      else autoBtn.classList.add("hidden");
    };

    autoBtn.onclick = () => {
      if (closed || won) return;
      selected = null;
      const stepAuto = () => {
        if (closed || won) return;
        let movedAny = false;
        for (let col = 0; col < 7; col++) {
          const pile = tableau[col];
          if (pile.length === 0) continue;
          const top = pile[pile.length - 1];
          if (canMoveToFoundation(top, top.suitIdx)) {
            pile.pop();
            foundations[top.suitIdx].push(top);
            moves++;
            movedAny = true;
            break;
          }
        }
        render();
        if (movedAny && !won) {
          sound.playSfx("click");
          timer = setTimeout(stepAuto, 70);
        }
      };
      stepAuto();
    };

    const render = () => {
      MG_UI.setStatus(`Ходов: ${moves} | Награда за сборку: +${BONUS_SEC} с`, "#ffd54f");

      // 1. Колода (stock) и сброс (waste)
      stockArea.innerHTML = "";
      const stockSlot = createSlotBox(stock.length > 0 ? "" : "↻");
      if (stock.length > 0) {
        const backCard = createCardEl({ faceUp: false }, false);
        stockSlot.appendChild(backCard);
      }
      stockSlot.onclick = () => {
        if (closed || won) return;
        selected = null;
        if (stock.length > 0) {
          const c = stock.pop();
          c.faceUp = true;
          waste.push(c);
          moves++;
          sound.playSfx("click");
        } else if (waste.length > 0) {
          while (waste.length > 0) {
            const c = waste.pop();
            c.faceUp = false;
            stock.push(c);
          }
          sound.playSfx("click");
        }
        render();
      };
      stockArea.appendChild(stockSlot);

      const wasteSlot = createSlotBox("");
      if (waste.length > 0) {
        const topW = waste[waste.length - 1];
        const isSel = selected && selected.zone === "waste";
        const wCard = createCardEl(topW, isSel);
        wCard.onclick = (e) => {
          e.stopPropagation();
          if (closed || won) return;
          if (isSel) {
            if (!tryAutoFoundation()) selected = null;
          } else {
            selected = { zone: "waste", col: 0, idx: waste.length - 1 };
            sound.playSfx("click");
          }
          render();
        };
        wasteSlot.appendChild(wCard);
      }
      stockArea.appendChild(wasteSlot);

      // 2. Дом (4 ячейки по мастям)
      foundArea.innerHTML = "";
      for (let f = 0; f < 4; f++) {
        const fSlot = createSlotBox(SUITS[f].sym);
        const pile = foundations[f];
        const isSel = selected && selected.zone === "found" && selected.col === f;
        if (pile.length > 0) {
          const fCard = createCardEl(pile[pile.length - 1], isSel);
          fSlot.innerHTML = "";
          fSlot.appendChild(fCard);
        }
        fSlot.onclick = () => {
          if (closed || won) return;
          const cards = getSelectedCards();
          if (cards && cards.length === 1 && canMoveToFoundation(cards[0], f)) {
            popSelectedCards();
            foundations[f].push(cards[0]);
            moves++;
            sound.playSfx("match");
          } else if (pile.length > 0) {
            selected = isSel ? null : { zone: "found", col: f, idx: pile.length - 1 };
            sound.playSfx("click");
          } else {
            selected = null;
          }
          render();
        };
        foundArea.appendChild(fSlot);
      }

      // 3. Игровой стол (7 колонок)
      tabRow.innerHTML = "";
      for (let col = 0; col < 7; col++) {
        const colBox = document.createElement("div");
        colBox.style.cssText = "position:relative;min-height:360px;border-radius:6px;background:rgba(0,0,0,0.14);";
        const pile = tableau[col];

        colBox.onclick = () => {
          if (closed || won) return;
          const cards = getSelectedCards();
          if (cards && pile.length === 0 && canMoveToTableau(cards[0], col)) {
            popSelectedCards();
            tableau[col].push(...cards);
            moves++;
            sound.playSfx("click");
            render();
          }
        };

        pile.forEach((card, idx) => {
          const isSel = selected && selected.zone === "tab" && selected.col === col && idx >= selected.idx;
          const cEl = createCardEl(card, isSel);
          cEl.style.position = "absolute";
          cEl.style.left = "7px";
          cEl.style.top = `${idx * 23}px`;

          cEl.onclick = (e) => {
            e.stopPropagation();
            if (closed || won || !card.faceUp) return;

            if (selected && selected.zone === "tab" && selected.col === col && selected.idx === idx) {
              if (!tryAutoFoundation()) selected = null;
              render();
              return;
            }

            const movingCards = getSelectedCards();
            if (movingCards && idx === pile.length - 1 && canMoveToTableau(movingCards[0], col)) {
              popSelectedCards();
              tableau[col].push(...movingCards);
              moves++;
              sound.playSfx("click");
            } else {
              selected = { zone: "tab", col, idx };
              sound.playSfx("click");
            }
            render();
          };
          colBox.appendChild(cEl);
        });
        tabRow.appendChild(colBox);
      }

      checkWinAndAutoBtn();
    };

    const allCardFiles = new Array("mem_back.png");
    for (const s of SUITS) {
      for (let r = 1; r <= 13; r++) allCardFiles.push(`card_${s.id}_${r}.png`);
    }
    MG_UI.preload(allCardFiles, () => {
      initGame();
      render();
    });
  }
});
