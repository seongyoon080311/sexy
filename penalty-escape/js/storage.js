// 로컬 저장소 유틸: 최고 기록(최단 탈출 시간, 밀리초) 보관
const Storage = {
  KEY: "penalty-escape-best-time-ms",
  getBest() {
    const v = localStorage.getItem(this.KEY);
    return v ? parseInt(v, 10) : null;
  },
  setBest(ms) {
    const best = this.getBest();
    if (best == null || ms < best) {
      localStorage.setItem(this.KEY, String(ms));
      return true;
    }
    return false;
  },
  fmt(ms) {
    const m = Math.floor(ms/60000);
    const s = Math.floor((ms%60000)/1000);
    const z = String(ms%1000).padStart(3,"0");
    return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}.${z}`;
  }
};
