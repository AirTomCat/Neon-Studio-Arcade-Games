
window.StudioArcade = (() => {
  let audioCtx = null;
  let soundOn = true;

  function beep(freq = 440, dur = 0.09, type = "triangle", vol = 0.08) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.value = vol;
      o.connect(g); g.connect(audioCtx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.stop(audioCtx.currentTime + dur + 0.01);
    } catch {}
  }

  function makeEnv(canvas, scoreEl, bestEl, key, accent) {
    const ctx = canvas.getContext("2d");
    let best = Number(localStorage.getItem(key) || 0);
    bestEl.textContent = String(best);
    let score = 0, shake = 0, particles = [];
    const setScore = (v) => {
      score = v; scoreEl.textContent = String(score);
      if (score > best) { best = score; bestEl.textContent = String(best); localStorage.setItem(key, String(best)); }
    };
    const burst = (x, y, col = accent, n = 14) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4;
        particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 24 + Math.random()*14, col });
      }
      shake = Math.min(8, shake + 3);
    };
    const beginFrame = () => {
      ctx.save();
      if (shake > 0.2) { ctx.translate((Math.random()-0.5)*shake, (Math.random()-0.5)*shake); shake *= 0.85; }
      const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
      g.addColorStop(0, "#070b16"); g.addColorStop(1, "#10182e");
      ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    const endFrame = () => {
      particles = particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.life--;
        ctx.globalAlpha = Math.max(0, p.life / 36);
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI*2); ctx.fill();
        return p.life > 0;
      });
      ctx.globalAlpha = 1;
      ctx.restore();
    };
    return { ctx, setScore, getScore: () => score, burst, beginFrame, endFrame, beep };
  }

  const engines = {
    pong(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      let ly=170, ry=170, bx=380, by=220, vx=5.2, vy=3.4, keys={};
      window.addEventListener("keydown", ev => keys[ev.key]=true);
      window.addEventListener("keyup", ev => keys[ev.key]=false);
      const reset = () => { ly=ry=170; bx=380; by=220; vx=5.2; vy=3.4; e.setScore(0); };
      const loop = () => {
        e.beginFrame();
        if (keys["w"]||keys["ArrowUp"]) ly = Math.max(10, ly-7.5);
        if (keys["s"]||keys["ArrowDown"]) ly = Math.min(340, ly+7.5);
        ry += (by - (ry+45))*0.085;
        bx += vx; by += vy;
        if (by<10||by>430) { vy*=-1; e.beep(300, 0.05); }
        if (bx<42 && by>ly && by<ly+90) { vx=Math.abs(vx)*1.04; e.setScore(e.getScore()+10); e.burst(bx,by,accent,12); e.beep(520,0.07); }
        if (bx>718 && by>ry && by<ry+90) { vx=-Math.abs(vx)*1.04; e.burst(bx,by,"#fff",10); e.beep(420,0.07); }
        if (bx<0||bx>760) { bx=380; by=220; vx=bx<0?5.2:-5.2; e.beep(180,0.18,"sawtooth"); }
        e.ctx.setLineDash([8,8]); e.ctx.strokeStyle="rgba(255,255,255,0.14)";
        e.ctx.beginPath(); e.ctx.moveTo(380,0); e.ctx.lineTo(380,440); e.ctx.stroke(); e.ctx.setLineDash([]);
        e.ctx.shadowBlur=16; e.ctx.shadowColor=accent;
        e.ctx.fillStyle=accent; e.ctx.beginPath(); e.ctx.roundRect(24,ly,14,90,7); e.ctx.fill();
        e.ctx.shadowColor="#fff"; e.ctx.fillStyle="#eef4ff"; e.ctx.beginPath(); e.ctx.roundRect(722,ry,14,90,7); e.ctx.fill();
        e.ctx.beginPath(); e.ctx.arc(bx,by,9,0,Math.PI*2); e.ctx.fill();
        e.ctx.shadowBlur=0;
        e.endFrame(); requestAnimationFrame(loop);
      };
      loop(); return { reset };
    },

    arkanoid(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      let px=320, pw=116, bx=380, by=280, vx=4.6, vy=-4.6, bricks=[], keys={};
      const reset = () => {
        px=320; bx=380; by=280; vx=4.6; vy=-4.6; e.setScore(0); bricks=[];
        for(let r=0;r<4;r++) for(let col=0;col<10;col++) bricks.push({x:36+col*69,y:42+r*28,w:61,h:19,a:true});
      };
      window.addEventListener("keydown", ev => keys[ev.key]=true);
      window.addEventListener("keyup", ev => keys[ev.key]=false);
      c.addEventListener("pointermove", ev => { const r=c.getBoundingClientRect(); px=(ev.clientX-r.left)*(c.width/r.width)-pw/2; });
      const loop = () => {
        e.beginFrame();
        if (keys["ArrowLeft"]||keys["a"]) px-=8; if (keys["ArrowRight"]||keys["d"]) px+=8;
        px = Math.max(0, Math.min(c.width-pw, px));
        bx+=vx; by+=vy;
        if (bx<10||bx>c.width-10) vx*=-1;
        if (by<10) vy*=-1;
        if (by>388 && bx>px && bx<px+pw) { vy=-Math.abs(vy)*1.02; e.burst(bx,by,accent,10); e.beep(480,0.06); }
        if (by>c.height+20) reset();
        bricks.forEach(b => {
          if (!b.a) return;
          e.ctx.fillStyle=accent; e.ctx.beginPath(); e.ctx.roundRect(b.x,b.y,b.w,b.h,6); e.ctx.fill();
          if (bx>b.x && bx<b.x+b.w && by>b.y && by<b.y+b.h) {
            b.a=false; vy*=-1; e.burst(b.x+b.w/2, b.y+b.h/2, accent, 16); e.setScore(e.getScore()+25); e.beep(640,0.07);
          }
        });
        e.ctx.fillStyle="#eef4ff"; e.ctx.beginPath(); e.ctx.roundRect(px,398,pw,14,7); e.ctx.fill();
        e.ctx.beginPath(); e.ctx.arc(bx,by,8,0,Math.PI*2); e.ctx.fill();
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    invaders(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      let px=380, bullets=[], aliens=[], dir=1, tick=0, keys={};
      const reset = () => {
        px=380; bullets=[]; aliens=[]; dir=1; e.setScore(0);
        for(let r=0;r<4;r++) for(let col=0;col<9;col++) aliens.push({x:80+col*66, y:44+r*36, a:true});
      };
      const shoot = () => { bullets.push({x:px, y:382}); e.beep(720,0.05,"square",0.05); };
      window.addEventListener("keydown", ev => { keys[ev.key]=true; if(ev.key===" ") shoot(); });
      window.addEventListener("keyup", ev => keys[ev.key]=false);
      c.addEventListener("pointerdown", shoot);
      const loop = () => {
        e.beginFrame();
        if (keys["ArrowLeft"]||keys["a"]) px=Math.max(24,px-7);
        if (keys["ArrowRight"]||keys["d"]) px=Math.min(736,px+7);
        if (++tick % 24 === 0) {
          let edge=false;
          aliens.forEach(a => { if(a.a){ a.x += dir*18; if(a.x<30||a.x>730) edge=true; }});
          if (edge) { dir*=-1; aliens.forEach(a => a.y += 16); }
        }
        bullets.forEach(b => b.y -= 9);
        bullets = bullets.filter(b => b.y > 0);
        aliens.forEach(a => {
          if (!a.a) return;
          e.ctx.fillStyle="#ff595e"; e.ctx.beginPath(); e.ctx.roundRect(a.x-16, a.y-11, 32, 22, 6); e.ctx.fill();
          bullets.forEach(b => {
            if (Math.abs(b.x-a.x)<18 && Math.abs(b.y-a.y)<14) {
              a.a=false; b.y=-99; e.burst(a.x,a.y,"#ff595e",18); e.setScore(e.getScore()+30); e.beep(320,0.08,"sawtooth");
            }
          });
        });
        e.ctx.fillStyle="#ffe66d"; bullets.forEach(b => e.ctx.fillRect(b.x-2, b.y-10, 4, 12));
        e.ctx.fillStyle=accent; e.ctx.beginPath(); e.ctx.moveTo(px,380); e.ctx.lineTo(px-18,412); e.ctx.lineTo(px+18,412); e.ctx.closePath(); e.ctx.fill();
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    asteroids(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      let ship, bullets, rocks, keys={};
      const reset = () => {
        ship = {x:380, y:220, a:-Math.PI/2, vx:0, vy:0};
        bullets=[]; rocks=[]; e.setScore(0);
        for(let i=0;i<7;i++) rocks.push({x:Math.random()*760, y:Math.random()*140, vx:(Math.random()-0.5)*3, vy:(Math.random()-0.5)*3, r:26});
      };
      window.addEventListener("keydown", ev => {
        keys[ev.key]=true;
        if (ev.key===" ") { bullets.push({x:ship.x, y:ship.y, vx:Math.cos(ship.a)*9, vy:Math.sin(ship.a)*9, life:48}); e.beep(680,0.05,"square",0.05); }
      });
      window.addEventListener("keyup", ev => keys[ev.key]=false);
      const loop = () => {
        e.beginFrame();
        if (keys["ArrowLeft"]||keys["a"]) ship.a -= 0.08;
        if (keys["ArrowRight"]||keys["d"]) ship.a += 0.08;
        if (keys["ArrowUp"]||keys["w"]) { ship.vx += Math.cos(ship.a)*0.22; ship.vy += Math.sin(ship.a)*0.22; }
        ship.x = (ship.x + ship.vx + 760)%760; ship.y = (ship.y + ship.vy + 440)%440;
        ship.vx *= 0.99; ship.vy *= 0.99;
        bullets = bullets.filter(b => { b.x=(b.x+b.vx+760)%760; b.y=(b.y+b.vy+440)%440; return --b.life>0; });
        rocks.forEach(r => {
          r.x=(r.x+r.vx+760)%760; r.y=(r.y+r.vy+440)%440;
          e.ctx.strokeStyle=accent; e.ctx.lineWidth=2; e.ctx.beginPath(); e.ctx.arc(r.x,r.y,r.r,0,Math.PI*2); e.ctx.stroke();
        });
        bullets.forEach(b => {
          e.ctx.fillStyle="#ffe66d"; e.ctx.beginPath(); e.ctx.arc(b.x,b.y,3,0,Math.PI*2); e.ctx.fill();
          rocks = rocks.filter(r => {
            if (Math.hypot(r.x-b.x, r.y-b.y) < r.r) {
              b.life=0; e.burst(r.x,r.y,accent,18); e.setScore(e.getScore()+40); e.beep(240,0.09,"sawtooth"); return false;
            }
            return true;
          });
        });
        e.ctx.save(); e.ctx.translate(ship.x, ship.y); e.ctx.rotate(ship.a);
        e.ctx.strokeStyle="#fff"; e.ctx.lineWidth=2.5; e.ctx.beginPath(); e.ctx.moveTo(16,0); e.ctx.lineTo(-12,-10); e.ctx.lineTo(-12,10); e.ctx.closePath(); e.ctx.stroke();
        e.ctx.restore();
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    tron(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const W=76, H=44, sz=10;
      let grid, p1, p2, tick=0, over=false;
      const reset = () => {
        grid = Array.from({length:H}, () => Array(W).fill(0));
        p1 = {x:16, y:22, dx:1, dy:0}; p2 = {x:60, y:22, dx:-1, dy:0}; over=false; e.setScore(0);
      };
      window.addEventListener("keydown", ev => {
        if((ev.key==="ArrowUp"||ev.key==="w")&&p1.dy!==1){p1.dx=0;p1.dy=-1;}
        if((ev.key==="ArrowDown"||ev.key==="s")&&p1.dy!==-1){p1.dx=0;p1.dy=1;}
        if((ev.key==="ArrowLeft"||ev.key==="a")&&p1.dx!==1){p1.dx=-1;p1.dy=0;}
        if((ev.key==="ArrowRight"||ev.key==="d")&&p1.dx!==-1){p1.dx=1;p1.dy=0;}
      });
      const loop = () => {
        e.beginFrame();
        if (!over && ++tick % 3 === 0) {
          grid[p1.y][p1.x] = 1; grid[p2.y][p2.x] = 2;
          p1.x += p1.dx; p1.y += p1.dy;
          const opts = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy]) => !grid[p2.y+dy]?.[p2.x+dx] && p2.x+dx>=0 && p2.x+dx<W && p2.y+dy>=0 && p2.y+dy<H);
          if (opts.length) { const [dx,dy] = opts.find(([dx,dy]) => dx===p2.dx&&dy===p2.dy) || opts[0]; p2.dx=dx; p2.dy=dy; }
          p2.x += p2.dx; p2.y += p2.dy;
          if (p1.x<0||p1.x>=W||p1.y<0||p1.y>=H||grid[p1.y][p1.x]) { over=true; e.beep(160,0.2,"sawtooth"); }
          else if (p2.x<0||p2.x>=W||p2.y<0||p2.y>=H||grid[p2.y][p2.x]) { e.setScore(e.getScore()+100); reset(); }
          else e.setScore(e.getScore()+1);
        }
        for(let r=0;r<H;r++) for(let col=0;col<W;col++) if(grid[r][col]) {
          e.ctx.fillStyle = grid[r][col]===1 ? accent : "#ff595e";
          e.ctx.fillRect(col*sz, r*sz, sz-1, sz-1);
        }
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    blackjack(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const drawCard = () => Math.min(10, 1 + Math.floor(Math.random()*13));
      const sum = (h) => h.reduce((a,b) => a+b, 0);
      let player=[], dealer=[], msg="Click HIT or STAND";
      const reset = () => { player=[drawCard(), drawCard()]; dealer=[drawCard(), drawCard()]; msg="Click HIT or STAND"; };
      const btns = [[190,340,120,48,"HIT"],[325,340,120,48,"STAND"],[460,340,120,48,"DEAL"]];
      c.addEventListener("pointerdown", ev => {
        const r=c.getBoundingClientRect(), mx=(ev.clientX-r.left)*(c.width/r.width), my=(ev.clientY-r.top)*(c.height/r.height);
        btns.forEach(([x,y,w,h,lbl]) => {
          if (mx>=x&&mx<=x+w&&my>=y&&my<=y+h) {
            e.beep(520,0.06);
            if (lbl==="DEAL") reset();
            else if (lbl==="HIT") { player.push(drawCard()); if(sum(player)>21) msg="BUST! Click DEAL"; }
            else if (lbl==="STAND") {
              while(sum(dealer)<17) dealer.push(drawCard());
              if (sum(dealer)>21 || sum(player)>sum(dealer)) { msg="YOU WIN!"; e.setScore(e.getScore()+100); e.burst(380,180,accent,24); }
              else msg="DEALER WINS — Click DEAL";
            }
          }
        });
      });
      const drawHand = (h, y, label) => {
        e.ctx.fillStyle="#98a8c4"; e.ctx.font="bold 16px sans-serif"; e.ctx.fillText(`${label}: ${sum(h)}`, 190, y-12);
        h.forEach((v,i) => {
          e.ctx.fillStyle="#f4f8ff"; e.ctx.beginPath(); e.ctx.roundRect(190+i*76, y, 64, 92, 10); e.ctx.fill();
          e.ctx.fillStyle="#0b1222"; e.ctx.font="900 28px sans-serif"; e.ctx.fillText(String(v), 210+i*76, y+56);
        });
      };
      const loop = () => {
        e.beginFrame();
        drawHand(dealer, 54, "DEALER");
        drawHand(player, 198, "PLAYER");
        e.ctx.fillStyle=accent; e.ctx.font="800 18px sans-serif"; e.ctx.fillText(msg, 190, 324);
        btns.forEach(([x,y,w,h,lbl]) => {
          e.ctx.fillStyle = lbl==="HIT" ? accent : "#1c2842";
          e.ctx.beginPath(); e.ctx.roundRect(x,y,w,h,10); e.ctx.fill();
          e.ctx.fillStyle = lbl==="HIT" ? "#060e18" : "#eef4ff";
          e.ctx.font="800 16px sans-serif"; e.ctx.fillText(lbl, x+36, y+30);
        });
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    flood(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const N=10, sz=32, ox=220, oy=24, pal=[accent,"#ff595e","#ffca3a","#3a86ff","#8ac926","#c77dff"];
      let g, moves=0;
      const reset = () => { g=Array.from({length:N},()=>Array.from({length:N},()=>Math.floor(Math.random()*6))); moves=0; e.setScore(0); };
      const flood = (newCol) => {
        const oldCol = g[0][0]; if (oldCol===newCol) return;
        const st=[[0,0]], seen=new Set();
        while(st.length){
          const [r,col]=st.pop(), k=r+","+col; if(seen.has(k)) continue; seen.add(k);
          if(g[r]?.[col]===oldCol){ g[r][col]=newCol; st.push([r+1,col],[r-1,col],[r,col+1],[r,col-1]); }
        }
        moves++; e.setScore(Math.max(0, 220 - moves*10)); e.beep(480+newCol*40, 0.06);
      };
      c.addEventListener("pointerdown", ev => {
        const r=c.getBoundingClientRect(), mx=(ev.clientX-r.left)*(c.width/r.width), my=(ev.clientY-r.top)*(c.height/r.height);
        if (my>=368 && my<=418) {
          const idx = Math.floor((mx - 200)/62);
          if (idx>=0 && idx<6) flood(idx);
        }
      });
      const loop = () => {
        e.beginFrame();
        for(let r=0;r<N;r++) for(let col=0;col<N;col++) {
          e.ctx.fillStyle=pal[g[r][col]]; e.ctx.fillRect(ox+col*sz, oy+r*sz, sz-2, sz-2);
        }
        pal.forEach((col,i) => {
          e.ctx.fillStyle=col; e.ctx.beginPath(); e.ctx.roundRect(200+i*62, 368, 50, 46, 10); e.ctx.fill();
        });
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    minesweeper(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const N=10, sz=38, ox=190, oy=30; let board, over;
      const reset = () => {
        over=false; e.setScore(0);
        board=Array.from({length:N},()=>Array.from({length:N},()=>({m:false,r:false,f:false,n:0})));
        let p=0; while(p<14){ const r=Math.floor(Math.random()*N),col=Math.floor(Math.random()*N); if(!board[r][col].m){board[r][col].m=true;p++;} }
        for(let r=0;r<N;r++) for(let col=0;col<N;col++){ let cnt=0; for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) if(board[r+dr]?.[col+dc]?.m)cnt++; board[r][col].n=cnt; }
      };
      const rev = (r,col) => {
        const cell=board[r]?.[col]; if(!cell||cell.r||cell.f) return;
        cell.r=true; if(cell.m){ over=true; e.burst(ox+col*sz+19,oy+r*sz+19,"#ff595e",24); e.beep(150,0.2,"sawtooth"); return; }
        e.setScore(e.getScore()+10); e.beep(520,0.04);
        if(cell.n===0) for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) rev(r+dr,col+dc);
      };
      c.addEventListener("contextmenu", ev => ev.preventDefault());
      c.addEventListener("pointerdown", ev => {
        if(over) return;
        const rect=c.getBoundingClientRect();
        const col=Math.floor(((ev.clientX-rect.left)*(c.width/rect.width)-ox)/sz);
        const r=Math.floor(((ev.clientY-rect.top)*(c.height/rect.height)-oy)/sz);
        if(r>=0&&r<N&&col>=0&&col<N){ if(ev.button===2) board[r][col].f=!board[r][col].f; else rev(r,col); }
      });
      const loop = () => {
        e.beginFrame();
        for(let r=0;r<N;r++) for(let col=0;col<N;col++){
          const cell=board[r][col], x=ox+col*sz, y=oy+r*sz;
          e.ctx.fillStyle = cell.r ? (cell.m?"#ff595e":"#162038") : "#223254";
          e.ctx.beginPath(); e.ctx.roundRect(x+2,y+2,sz-4,sz-4,6); e.ctx.fill();
          e.ctx.strokeStyle = cell.r ? "rgba(255,255,255,0.08)" : accent; e.ctx.stroke();
          e.ctx.font="bold 16px sans-serif"; e.ctx.textAlign="center";
          if(cell.f&&!cell.r){e.ctx.fillStyle="#ffca3a";e.ctx.fillText("⚑",x+sz/2,y+sz/2+6);}
          else if(cell.r&&cell.m){e.ctx.fillStyle="#fff";e.ctx.fillText("✹",x+sz/2,y+sz/2+6);}
          else if(cell.r&&cell.n>0){e.ctx.fillStyle=accent;e.ctx.fillText(String(cell.n),x+sz/2,y+sz/2+6);}
        }
        e.ctx.textAlign="start"; e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    tictactoe(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const ox=215, oy=55, sz=110; let b, done;
      const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const check=()=>wins.find(([x,y,z])=>b[x]&&b[x]===b[y]&&b[y]===b[z]);
      const reset=()=>{ b=Array(9).fill(""); done=false; };
      c.addEventListener("pointerdown", ev => {
        if(done) return;
        const rect=c.getBoundingClientRect();
        const col=Math.floor(((ev.clientX-rect.left)*(c.width/rect.width)-ox)/sz);
        const r=Math.floor(((ev.clientY-rect.top)*(c.height/rect.height)-oy)/sz);
        const i=r*3+col;
        if(r>=0&&r<3&&col>=0&&col<3&&!b[i]){
          b[i]="X"; e.beep(540,0.06);
          if(check()){ done=true; e.setScore(e.getScore()+100); e.burst(380,220,accent,24); return; }
          const emp=b.map((v,idx)=>v?-1:idx).filter(v=>v>=0);
          if(emp.length){ b[emp[Math.floor(Math.random()*emp.length)]]="O"; if(check()) done=true; }
        }
      });
      const loop = () => {
        e.beginFrame();
        for(let i=0;i<9;i++){
          const x=ox+(i%3)*sz, y=oy+Math.floor(i/3)*sz;
          e.ctx.fillStyle="#162036"; e.ctx.beginPath(); e.ctx.roundRect(x+6,y+6,sz-12,sz-12,14); e.ctx.fill();
          e.ctx.strokeStyle=accent; e.ctx.stroke();
          if(b[i]){ e.ctx.fillStyle=b[i]==="X"?accent:"#ff595e"; e.ctx.font="900 54px sans-serif"; e.ctx.textAlign="center"; e.ctx.fillText(b[i],x+sz/2,y+sz/2+18); }
        }
        e.ctx.textAlign="start"; e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    memory(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const syms=["★","◆","▲","●","☀","☾","⚡","❄"], ox=180, oy=40, sz=92;
      let cards, open, lock;
      const reset=()=>{ e.setScore(0); open=[]; lock=false; cards=[...syms,...syms].sort(()=>Math.random()-0.5).map(s=>({s,f:false,m:false})); };
      c.addEventListener("pointerdown", ev => {
        if(lock) return;
        const rect=c.getBoundingClientRect();
        const col=Math.floor(((ev.clientX-rect.left)*(c.width/rect.width)-ox)/sz);
        const r=Math.floor(((ev.clientY-rect.top)*(c.height/rect.height)-oy)/sz);
        const idx=r*4+col;
        if(r>=0&&r<4&&col>=0&&col<4&&!cards[idx].f&&!cards[idx].m){
          cards[idx].f=true; open.push(idx); e.beep(480,0.05);
          if(open.length===2){
            const [a,b]=open;
            if(cards[a].s===cards[b].s){ cards[a].m=cards[b].m=true; open=[]; e.setScore(e.getScore()+50); e.beep(720,0.09); }
            else { lock=true; setTimeout(()=>{cards[a].f=cards[b].f=false; open=[]; lock=false;},520); }
          }
        }
      });
      const loop=()=>{
        e.beginFrame();
        cards.forEach((card,i)=>{
          const x=ox+(i%4)*sz, y=oy+Math.floor(i/4)*sz;
          e.ctx.fillStyle=card.m?"rgba(0,245,212,0.18)":(card.f?"#1f2e4d":"#141d32");
          e.ctx.beginPath(); e.ctx.roundRect(x+5,y+5,sz-10,sz-10,12); e.ctx.fill();
          e.ctx.strokeStyle=card.f||card.m?accent:"rgba(255,255,255,0.16)"; e.ctx.stroke();
          if(card.f||card.m){ e.ctx.fillStyle=accent; e.ctx.font="bold 36px sans-serif"; e.ctx.textAlign="center"; e.ctx.fillText(card.s,x+sz/2,y+sz/2+12); }
        });
        e.ctx.textAlign="start"; e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    simon(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const cols=["#ff595e","#8ac926","#1982c4","#ffca3a"], freqs=[261.6,329.6,392,523.3];
      const rects=[[200,45,170,165],[390,45,170,165],[200,230,170,165],[390,230,170,165]];
      let seq=[], step=0, lit=-1, playing=false;
      const playSeq=()=>{ playing=true; step=0; seq.forEach((p,idx)=>{ setTimeout(()=>{lit=p;e.beep(freqs[p],0.22);},idx*500+250); setTimeout(()=>{lit=-1;if(idx===seq.length-1)playing=false;},idx*500+520); }); };
      const next=()=>{ seq.push(Math.floor(Math.random()*4)); e.setScore((seq.length-1)*25); playSeq(); };
      const reset=()=>{ seq=[]; next(); };
      c.addEventListener("pointerdown", ev => {
        if(playing) return;
        const r=c.getBoundingClientRect(), mx=(ev.clientX-r.left)*(c.width/r.width), my=(ev.clientY-r.top)*(c.height/r.height);
        rects.forEach(([x,y,w,h],i)=>{
          if(mx>=x&&mx<=x+w&&my>=y&&my<=y+h){ lit=i; e.beep(freqs[i],0.18); setTimeout(()=>lit=-1,180); if(i===seq[step]){step++; if(step===seq.length) setTimeout(next,450);} else reset(); }
        });
      });
      const loop=()=>{ e.beginFrame(); rects.forEach(([x,y,w,h],i)=>{ e.ctx.fillStyle=lit===i?"#fff":cols[i]; e.ctx.globalAlpha=lit===i?1:0.65; e.ctx.beginPath(); e.ctx.roundRect(x,y,w,h,20); e.ctx.fill(); }); e.ctx.globalAlpha=1; e.endFrame(); requestAnimationFrame(loop); };
      reset(); loop(); return { reset };
    },

    sliding(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const ox=200, oy=40, sz=90; let tiles=[];
      const reset=()=>{
        tiles=[...Array(15).keys()].map(x=>x+1).concat([0]);
        for(let k=0;k<120;k++){ const z=tiles.indexOf(0),r=Math.floor(z/4),col=z%4, nb=[[r-1,col],[r+1,col],[r,col-1],[r,col+1]].filter(([rr,cc])=>rr>=0&&rr<4&&cc>=0&&cc<4); const [nr,nc]=nb[Math.floor(Math.random()*nb.length)]; const ni=nr*4+nc; [tiles[z],tiles[ni]]=[tiles[ni],tiles[z]]; }
        e.setScore(0);
      };
      c.addEventListener("pointerdown", ev => {
        const rect=c.getBoundingClientRect(), col=Math.floor(((ev.clientX-rect.left)*(c.width/rect.width)-ox)/sz), r=Math.floor(((ev.clientY-rect.top)*(c.height/rect.height)-oy)/sz);
        if(r>=0&&r<4&&col>=0&&col<4){ const i=r*4+col, z=tiles.indexOf(0), zr=Math.floor(z/4), zc=z%4; if(Math.abs(r-zr)+Math.abs(col-zc)===1){ [tiles[i],tiles[z]]=[tiles[z],tiles[i]]; e.setScore(e.getScore()+5); e.beep(500,0.05); } }
      });
      const loop=()=>{
        e.beginFrame();
        tiles.forEach((v,i)=>{ if(!v) return; const x=ox+(i%4)*sz, y=oy+Math.floor(i/4)*sz; e.ctx.fillStyle="#192642"; e.ctx.beginPath(); e.ctx.roundRect(x+4,y+4,sz-8,sz-8,12); e.ctx.fill(); e.ctx.strokeStyle=accent; e.ctx.stroke(); e.ctx.fillStyle="#eef4ff"; e.ctx.font="800 28px sans-serif"; e.ctx.textAlign="center"; e.ctx.fillText(String(v),x+sz/2,y+sz/2+10); });
        e.ctx.textAlign="start"; e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    tetris(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const W=10, H=18, sz=22, ox=270, oy=22;
      const shapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]];
      let grid, cur, tick=0;
      const spawn=()=>{ cur={x:3,y:0,s:shapes[Math.floor(Math.random()*shapes.length)]}; };
      const col=(nx,ny,ns)=>ns.some((row,r)=>row.some((v,cc)=>v&&(nx+cc<0||nx+cc>=W||ny+r>=H||grid[ny+r]?.[nx+cc])));
      const merge=()=>{ cur.s.forEach((row,r)=>row.forEach((v,cc)=>{if(v&&cur.y+r>=0)grid[cur.y+r][cur.x+cc]=1;})); grid=grid.filter(row=>{const f=row.every(Boolean); if(f){e.setScore(e.getScore()+100);e.beep(700,0.1);} return !f;}); while(grid.length<H)grid.unshift(Array(W).fill(0)); spawn(); };
      const reset=()=>{ grid=Array.from({length:H},()=>Array(W).fill(0)); e.setScore(0); spawn(); };
      window.addEventListener("keydown", ev => {
        if(ev.key==="ArrowLeft"&&!col(cur.x-1,cur.y,cur.s)) cur.x--;
        if(ev.key==="ArrowRight"&&!col(cur.x+1,cur.y,cur.s)) cur.x++;
        if(ev.key==="ArrowDown"&&!col(cur.x,cur.y+1,cur.s)) cur.y++;
        if(ev.key==="ArrowUp"){ const rot=cur.s[0].map((_,i)=>cur.s.map(row=>row[i]).reverse()); if(!col(cur.x,cur.y,rot)){cur.s=rot;e.beep(460,0.04);} }
      });
      const loop=()=>{
        e.beginFrame();
        if(++tick%24===0){ if(!col(cur.x,cur.y+1,cur.s)) cur.y++; else merge(); }
        e.ctx.strokeStyle=accent; e.ctx.strokeRect(ox,oy,W*sz,H*sz);
        for(let r=0;r<H;r++) for(let cc=0;cc<W;cc++) if(grid[r][cc]){ e.ctx.fillStyle="#3a86ff"; e.ctx.fillRect(ox+cc*sz+1,oy+r*sz+1,sz-2,sz-2); }
        cur.s.forEach((row,r)=>row.forEach((v,cc)=>{ if(v){ e.ctx.fillStyle=accent; e.ctx.fillRect(ox+(cur.x+cc)*sz+1,oy+(cur.y+r)*sz+1,sz-2,sz-2); }}));
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    snake(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      let s, d, f, t=0;
      const reset=()=>{ s=[{x:12,y:9},{x:11,y:9},{x:10,y:9}]; d={x:1,y:0}; f={x:20,y:9}; e.setScore(0); };
      window.addEventListener("keydown", ev => {
        if((ev.key==="ArrowUp"||ev.key==="w")&&d.y!==1) d={x:0,y:-1};
        if((ev.key==="ArrowDown"||ev.key==="s")&&d.y!==-1) d={x:0,y:1};
        if((ev.key==="ArrowLeft"||ev.key==="a")&&d.x!==1) d={x:-1,y:0};
        if((ev.key==="ArrowRight"||ev.key==="d")&&d.x!==-1) d={x:1,y:0};
      });
      const loop=()=>{
        e.beginFrame();
        if(++t%6===0){
          const h={x:(s[0].x+d.x+30)%30, y:(s[0].y+d.y+18)%18}; s.unshift(h);
          if(h.x===f.x&&h.y===f.y){ e.setScore(e.getScore()+25); e.burst(f.x*25+12,f.y*24+12,"#ff595e",18); e.beep(620,0.07); f={x:Math.floor(Math.random()*30),y:Math.floor(Math.random()*18)}; }
          else s.pop();
        }
        e.ctx.fillStyle="#ff595e"; e.ctx.beginPath(); e.ctx.arc(f.x*25+12,f.y*24+12,9,0,Math.PI*2); e.ctx.fill();
        s.forEach((p,i)=>{ e.ctx.fillStyle=i===0?"#fff":accent; e.ctx.beginPath(); e.ctx.roundRect(p.x*25+2,p.y*24+2,20,20,6); e.ctx.fill(); });
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    connect4(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const R=6, C=7, sz=58, ox=177, oy=46; let g;
      const reset=()=>{ g=Array.from({length:R},()=>Array(C).fill(0)); e.setScore(0); };
      c.addEventListener("pointerdown", ev => {
        const rect=c.getBoundingClientRect(), col=Math.floor(((ev.clientX-rect.left)*(c.width/rect.width)-ox)/sz);
        if(col>=0&&col<C){
          for(let r=R-1;r>=0;r--) if(!g[r][col]){
            g[r][col]=1; e.setScore(e.getScore()+15); e.beep(500,0.06);
            const aiC=Math.floor(Math.random()*C);
            for(let ar=R-1;ar>=0;ar--) if(!g[ar][aiC]){ g[ar][aiC]=2; break; }
            break;
          }
        }
      });
      const loop=()=>{
        e.beginFrame();
        e.ctx.fillStyle="#152340"; e.ctx.beginPath(); e.ctx.roundRect(ox-10,oy-10,C*sz+20,R*sz+20,14); e.ctx.fill();
        for(let r=0;r<R;r++) for(let col=0;col<C;col++){
          e.ctx.fillStyle=g[r][col]===1?accent:(g[r][col]===2?"#ff595e":"#070b16");
          e.ctx.beginPath(); e.ctx.arc(ox+col*sz+sz/2,oy+r*sz+sz/2,22,0,Math.PI*2); e.ctx.fill();
        }
        e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    },

    chess(c, sEl, bEl, key, accent) {
      const e = makeEnv(c, sEl, bEl, key, accent);
      const ox=180, oy=20, sz=50;
      const initB=()=>[
        ["♜","♞","♝","♛","♚","♝","♞","♜"],["♟","♟","♟","♟","♟","♟","♟","♟"],
        ["","","","","","","",""],["","","","","","","",""],
        ["","","","","","","",""],["","","","","","","",""],
        ["♙","♙","♙","♙","♙","♙","♙","♙"],["♖","♘","♗","♕","♔","♗","♘","♖"]
      ];
      let b, sel=null;
      const reset=()=>{ b=initB(); sel=null; e.setScore(0); };
      c.addEventListener("pointerdown", ev => {
        const rect=c.getBoundingClientRect(), col=Math.floor(((ev.clientX-rect.left)*(c.width/rect.width)-ox)/sz), r=Math.floor(((ev.clientY-rect.top)*(c.height/rect.height)-oy)/sz);
        if(r<0||r>=8||col<0||col>=8) return;
        if(!sel){ if(b[r][col]) sel=[r,col]; }
        else { const [sr,sc]=sel; if(sr!==r||sc!==col){ if(b[r][col]){e.setScore(e.getScore()+50);e.burst(ox+col*sz+25,oy+r*sz+25,accent,16);e.beep(620,0.08);} else e.beep(420,0.04); b[r][col]=b[sr][sc]; b[sr][sc]=""; } sel=null; }
      });
      const loop=()=>{
        e.beginFrame();
        for(let r=0;r<8;r++) for(let col=0;col<8;col++){
          e.ctx.fillStyle=(r+col)%2===0?"#24324f":"#141d31";
          if(sel&&sel[0]===r&&sel[1]===col) e.ctx.fillStyle=accent;
          e.ctx.fillRect(ox+col*sz,oy+r*sz,sz,sz);
          if(b[r][col]){ e.ctx.fillStyle="#fff"; e.ctx.font="32px serif"; e.ctx.textAlign="center"; e.ctx.fillText(b[r][col],ox+col*sz+sz/2,oy+r*sz+36); }
        }
        e.ctx.textAlign="start"; e.endFrame(); requestAnimationFrame(loop);
      };
      reset(); loop(); return { reset };
    }
  };

  return {
    mount(name, canvas, scoreEl, bestEl, key, accent) {
      return (engines[name] || engines.pong)(canvas, scoreEl, bestEl, key, accent);
    },
    toggleSound() { soundOn = !soundOn; return soundOn; }
  };
})();
