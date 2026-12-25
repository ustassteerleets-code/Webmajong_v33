window.WEB_MINIGAMES = [];

const MG_UI = {
  _cleanupFn: null,
  _imgCache: {},
  _resizeHandler: null,

  getImage(filename) {
    if (this._imgCache[filename] !== undefined) return this._imgCache[filename];
    const img = new Image();
    img.src = "tiles/" + filename;
    img.onload = () => { this._imgCache[filename] = img; };
    img.onerror = () => { this._imgCache[filename] = null; };
    this._imgCache[filename] = null;
    return null;
  },

  preload(filenames, onReady) {
    let left = filenames.length;
    if (left === 0) { onReady(); return; }
    const step = () => { if (--left <= 0) onReady(); };
    filenames.forEach(fn => {
      if (this._imgCache[fn]) { step(); return; }
      const img = new Image();
      img.src = "tiles/" + fn;
      img.onload = () => { this._imgCache[fn] = img; step(); };
      img.onerror = () => { this._imgCache[fn] = null; step(); };
    });

  },

  _fitStage() {
    const stage = document.getElementById("mg-stage");
    const modal = document.getElementById("minigame-modal");
    if (!stage || !modal || modal.classList.contains("hidden")) return;

    const canvas = stage.querySelector("canvas");
    if (!canvas || !canvas.width || !canvas.height) return;

    // Учитываем реальную ширину и высоту экрана смартфона (в том числе при повороте)
    const maxW = Math.min(window.innerWidth, 960) - 44;
    const maxH = window.innerHeight - 135; // место под заголовок, статус и подсказку

    if (maxW <= 0 || maxH <= 0) return;

    const scale = Math.min(1, maxW / canvas.width, maxH / canvas.height);
    canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
    canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
    canvas.style.touchAction = "none";
  },

  open(title, onCloseCallback) {
    this.close(false);
    document.getElementById("mg-title").textContent = title;
    document.getElementById("mg-status").textContent = "";
    document.getElementById("mg-hint").textContent = "";
    const stage = document.getElementById("mg-stage");
    stage.innerHTML = "";
    document.getElementById("minigame-modal").classList.remove("hidden");

    // Автоматически подгоняем холст при появлении и при повороте телефона
    const fit = () => {
      this._fitStage();
      setTimeout(() => this._fitStage(), 120); // доп. проверка после анимации поворота Android/iOS
    };
    this._resizeHandler = fit;
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);

    // Наблюдатель: как только мини-игра добавит <canvas> в #mg-stage, сразу масштабируем его
    const observer = new MutationObserver(() => fit());
    observer.observe(stage, { childList: true });
    this._stageObserver = observer;

    const closeBtn = document.getElementById("btn-close-mg");
    closeBtn.onclick = () => {
      if (onCloseCallback) onCloseCallback();
      else this.close(true);
    };
    return stage;
  },

  setStatus(text, color = "#ffd54f") {
    const el = document.getElementById("mg-status");
    el.textContent = text;
    el.style.color = color;
  },

  setHint(text, color = "#80deea") {
    const el = document.getElementById("mg-hint");
    el.textContent = text;
    el.style.color = color;
  },

  onCleanup(fn) {
    this._cleanupFn = fn;
  },

  close(hideModal = true) {
    if (this._resizeHandler) {
      window.removeEventListener("resize", this._resizeHandler);
      window.removeEventListener("orientationchange", this._resizeHandler);
      this._resizeHandler = null;
    }
    if (this._stageObserver) {
      this._stageObserver.disconnect();
      this._stageObserver = null;
    }
    if (this._cleanupFn) {
      try { this._cleanupFn(); } catch (e) {}
      this._cleanupFn = null;
    }
    if (hideModal) {
      document.getElementById("minigame-modal").classList.add("hidden");
      document.getElementById("mg-stage").innerHTML = "";
    }
  }
};
