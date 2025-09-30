// 타일맵과 구역 정의
const TILE = 32;

// 간단한 학교 맵(0:바닥, 1:벽)
// 가로 40, 세로 23 => 캔버스 1280x736
const MAP_W = 40, MAP_H = 23;
const TILES = [
  "1111111111111111111111111111111111111111",
  "1000000000000000011110000000000000000001",
  "1011111111000100010010001111111111111001",
  "1000000000000100010010001000000000001001",
  "1000001010000100010010001000000000001001",
  "1000001010000100010010001000000000001001",
  "1111101010000100010010001000000000001001",
  "1000101010000111110011111000000000001001",
  "1000101010000000000000000000000000001001",
  "1000101011111111000000111111101010001001",
  "1000101000000000000000000000101010001001",
  "1000101000111111111111111100101010001001",
  "1000101000100000000000000100101010001001",
  "1000101000100111111111100100101010001001",
  "1000101000100100000000100100101010001001",
  "1000101000100100111110100100101010001001",
  "1000101000100100100000100100101010001001",
  "1000101000100100100110100100101010001001",
  "1000101000100100100100100100101010001001",
  "1000101000000100100100100100001010001001",
  "1000001000000000000000000000000010000001",
  "1000001111111111111111111111111110000001",
  "1111111111111111111111111111111111111111",
].map(r => r.split("").map(c => c==="1"?1:0));

// 구역(rect: px 기준)
const Zones = [
  // 스트레스↓ (리스크)
  { type:"food", label:"배달음식 먹기",    x: 3, y: 2, w: 4, h: 3, duration:1.5, color:"#43e6a3", effect:{stress:-25, demeritOnCaught:+10} },
  { type:"vandal", label:"교내 기물파손", x: 30, y: 6, w: 4, h: 3, duration:1.5, color:"#77ccff", effect:{stress:-20, demeritOnCaught:+15} },
  // 벌점↓ (스트레스↑)
  { type:"study", label:"공부하기",       x: 16, y: 14, w: 4, h: 3, duration:0.5, color:"#ffd166", effect:{demerit:-10, stress:+15} },
  { type:"clean", label:"청소하기",       x: 8,  y: 18, w: 4, h: 3, duration:0.5, color:"#ffd166", effect:{demerit:-8,  stress:+10} },
  // 탈출구
  { type:"exit", label:"탈출구",          x: 36, y: 1, w: 3, h: 2, duration:0,   color:"#ff6363", effect:{} },
];
// 타일 좌표→픽셀
const tileRect = (tx,ty,w,h)=>({x:tx*TILE,y:ty*TILE,w:w*TILE,h:h*TILE});
Zones.forEach(z=>Object.assign(z, tileRect(z.x,z.y,z.w,z.h)));

function isWallAtPixel(px, py){
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx<0||ty<0||tx>=MAP_W||ty>=MAP_H) return true;
  return TILES[ty][tx]===1;
}
function isWalkableTile(tx, ty){
  if (tx<0||ty<0||tx>=MAP_W||ty>=MAP_H) return false;
  return TILES[ty][tx]===0;
}
function rectIntersects(a,b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function pointInRect(x,y,r){ return x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h; }

// BFS 경로 (4방향)
function bfsPath(start, goal){
  const q=[start], W=MAP_W, H=MAP_H;
  const visited = new Uint8Array(W*H);
  const prev = new Int32Array(W*H).fill(-1);
  const idx=(x,y)=>y*W+x;
  visited[idx(start.x,start.y)]=1;

  while(q.length){
    const cur=q.shift();
    if (cur.x===goal.x && cur.y===goal.y) break;
    const neigh = [
      {x:cur.x+1,y:cur.y},{x:cur.x-1,y:cur.y},
      {x:cur.x,y:cur.y+1},{x:cur.x,y:cur.y-1},
    ];
    for(const n of neigh){
      if (!isWalkableTile(n.x,n.y)) continue;
      const id=idx(n.x,n.y);
      if (visited[id]) continue;
      visited[id]=1; prev[id]=idx(cur.x,cur.y); q.push(n);
    }
  }
  // 역추적
  const path=[];
  let gIdx=idx(goal.x,goal.y);
  if (prev[gIdx]===-1 && !(start.x===goal.x && start.y===goal.y)) return path;
  while(gIdx!==-1){
    const gy=Math.floor(gIdx/W), gx=gIdx%W;
    path.push({x:gx,y:gy});
    gIdx=prev[gIdx];
  }
  path.reverse();
  return path;
}

const MapAPI = {
  TILE, MAP_W, MAP_H, TILES, Zones,
  isWallAtPixel, isWalkableTile, rectIntersects, pointInRect, bfsPath
};
