window.WEB_MINIGAMES = [];

const MG_UI = {
  _cleanupFn: null,
  _imgCache: {},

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
      if (this._imgCache[fn] !== undefined) { step(); return; }
      const img = new Image();
      img.src = "tiles/" + fn;
      img.onload = () => { this._imgCache[fn] = img; step(); };
      img.onerror = () => { this._imgCache[fn] = null; step(); };
    });
  },

  open(title, onCloseCallback) {
    this.close(false);
    document.getElementById("mg-title").textContent = title;
    document.getElementById("mg-status").textContent = "";
    document.getElementById("mg-hint").textContent = "";
    const stage = document.getElementById("mg-stage");
    stage.innerHTML = "";
    document.getElementById("minigame-modal").classList.remove("hidden");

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
