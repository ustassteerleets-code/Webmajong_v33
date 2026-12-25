window.WEB_MINIGAMES.push({
  title: "21 очко",
  triggerAfterLevel: 12,
  launch(sound, onDone) {
    const TOTAL_ROUNDS = 3;
    const BONUS_PER_WIN = 5;
    const SUITS = new Array("♠", "♣", "♥", "♦");
    const RANKS = new Array(
      { label: "2", val: 2 }, { label: "3", val: 3 }, { label: "4", val: 4 },
      { label: "5", val: 5 }, { label: "6", val: 6 }, { label: "7", val: 7 },
      { label: "8", val: 8 }, { label: "9", val: 9 }, { label: "10", val: 10 },
      { label: "J", val: 10 }, { label: "Q", val: 10 }, { label: "K", val: 10 },
      { label: "A", val: 11 }
    );

    let round = 1;
    let wins = 0;
    let deck = new Array();
    let playerHand = new Array();
    let dealerHand = new Array();
    let roundActive = false;
    let dealerHidden = true;
    let closed = false;
    let timer = null;

    const finish = () => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      MG_UI.close(true);
      const totalBonus = wins * BONUS_PER_WIN;
      onDone(totalBonus > 0, totalBonus);
    };

    const stage = MG_UI.open("21 очко — Дуэль с дилером (3 раунда)", finish);
    MG_UI.onCleanup(() => { closed = true; clearTimeout(timer); });

    const table = document.createElement("div");
    table.style.cssText = "width:640px;background:#1b4332;border:3px solid #2d6a4f;border-radius:10px;padding:16px;display:flex;flex-direction:column;gap:14px;align-items:center;";
    stage.appendChild(table);

    const dealerLbl = document.createElement("div");
    dealerLbl.style.cssText = "font-size:15px;font-weight:bold;color:#ffd54f;";
    const dealerRow = document.createElement("div");
    dealerRow.style.cssText = "display:flex;gap:10px;min-height:112px;align-items:center;";

    const playerLbl = document.createElement("div");
    playerLbl.style.cssText = "font-size:15px;font-weight:bold;color:#80deea;";
    const playerRow = document.createElement("div");
    playerRow.style.cssText = "display:flex;gap:10px;min-height:112px;align-items:center;";

    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:14px;margin-top:4px;";

    const hitBtn = document.createElement("button");
    hitBtn.className = "menu-btn btn-green";
    hitBtn.style.width = "180px";
    hitBtn.textContent = "🃏 Ещё карту";

    const standBtn = document.createElement("button");
    standBtn.className = "menu-btn btn-orange";
    standBtn.style.width = "180px";
    standBtn.textContent = "✋ Хватит";

    btnRow.appendChild(hitBtn);
    btnRow.appendChild(standBtn);
    table.append(dealerLbl, dealerRow, playerLbl, playerRow, btnRow);

    const buildDeck = () => {
      deck = new Array();
      for (const s of SUITS) {
        for (const r of RANKS) deck.push({ suit: s, label: r.label, val: r.val });
      }
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
      }
    };

    const calcScore = (hand) => {
      if (hand.length === 2 && hand[0].label === "A" && hand[1].label === "A") return 21;
      let sum = 0;
      let aces = 0;
      for (const c of hand) {
        sum += c.val;
        if (c.label === "A") aces++;
      }
      while (sum > 21 && aces > 0) {
        sum -= 10;
        aces--;
      }
      return sum;
    };

    const makeCardEl = (card, hidden = false) => {
      const el = document.createElement("div");
      el.style.cssText = "width:78px;height:108px;border-radius:6px;display:flex;flex-direction:column;justify-content:space-between;padding:8px;font-weight:bold;box-shadow:0 3px 6px rgba(0,0,0,0.45);";
      if (hidden) {
        const back = MG_UI.getImage("mem_back.png");
        el.style.background = "#1a237e";
        el.style.border = "2px solid #5c6bc0";
        if (back) {
          el.style.backgroundImage = 'url("tiles/mem_back.png")';
          el.style.backgroundSize = "cover";
        } else {
          el.style.alignItems = "center";
          el.style.justifyContent = "center";
          el.style.fontSize = "28px";
          el.style.color = "#9fa8da";
          el.textContent = "?";
        }
        return el;
      }
      const isRed = card.suit === "♥" || card.suit === "♦";
      el.style.background = "#ffffff";
      el.style.border = "2px solid #cfd8dc";
      el.style.color = isRed ? "#d32f2f" : "#212121";
      el.innerHTML = `<div style="font-size:18px;line-height:1;">${card.label}${card.suit}</div>` +
                     `<div style="font-size:32px;text-align:center;">${card.suit}</div>` +
                     `<div style="font-size:18px;line-height:1;text-align:right;">${card.label}${card.suit}</div>`;
      return el;
    };

    const render = () => {
      dealerRow.innerHTML = "";
      dealerHand.forEach((c, i) => dealerRow.appendChild(makeCardEl(c, dealerHidden && i === 1)));
      playerRow.innerHTML = "";
      playerHand.forEach(c => playerRow.appendChild(makeCardEl(c, false)));

      const pScore = calcScore(playerHand);
      const dScore = dealerHidden ? dealerHand[0].val : calcScore(dealerHand);
      dealerLbl.textContent = `Дилер: ${dealerHidden ? dScore + " + ?" : dScore + " очков"}`;
      playerLbl.textContent = `Ваши карты: ${pScore} очков`;
      hitBtn.disabled = !roundActive;
      standBtn.disabled = !roundActive;
      MG_UI.setStatus(`Раунд ${round}/${TOTAL_ROUNDS} | Побед: ${wins} | Бонус: +${wins * BONUS_PER_WIN} с`, "#ffd54f");
    };

    const endRound = (msg, color, isWin) => {
      roundActive = false;
      dealerHidden = false;
      if (isWin) { wins++; sound.playSfx("match"); }
      else if (color === "#ff5252") sound.playSfx("error");
      render();
      MG_UI.setHint(msg, color);

      timer = setTimeout(() => {
        if (closed) return;
        if (round < TOTAL_ROUNDS) {
          round++;
          startRound();
        } else {
          if (wins > 0) sound.playSfx("level_up");
          MG_UI.setHint(`Итог: ${wins} побед из ${TOTAL_ROUNDS}! Награда: +${wins * BONUS_PER_WIN} сек!`, "#00e676");
          timer = setTimeout(finish, 1700);
        }
      }, 1500);
    };

    const startRound = () => {
      if (deck.length < 12) buildDeck();
      playerHand = new Array(deck.pop(), deck.pop());
      dealerHand = new Array(deck.pop(), deck.pop());
      dealerHidden = true;
      roundActive = true;
      MG_UI.setHint("Наберите ближе к 21, чем дилер, но не больше 21!", "#80deea");
      render();
      if (calcScore(playerHand) === 21) {
        endRound("Блэкджек (21)! Мгновенная победа в раунде (+5 с)!", "#00e676", true);
      }
    };

    hitBtn.onclick = () => {
      if (!roundActive || closed) return;
      sound.playSfx("click");
      playerHand.push(deck.pop());
      const s = calcScore(playerHand);
      if (s > 21) endRound(`Перебор (${s} очков)! Раунд за дилером.`, "#ff5252", false);
      else if (s === 21) standBtn.onclick();
      else render();
    };

    standBtn.onclick = () => {
      if (!roundActive || closed) return;
      sound.playSfx("click");
      roundActive = false;
      dealerHidden = false;
      while (calcScore(dealerHand) < 17) dealerHand.push(deck.pop());
      const p = calcScore(playerHand);
      const d = calcScore(dealerHand);
      if (d > 21) endRound(`У дилера перебор (${d})! Вы выиграли раунд (+5 с)!`, "#00e676", true);
      else if (p > d) endRound(`Победа! ${p} против ${d} у дилера (+5 с)!`, "#00e676", true);
      else if (p < d) endRound(`Дилер выиграл: ${d} против ваших ${p}.`, "#ff5252", false);
      else endRound(`Ничья (${p} : ${d})! Очки не начислены.`, "#ffd54f", false);
    };

    MG_UI.preload(new Array("mem_back.png"), () => { buildDeck(); startRound(); });
  }
});
