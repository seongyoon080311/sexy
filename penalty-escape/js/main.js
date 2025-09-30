/* 전역 게임 루프 및 세계 상태 */
Input.init();
UI.init();

const canvas = document.getElementById("game");
const g = canvas.getContext("2d");

const World = {
  player: null,
  prefects: [],
  stress: 50,
  demerit: 20,
  elapsed: 0, // s
  running: true,
  action: new ActionManager(),
  lastTime: performance.now(),
  startTime: performance.now(),
  // 이동 및 충돌
  moveAndCollide(body, vx, vy){
    // X축
    body.x += vx;
    if (this.collidesWall(body)) {
      body.x -= vx;
      // 미세 조정
      const step=Math.sign(vx);
      while(!this.collidesWall(body)){ body.x += step; }
      body.x -= step;
    }
    // Y축
    body.y += vy;
    if (this.collidesWall(body)) {
      body.y -= vy;
      const step=Math.sign(vy);
      while(!this.collidesWall(body)){ body.y += step; }
      body.y -= step;
    }
  },
  collidesWall(b){
    const pad=1;
    const corners = [
      {x:b.x+pad, y:b.y+pad},
      {x:b.x+b.w-pad, y:b.y+pad},
      {x:b.x+pad, y:b.y+b.h-pad},
      {x:b.x+b.w-pad, y:b.y+b.h-pad},
    ];
    return corners.some(p=>MapAPI.isWallAtPixel(p.x,p.y));
  },
  reset(){
    this.player = new Entities.Player(64, 64);
    this.prefects = [
      new Entities.Prefect("김기쁨",  MapAPI.TILE*5,  MapAPI.TILE*10, 95,  "#ffa76b"),
      new Entities.Prefect("김낙환",  MapAPI.TILE*20, MapAPI.TILE*3,  105, "#ffcd70"),
      new Entities.Prefect("할아버지",MapAPI.TILE*30, MapAPI.TILE*18, 85,  "#fd8c8c"),
      new Entities.Prefect("박근성",  MapAPI.TILE*10, MapAPI.TILE*16, 110, "#ffa1d1"),
    ];
    this.stress=50; this.demerit=20;
    this.elapsed=0; this.running=true;
    this.action.cancel();
    this.lastTime=performance.now();
    this.startTime=performance.now();
    UI.hideOverlay();
    UI.toast("시작!");
  }
};

World.reset();

// 오버레이 버튼
UI.$retry.addEventListener('click', ()=>World.reset());

// 루프
function loop(now){
  const dt = Math.min(0.05, (now - World.lastTime)/1000); // 안정화
  World.lastTime = now;
  if (World.running){
    World.elapsed += dt;
    update(dt);
    draw();
  }
  Input.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 업데이트
function update(dt){
  // 일시정지 토글
  if (Input.consume('p')){
    World.running = !World.running;
    UI.toast(World.running? "재개": "일시정지");
    return;
  }

  // 스트레스 자연 증가
  World.stress = Entities.clamp(World.stress + 0.3*dt, 0, 100);

  // 입력: 행동 시작
  if (Input.isDown('e')) World.action.tryStart(World.player, World);

  // 엔티티 갱신
  World.player.update(dt, World);
  for(const pf of World.prefects) pf.update(dt, World);

  // 행동 진행
  World.action.update(dt, World);

  // 탈출/사망 판정
  const exitZone = MapAPI.Zones.find(z=>z.type==="exit");
  if (MapAPI.rectIntersects(World.player.rect, exitZone)){
    if (World.stress <= 20){
      // 성공
      World.running=false;
      const recMs = Math.floor(World.elapsed*1000);
      const isBest = Storage.setBest(recMs);
      UI.showOverlay("escape", isBest? "신기록 달성!": "탈출에 성공했다!", recMs);
    }else{
      UI.toast("스트레스 수치가 20 이하여야 탈출할 수 있습니다.");
    }
  }

  if (World.demerit>=40 || World.stress>=100){
    World.running=false;
    const reason = World.demerit>=40 ? "벌점이 40 이상이 되어 퇴사(사망)하였다." : "스트레스가 100에 도달하여 사망하였다.";
    UI.showOverlay("over", reason, null);
  }

  // HUD
  UI.setBars(World.stress, World.demerit);
  UI.setTime(Math.floor(World.elapsed*1000));
}

function hexToRgba(hex, a){
  let c = hex.replace('#','');
  if (c.length === 3) c = c.split('').map(ch => ch+ch).join('');
  const r = parseInt(c.slice(0,2),16),
        g = parseInt(c.slice(2,4),16),
        b = parseInt(c.slice(4,6),16);
  return `rgba(${r},${g},${b},${a})`;
}

// 그리기
function draw(){
  const W=canvas.width, H=canvas.height;
  g.clearRect(0,0,W,H);

  // 타일
  for(let y=0;y<MapAPI.MAP_H;y++){
    for(let x=0;x<MapAPI.MAP_W;x++){
      const t=MapAPI.TILES[y][x];
      if (t===1){
        g.fillStyle="#0e1521";
      }else{
        g.fillStyle=((x+y)%2===0)?"#122033":"#122538";
      }
      g.fillRect(x*MapAPI.TILE, y*MapAPI.TILE, MapAPI.TILE, MapAPI.TILE);
    }
  }

  // 구역(시각화)
  for(const z of MapAPI.Zones){
    g.fillStyle = z.type==="exit" ? "rgba(255,77,77,0.33)" : hexToRgba(z.color, 0.27);
    g.fillRect(z.x, z.y, z.w, z.h);
    g.strokeStyle = z.type==="exit" ? "#ff4d4d" : z.color;
    g.strokeRect(z.x, z.y, z.w, z.h);
    // 라벨은 그림자 살짝 줘서 항상 읽히게
    g.save();
    g.fillStyle="#eaf4ff";
    g.font="12px sans-serif";
    g.textAlign="left";
    g.shadowColor="rgba(0,0,0,0.6)";
    g.shadowBlur=4;
    g.fillText(z.label, z.x+4, z.y+14);
    g.restore();
  }

  // 엔티티
  for(const pf of World.prefects) pf.draw(g);
  World.player.draw(g);

  // 행동 진행바
  World.action.draw(g);
}
