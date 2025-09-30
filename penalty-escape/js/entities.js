// 플레이어/사감 엔티티와 이동·충돌
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

class Body {
  constructor(x,y,w,h){ this.x=x; this.y=y; this.w=w; this.h=h; }
  get rect(){ return {x:this.x, y:this.y, w:this.w, h:this.h}; }
}

class Player extends Body{
  constructor(x,y){
    super(x,y,22,22);
    this.speed=240; // px/s
    this.color="#8fd3ff";
    this.dir={x:0,y:1};
  }
  update(dt, world){
    if (world.action.isActive) return; // 행동 중에는 고정
    const dx = (Input.isDown('arrowright')||Input.isDown('d')?1:0) - (Input.isDown('arrowleft')||Input.isDown('a')?1:0);
    const dy = (Input.isDown('arrowdown')||Input.isDown('s')?1:0) - (Input.isDown('arrowup')||Input.isDown('w')?1:0);
    let vx=dx, vy=dy;
    if (vx||vy){
      const len = Math.hypot(vx,vy);
      vx/=len; vy/=len; this.dir={x:vx,y:vy};
    }
    const sp=this.speed;
    world.moveAndCollide(this, vx*sp*dt, vy*sp*dt);
  }
  draw(g){
    g.fillStyle=this.color;
    g.fillRect(this.x, this.y, this.w, this.h);
  }
}

class Prefect extends Body{
  constructor(name,x,y,baseSp,color="#ff9a62"){
    super(x,y,24,24);
    this.name=name;
    this.base=baseSp;
    this.color=color;

    // 상태
    this.mode="wander";          // "wander" | "chase"
    this.path=[]; this.pathIdx=0;
    this.repathTimer=0;

    // 감지/해제 반경(픽셀)
    this.alertRadius = 200;      // 이 안으로 들어오면 추적 시작
    this.dealertRadius = 300;    // 이 밖으로 나가면 추적 해제

    // 배회 관련
    this.wanderPause = 0;        // 잠깐 멈춰 서 있는 시간
    this.nextWanderPickIn = 0;   // 다음 목적지 재선택까지 남은 시간
  }

  _center(){ return {x:this.x+this.w/2, y:this.y+this.h/2}; }

  _pickWanderTarget(){
    // 현재 위치 주변에서 걸어서 갈 수 있는 랜덤 타일 골라 BFS 경로를 만든다.
    const here = this._toTile(this._center());
    let tries=0, gx=here.x, gy=here.y;
    const r = 8; // 근방 ±r 타일 범위에서 선택
    do{
      gx = clamp(here.x + ((Math.random()*2-1)*r|0), 1, MapAPI.MAP_W-2);
      gy = clamp(here.y + ((Math.random()*2-1)*r|0), 1, MapAPI.MAP_H-2);
      tries++;
      if (tries>40) break;
    }while(!MapAPI.isWalkableTile(gx,gy));

    this.path = MapAPI.bfsPath(here, {x:gx,y:gy});
    this.pathIdx=0;

    // 약간의 정지 시간과 다음 선택까지의 간격을 준다.
    this.wanderPause = 0.2 + Math.random()*0.8;      // 0.2~1.0s 멈춤
    this.nextWanderPickIn = 2.5 + Math.random()*2.5; // 2.5~5.0s 뒤 새 목적지
  }

  _toTile(p){ return { x: Math.floor(p.x/MapAPI.TILE), y: Math.floor(p.y/MapAPI.TILE) }; }

  update(dt, world){
    const pl=world.player;
    const pc={x:pl.x+pl.w/2, y:pl.y+pl.h/2};
    const me=this._center();
    const dist=Math.hypot(pc.x-me.x, pc.y-me.y);

    // 시간 경과에 따른 난이도 보정(점점 빨라짐)
    const diffMul = 1 + world.elapsed/180; // 3분에 2배
    const speed = this.base * diffMul;

    // 상태 전환
    if (dist < this.alertRadius) this.mode="chase";
    else if (this.mode==="chase" && dist > this.dealertRadius) this.mode="wander";

    // 이동 처리
    let vx=0, vy=0;

    if (this.mode==="chase"){
      // 주기적으로 플레이어 타일까지 경로 갱신
      this.repathTimer -= dt;
      if (this.repathTimer<=0){
        this.repathTimer = 0.4; // 0.4초마다 갱신
        const s = this._toTile(me);
        const g = this._toTile(pc);
        this.path = MapAPI.bfsPath(s, g);
        this.pathIdx=0;
      }
      if (this.path && this.pathIdx < this.path.length){
        const t=this.path[this.pathIdx];
        const tx=t.x*MapAPI.TILE+MapAPI.TILE/2;
        const ty=t.y*MapAPI.TILE+MapAPI.TILE/2;
        const ddx=tx-me.x, ddy=ty-me.y;
        const d=Math.hypot(ddx,ddy);
        if (d<4) this.pathIdx++;
        else { vx=ddx/d; vy=ddy/d; }
      }else{
        // 경로가 없으면 플레이어 방향으로 직접 이동(벽은 moveAndCollide가 처리)
        const d=Math.hypot(pc.x-me.x, pc.y-me.y) || 1;
        vx=(pc.x-me.x)/d; vy=(pc.y-me.y)/d;
      }
    }else{ // wander
      // 잠깐 멈춰서기
      if (this.wanderPause > 0){
        this.wanderPause -= dt;
      }else{
        this.nextWanderPickIn -= dt;
        // 목적지 없거나 다 왔거나, 다음 선택 시점이면 새로 뽑기
        if (!this.path.length || this.pathIdx>=this.path.length || this.nextWanderPickIn<=0){
          this._pickWanderTarget();
        }
        // 경로 따라 느긋하게 이동
        if (this.path && this.pathIdx < this.path.length){
          const t=this.path[this.pathIdx];
          const tx=t.x*MapAPI.TILE+MapAPI.TILE/2;
          const ty=t.y*MapAPI.TILE+MapAPI.TILE/2;
          const ddx=tx-me.x, ddy=ty-me.y;
          const d=Math.hypot(ddx,ddy);
          if (d<4) this.pathIdx++;
          else { vx=ddx/d; vy=ddy/d; }
        }
      }
    }

    world.moveAndCollide(this, vx*speed*dt, vy*speed*dt);
  }

  draw(g){
    g.fillStyle=this.color;
    g.fillRect(this.x, this.y, this.w, this.h);
    g.fillStyle="#fff";
    g.font="12px sans-serif";
    g.textAlign="center";
    g.fillText(this.name, this.x+this.w/2, this.y-4);
  }
}


const Entities = { Player, Prefect, clamp };
