// 키 입력 관리
const Input = {
  keys: new Set(),
  pressed: new Set(),
  init() {
    addEventListener('keydown', e=>{
      this.keys.add(e.key.toLowerCase());
      this.pressed.add(e.key.toLowerCase());
      // 스페이스, 화살표 스크롤 방지
      if ([" ", "arrowup","arrowdown","arrowleft","arrowright"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    }, {passive:false});
    addEventListener('keyup', e=>{
      this.keys.delete(e.key.toLowerCase());
    });
  },
  isDown(k){ return this.keys.has(k.toLowerCase()); },
  consume(k){ const had=this.pressed.has(k.toLowerCase()); this.pressed.delete(k.toLowerCase()); return had; },
  endFrame(){ this.pressed.clear(); }
};
