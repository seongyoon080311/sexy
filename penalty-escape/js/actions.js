// 행동(구역 상호작용) 매니저
class ActionManager{
  constructor(){
    this.isActive=false;
    this.zone=null;
    this.progress=0; // 0..1
    this.caught=false;
    this.holdKey="e";
  }
  tryStart(player, world){
    if (this.isActive) return;
    // 플레이어가 속한 행동 구역 검색(탈출 제외)
    const pr = player.rect;
    const zone = MapAPI.Zones.find(z => z.type!=="exit" && MapAPI.rectIntersects(pr, z));
    if (!zone) return;
    this.isActive=true; this.zone=zone; this.progress=0; this.caught=false;
    UI.toast(`${zone.label} 시작(E 유지)…`);
  }
  update(dt, world){
    if (!this.isActive) return;
    // 키 유지 중만 진행
    if (!Input.isDown(this.holdKey)){ this.cancel(); UI.toast("행동이 중단되었다."); return; }
    const dur=this.zone.duration||0;
    if (dur<=0){ this.finish(world); return; }
    this.progress = Math.min(1, this.progress + dt/dur);

    // 수행 중 '들킴' 판정: 사감이 근접하면 1회 벌점 부여
    if (!this.caught){
      const pr = world.player;
      const px=pr.x+pr.w/2, py=pr.y+pr.h/2;
      for(const pf of world.prefects){
        const qx=pf.x+pf.w/2, qy=pf.y+pf.h/2;
        const d=Math.hypot(px-qx, py-qy);
        if (d<120){ // 근접
          this.caught=true;
          const inc = (this.zone.effect.demeritOnCaught||0);
          if (inc>0){
            world.demerit = Entities.clamp(world.demerit+inc, 0, 999);
            UI.toast(`${pf.name}에게 걸렸다! 벌점 +${inc}`);
          }
          break;
        }
      }
    }

    if (this.progress>=1) this.finish(world);
  }
  finish(world){
    if (!this.zone){ this.isActive=false; return; }
    const eff=this.zone.effect||{};
    if (eff.stress) world.stress = Entities.clamp(world.stress + eff.stress, 0, 100);
    if (eff.demerit) world.demerit = Entities.clamp(world.demerit + eff.demerit, 0, 999);
    UI.toast(`${this.zone.label} 완료!`);
    this.isActive=false; this.zone=null; this.progress=0; this.caught=false;
  }
  cancel(){ this.isActive=false; this.zone=null; this.progress=0; this.caught=false; }
  draw(g){
    if (!this.isActive || !this.zone) return;
    const pr = this.progress;
    const w=160, h=10;
    const cx=20, cy=20;
    g.save();
    g.translate(10, 10);
    g.fillStyle="#0e1a27";
    g.fillRect(cx, cy, w, h);
    g.fillStyle="#74f0b5";
    g.fillRect(cx, cy, w*pr, h);
    g.strokeStyle="#35506b";
    g.strokeRect(cx, cy, w, h);
    g.fillStyle="#cfe9ff";
    g.font="12px sans-serif";
    g.fillText(`${this.zone.label} (E 유지)`, cx, cy-4);
    g.restore();
  }
}
