window.WEB_MINIGAMES.push({
  title: "Распутай провода",
  triggerAfterLevel: 19,
  launch(sound, onDone) {
    const CW = 740, CH = 480;
    const TOP_Y = 66, BOT_Y = CH - 66;
    const SEGMENTS = 22;
    const BONUS_SEC = 15;
    const COUNT = Math.random() < 0.5 ? 6 : 8;
    const COLORS = new Array("#ff5252", "#00e676", "#40c4ff", "#ffd54f", "#e040fb", "#ff9100", "#18ffff", "#f06292");

    const wires = new Array();
    let dragWireIdx = -1;
    let targetDragX = 0, targetDragY = 0;
    let curDragX = 0, curDragY = 0;
    let closed = false, won = false, rafId = null, timer = null;

    const finish = (isWin) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(isWin, isWin ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open(`Распутай провода (${COUNT} кабелей)`, () => finish(false));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "background:linear-gradient(180deg, #0d1b4c 0%, #091236 100%);border:2px solid #283593;border-radius:8px;cursor:grab;";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const slotX = (idx) => {
      const margin = 95;
      const step = (CW - margin * 2) / (COUNT - 1);
      return margin + idx * step;
    };

    const closestPointsOnSegments = (ax, ay, bx, by, cx, cy, dx, dy) => {
      const ux = bx - ax, uy = by - ay;
      const vx = dx - cx, vy = dy - cy;
      const wx = ax - cx, wy = ay - cy;
      const a = ux * ux + uy * uy;
      const b = ux * vx + uy * vy;
      const c = vx * vx + vy * vy;
      const d = ux * wx + uy * wy;
      const e = vx * wx + vy * wy;
      const D = a * c - b * b;
      let sc, tc;

      if (D < 1e-6) {
        sc = 0.0;
        tc = (b > c ? d / b : e / c);
      } else {
        sc = (b * e - c * d) / D;
        tc = (a * e - b * d) / D;
      }
      sc = Math.max(0, Math.min(1, sc));
      tc = Math.max(0, Math.min(1, tc));

      return {
        p1x: ax + sc * ux, p1y: ay + sc * uy,
        p2x: cx + tc * vx, p2y: cy + tc * vy,
        sc, tc
      };
    };

    const initWires = () => {
      const shuffledBots = Array.from({ length: COUNT }, (_, i) => i);
      do {
        for (let i = shuffledBots.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = shuffledBots[i]; shuffledBots[i] = shuffledBots[j]; shuffledBots[j] = tmp;
        }
      } while (shuffledBots.every((v, idx) => v === idx));

      for (let i = 0; i < COUNT; i++) {
        const x1 = slotX(i);
        const x2 = slotX(shuffledBots[i]);
        const pts = new Array();
        const loopBulge = ((i % 2 === 0 ? 1 : -1) * 48) + (Math.random() * 20 - 10);

        for (let s = 0; s <= SEGMENTS; s++) {
          const t = s / SEGMENTS;
          const bulge = Math.sin(t * Math.PI) * loopBulge;
          const px = x1 + (x2 - x1) * t + bulge;
          const py = (TOP_Y + 22) + ((BOT_Y - 22) - (TOP_Y + 22)) * t;
          pts.push({ x: px, y: py, ox: px, oy: py });
        }

        wires.push({
          id: i,
          topSlot: i,
          botSlot: shuffledBots[i],
          color: COLORS[i],
          zOrder: i,
          snagSeg: -1,
          pts
        });
      }
    };

    const countCrossings = () => {
      let crosses = 0;
      for (let i = 0; i < COUNT; i++) {
        for (let j = i + 1; j < COUNT; j++) {
          const w1 = wires[i], w2 = wires[j];
          if ((w1.topSlot - w2.topSlot) * (w1.botSlot - w2.botSlot) < 0) {
            crosses++;
            continue;
          }
          let segCross = false;
          for (let s1 = 1; s1 < SEGMENTS - 1 && !segCross; s1++) {
            for (let s2 = 1; s2 < SEGMENTS - 1; s2++) {
              const cp = closestPointsOnSegments(
                w1.pts[s1].x, w1.pts[s1].y, w1.pts[s1 + 1].x, w1.pts[s1 + 1].y,
                w2.pts[s2].x, w2.pts[s2].y, w2.pts[s2 + 1].x, w2.pts[s2 + 1].y
              );
              if (Math.hypot(cp.p1x - cp.p2x, cp.p1y - cp.p2y) < 4) {
                segCross = true;
                crosses++;
                break;
              }
            }
          }
        }
      }
      return crosses;
    };

    const stepPhysics = () => {
      const baseSpan = BOT_Y - TOP_Y - 44;
      const restLen = (baseSpan / SEGMENTS) * 1.01;
      const maxCableLen = baseSpan * 1.22;
      const sorted = [...wires].sort((a, b) => a.zOrder - b.zOrder);
      const minGap = 14;
      const SUBSTEPS = 10;

      for (const w of wires) w.snagSeg = -1;

      for (let step = 0; step < SUBSTEPS; step++) {
        if (dragWireIdx !== -1) {
          const dx = targetDragX - curDragX;
          const dy = targetDragY - curDragY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1) {
            const move = Math.min(dist, 18);
            curDragX += (dx / dist) * move;
            curDragY += (dy / dist) * move;
          }

          const active = wires.find(w => w.id === dragWireIdx);
          if (active) {
            let totalLen = 0;
            for (let s = 0; s < SEGMENTS - 1; s++) {
              totalLen += Math.hypot(active.pts[s + 1].x - active.pts[s].x, active.pts[s + 1].y - active.pts[s].y);
            }
            const lastPt = active.pts[SEGMENTS - 1];
            const remBudget = Math.max(restLen * 1.2, maxCableLen - totalLen);
            const tipDx = curDragX - lastPt.x;
            const tipDy = (curDragY - 22) - lastPt.y;
            const tipDist = Math.hypot(tipDx, tipDy);
            if (tipDist > remBudget && tipDist > 0.01) {
              curDragX = lastPt.x + (tipDx / tipDist) * remBudget;
              curDragY = lastPt.y + (tipDy / tipDist) * remBudget + 22;
            }
          }
        }

        if (step === 0) {
          for (const w of wires) {
            for (let s = 1; s < SEGMENTS; s++) {
              const p = w.pts[s];
              const vx = (p.x - p.ox) * 0.80;
              const vy = (p.y - p.oy) * 0.80;
              p.ox = p.x;
              p.oy = p.y;
              p.x += vx;
              p.y += vy + 0.12;
            }
          }
        }

        for (const w of wires) {
          const pts = w.pts;
          pts[0].x = slotX(w.topSlot);
          pts[0].y = TOP_Y + 22;
          pts[SEGMENTS].x = (dragWireIdx === w.id) ? curDragX : slotX(w.botSlot);
          pts[SEGMENTS].y = (dragWireIdx === w.id) ? (curDragY - 22) : (BOT_Y - 22);

          for (let s = 0; s < SEGMENTS; s++) {
            const p1 = pts[s], p2 = pts[s + 1];
            const dx = p2.x - p1.x, dy = p2.y - p1.y;
            const d = Math.hypot(dx, dy) || 0.001;
            const diff = (d - restLen) / d;
            if (s > 0) { p1.x += dx * 0.5 * diff; p1.y += dy * 0.5 * diff; }
            if (s + 1 < SEGMENTS) { p2.x -= dx * 0.5 * diff; p2.y -= dy * 0.5 * diff; }
          }
        }

        for (let i = 0; i < sorted.length; i++) {
          for (let j = i + 1; j < sorted.length; j++) {
            const low = sorted[i], high = sorted[j];
            for (let s1 = 1; s1 < SEGMENTS - 1; s1++) {
              for (let s2 = 1; s2 < SEGMENTS - 1; s2++) {
                const a1 = low.pts[s1], a2 = low.pts[s1 + 1];
                const b1 = high.pts[s2], b2 = high.pts[s2 + 1];
                const cp = closestPointsOnSegments(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y, b2.x, b2.y);
                const dx = cp.p1x - cp.p2x, dy = cp.p1y - cp.p2y;
                const dist = Math.hypot(dx, dy);

                if (dist < minGap && dist > 1e-4) {
                  if (low.id === dragWireIdx) low.snagSeg = Math.max(low.snagSeg, s1);
                  const push = (minGap - dist) * 0.85;
                  const nx = (dx / dist) * push, ny = (dy / dist) * push;
                  if (s1 > 0) { a1.x += nx * 0.82 * (1 - cp.sc); a1.y += ny * 0.82 * (1 - cp.sc); }
                  if (s1 + 1 < SEGMENTS) { a2.x += nx * 0.82 * cp.sc; a2.y += ny * 0.82 * cp.sc; }
                  if (s2 > 0) { b1.x -= nx * 0.18 * (1 - cp.tc); b1.y -= ny * 0.18 * (1 - cp.tc); }
                  if (s2 + 1 < SEGMENTS) { b2.x -= nx * 0.18 * cp.tc; b2.y -= ny * 0.18 * cp.tc; }
                }
              }
            }
          }
        }
      }
    };
    const drawCurveRange = (w, fromIdx, toIdx, isRaised) => {
      const pts = w.pts;
      if (toIdx <= fromIdx) return;
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = isRaised ? 14 : 8;
      ctx.shadowOffsetY = isRaised ? 7 : 4;

      ctx.strokeStyle = w.color;
      ctx.lineWidth = dragWireIdx === w.id ? 6.5 : 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.beginPath();
      ctx.moveTo(pts[fromIdx].x, pts[fromIdx].y);
      for (let s = fromIdx + 1; s < toIdx; s++) {
        const xc = (pts[s].x + pts[s + 1].x) / 2;
        const yc = (pts[s].y + pts[s + 1].y) / 2;
        ctx.quadraticCurveTo(pts[s].x, pts[s].y, xc, yc);
      }
      ctx.lineTo(pts[toIdx].x, pts[toIdx].y);
      ctx.stroke();
      ctx.restore();
    };

    const draw = () => {
      ctx.clearRect(0, 0, CW, CH);

      // 1. Верхние круглые разъёмы
      for (let s = 0; s < COUNT; s++) {
        const cx = slotX(s);
        ctx.fillStyle = "#37474f";
        ctx.strokeStyle = "#546e7a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, TOP_Y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#cfd8dc";
        ctx.fillRect(cx - 5, TOP_Y + 20, 10, 6);
      }

      // 2. Пустые нижние гнёзда
      for (let s = 0; s < COUNT; s++) {
        const cx = slotX(s);
        ctx.strokeStyle = "rgba(176, 190, 197, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(cx - 17, BOT_Y - 20, 34, 40);
        ctx.setLineDash([]);
      }

      // 3. Послойная отрисовка отрезков: до зацепа кабель идёт СНИЗУ, после зацепа к штекеру — СВЕРХУ
      const maxZ = Math.max(...wires.map(item => item.zOrder));
      const renderParts = new Array();

      for (const w of wires) {
        if (w.id === dragWireIdx && w.snagSeg > 0 && w.snagSeg < SEGMENTS) {
          renderParts.push({ w, from: 0, to: w.snagSeg, z: w.zOrder, raised: false });
          renderParts.push({ w, from: w.snagSeg, to: SEGMENTS, z: maxZ + 2, raised: true });
        } else {
          renderParts.push({ w, from: 0, to: SEGMENTS, z: w.zOrder, raised: false });
        }
      }

      renderParts.sort((a, b) => a.z - b.z);
      for (const part of renderParts) {
        drawCurveRange(part.w, part.from, part.to, part.raised);
      }

      // 4. Нижние штекеры (удерживаемый штекер всегда поверх всех кабелей)
      const sortedPlugs = [...wires].sort((a, b) => {
        const za = a.id === dragWireIdx ? maxZ + 5 : a.zOrder;
        const zb = b.id === dragWireIdx ? maxZ + 5 : b.zOrder;
        return za - zb;
      });

      for (const w of sortedPlugs) {
        const isDragged = dragWireIdx === w.id;
        const bx = isDragged ? curDragX : slotX(w.botSlot);
        const by = isDragged ? curDragY : BOT_Y;

        ctx.fillStyle = w.color;
        ctx.fillRect(bx - 5, by - 26, 10, 6);

        ctx.fillStyle = isDragged ? "#455a64" : "#37474f";
        ctx.strokeStyle = isDragged ? "#ffffff" : w.color;
        ctx.lineWidth = 2.5;
        ctx.fillRect(bx - 17, by - 20, 34, 40);
        ctx.strokeRect(bx - 17, by - 20, 34, 40);

        ctx.strokeStyle = "#90a4ae";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx - 9, by - 10, 18, 20);
      }
    };

    const updateStatus = () => {
      const crosses = countCrossings();
      MG_UI.setStatus(`Перехлёстов кабелей: ${crosses} | Награда: +${BONUS_SEC} с`, crosses === 0 ? "#00e676" : "#ffd54f");

      if (crosses === 0 && !won && dragWireIdx === -1) {
        won = true;
        canvas.style.cursor = "default";
        sound.playSfx("level_up");
        MG_UI.setHint(`Отлично! Все кабели распутаны! Награда: +${BONUS_SEC} сек!`, "#00e676");
        timer = setTimeout(() => finish(true), 1500);
      }
    };

    const loop = () => {
      if (closed) return;
      stepPhysics();
      draw();
      rafId = requestAnimationFrame(loop);
    };

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (CW / rect.width),
        y: (e.clientY - rect.top) * (CH / rect.height)
      };
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (closed || won) return;
      const p = getPos(e);
      const sorted = [...wires].sort((a, b) => b.zOrder - a.zOrder);
      for (const w of sorted) {
        const bx = slotX(w.botSlot);
        if (Math.abs(p.x - bx) <= 24 && Math.abs(p.y - BOT_Y) <= 28) {
          dragWireIdx = w.id;
          targetDragX = p.x;
          targetDragY = p.y;
          curDragX = bx;
          curDragY = BOT_Y;
          canvas.style.cursor = "grabbing";
          sound.playSfx("click");
          break;
        }
      }
    });

    window.addEventListener("pointermove", (e) => {
      if (dragWireIdx === -1 || closed || won) return;
      const p = getPos(e);
      targetDragX = Math.max(30, Math.min(CW - 30, p.x));
      targetDragY = Math.max(TOP_Y + 60, Math.min(CH - 24, p.y));
    });

    const onRelease = () => {
      if (dragWireIdx === -1 || closed || won) return;
      let nearestSlot = 0;
      let bestDist = Infinity;
      for (let s = 0; s < COUNT; s++) {
        const d = Math.hypot(curDragX - slotX(s), curDragY - BOT_Y);
        if (d < bestDist) { bestDist = d; nearestSlot = s; }
      }

      const activeWire = wires.find(w => w.id === dragWireIdx);
      const occupantWire = wires.find(w => w.botSlot === nearestSlot);

      // Втыкаем только если штекер реально дотянулся до гнезда (<= 42 px) и не застрял на зацепе
      if (bestDist <= 42 && activeWire && occupantWire && activeWire !== occupantWire) {
        const oldSlot = activeWire.botSlot;
        activeWire.botSlot = nearestSlot;
        occupantWire.botSlot = oldSlot;
        const maxZ = Math.max(...wires.map(item => item.zOrder));
        activeWire.zOrder = maxZ + 1;
        sound.playSfx("match");
      } else if (bestDist > 42 && activeWire && nearestSlot !== activeWire.botSlot) {
        sound.playSfx("error");
      } else {
        sound.playSfx("click");
      }

      dragWireIdx = -1;
      canvas.style.cursor = "grab";
      setTimeout(() => { if (!closed) updateStatus(); }, 180);
    };

    window.addEventListener("pointerup", onRelease);
    MG_UI.onCleanup(() => {
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      window.removeEventListener("pointerup", onRelease);
    });

    MG_UI.setHint("Тяните нижние штекеры: при зацепе кабель не дотянется до гнезда — сначала освободите верхние!", "#80deea");
    initWires();
    updateStatus();
    rafId = requestAnimationFrame(loop);
  }
});
