// UI 보조
const UI = {
  $stress: null, $demerit: null, $stressVal: null, $demeritVal: null, $time: null,
  $toast: null, toastTimer: null,
  $overlay:null, $ovTitle:null, $ovDesc:null, $retry:null, $recBlk:null, $curRec:null, $bestRec:null,

  init(){
    this.$stress = document.getElementById("stressBar");
    this.$demerit = document.getElementById("demeritBar");
    this.$stressVal = document.getElementById("stressVal");
    this.$demeritVal = document.getElementById("demeritVal");
    this.$time = document.getElementById("timeText");
    this.$toast = document.getElementById("toast");
    this.$overlay = document.getElementById("overlay");
    this.$ovTitle = document.getElementById("overlayTitle");
    this.$ovDesc = document.getElementById("overlayDesc");
    this.$retry = document.getElementById("retryBtn");
    this.$recBlk = document.getElementById("recordBlock");
    this.$curRec = document.getElementById("currentRecord");
    this.$bestRec = document.getElementById("bestRecord");
  },
  setBars(stress, demerit){
    this.$stress.style.width = `${stress}%`;
    this.$demerit.style.width = `${Math.min(100, demerit)}%`;
    this.$stressVal.textContent = Math.round(stress);
    this.$demeritVal.textContent = Math.round(demerit);
  },
  setTime(ms){ this.$time.textContent = Storage.fmt(ms); },
  toast(msg){
    const t=this.$toast;
    t.textContent=msg;
    t.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer=setTimeout(()=>t.classList.remove("show"), 1600);
  },
  showOverlay(kind, desc, msRecord=null){
    this.$overlay.classList.remove("hidden");
    this.$overlay.setAttribute("aria-hidden","false");
    if (kind==="over"){
      this.$ovTitle.textContent="게임 오버";
      this.$recBlk.classList.add("hidden");
    }else if (kind==="escape"){
      this.$ovTitle.textContent="탈출 성공!";
      this.$recBlk.classList.remove("hidden");
      if (msRecord!=null){
        this.$curRec.textContent = Storage.fmt(msRecord);
        const best = Storage.getBest();
        this.$bestRec.textContent = best!=null ? Storage.fmt(best) : "—";
      }
    }
    this.$ovDesc.textContent = desc || "";
  },
  hideOverlay(){
    this.$overlay.classList.add("hidden");
    this.$overlay.setAttribute("aria-hidden","true");
  }
};
