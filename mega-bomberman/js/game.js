"use strict";
(function(){

const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
ctx.imageSmoothingEnabled = false;

const TILE = 32, COLS = 15, ROWS = 13, HUD = 64, W = 480, H = 480;
const DV = { U:[0,-1], D:[0,1], L:[-1,0], R:[1,0] };
const OPP = { U:'D', D:'U', L:'R', R:'L' };

const STAGES = [
  {name:'GRASS LAND',   floor:['#4cb24e','#39873c'], soft:['#eac87a','#b08848'], wall:['#d4dcec','#8a96b4']},
  {name:'SUNNY DESERT', floor:['#ddaa55','#b88438'], soft:['#f0d8a0','#b89048'], wall:['#d4dcec','#8a96b4']},
  {name:'AQUA WORLD',   floor:['#4a94dc','#3270a8'], soft:['#4cd0bc','#209c84'], wall:['#b8ccf0','#6884b4']},
  {name:'LAVA ZONE',    floor:['#c85c38','#98402a'], soft:['#88584c','#5c3830'], wall:['#c8a098','#806058']},
  {name:'ICE LAND',     floor:['#d8ecfc','#a8c8e8'], soft:['#eef8ff','#94b0d4'], wall:['#d4dcec','#8a96b4']},
  {name:'NIGHT WORLD',  floor:['#6058b8','#46408c'], soft:['#8c78d0','#6050a0'], wall:['#a8a0d8','#686098']}
];

const ENEMY_COUNT = [4,6,8,10,12,14];
const ENEMY_POOL = [
  ['ballom'],
  ['ballom','ballom','onil'],
  ['ballom','onil','onil','pass'],
  ['onil','onil','pass','dahl'],
  ['onil','pass','pass','dahl'],
  ['pass','pass','dahl','dahl']
];
const ESP = { ballom:2.9, onil:3.2, pass:4.4, dahl:2.4 };
const SPAWNS = [[13,1],[1,11],[13,11],[7,11],[1,7],[13,7],[7,1],[11,1],[3,11],[11,11],[5,1],[9,1],[1,5],[13,5]];

const F3 = {
 ' ':[ '   ','   ','   ','   ','   '],
 'A':[ ' X ','X X','XXX','X X','X X'],
 'B':[ 'XX ','X X','XX ','X X','XX '],
 'C':[ ' XX','X  ','X  ','X  ',' XX'],
 'D':[ 'XX ','X X','X X','X X','XX '],
 'E':[ 'XXX','X  ','XX ','X  ','XXX'],
 'F':[ 'XXX','X  ','XX ','X  ','X  '],
 'G':[ ' XX','X  ','X X','X X',' XX'],
 'H':[ 'X X','X X','XXX','X X','X X'],
 'I':[ 'XXX',' X ',' X ',' X ','XXX'],
 'J':[ '  X','  X','  X','X X',' X '],
 'K':[ 'X X','XX ','X  ','XX ','X X'],
 'L':[ 'X  ','X  ','X  ','X  ','XXX'],
 'M':[ 'X X','XXX','XXX','X X','X X'],
 'N':[ 'X X','XXX','XXX','X X','X X'],
 'O':[ ' X ','X X','X X','X X',' X '],
 'P':[ 'XX ','X X','XX ','X  ','X  '],
 'Q':[ ' X ','X X','X X','XX ',' XX'],
 'R':[ 'XX ','X X','XX ','X X','X X'],
 'S':[ ' XX','X  ',' X ','  X','XX '],
 'T':[ 'XXX',' X ',' X ',' X ',' X '],
 'U':[ 'X X','X X','X X','X X',' X '],
 'V':[ 'X X','X X','X X','X X',' X '],
 'W':[ 'X X','X X','XXX','XXX','X X'],
 'X':[ 'X X','X X',' X ','X X','X X'],
 'Y':[ 'X X','X X',' X ',' X ',' X '],
 'Z':[ 'XXX','  X',' X ','X  ','XXX'],
 '0':[ ' X ','X X','X X','X X',' X '],
 '1':[ ' X ','XX ',' X ',' X ','XXX'],
 '2':[ 'XX ','  X',' X ','X  ','XXX'],
 '3':[ 'XX ','  X',' X ','  X','XX '],
 '4':[ 'X X','X X','XXX','  X','  X'],
 '5':[ 'XXX','X  ','XX ','  X','XX '],
 '6':[ ' XX','X  ','XX ','X X',' XX'],
 '7':[ 'XXX','  X',' X ',' X ',' X '],
 '8':[ ' X ','X X',' X ','X X',' X '],
 '9':[ ' X ','X X',' XX','  X','XX '],
 '-':[ '   ','   ','XXX','   ','   '],
 '!':[ ' X ',' X ',' X ','   ',' X '],
 '.':[ '   ','   ','   ','   ',' X '],
 ',':[ '   ','   ','   ',' X ','X  '],
 ':':[ '   ',' X ','   ',' X ','   '],
 '/':[ '  X','  X',' X ','X  ','X  '],
 '?':[ 'XX ','  X',' X ','   ',' X '],
 "'":[ ' X ','X  ','   ','   ','   '],
 '+':[ '   ',' X ','XXX',' X ','   ']
};

function pxText(str,x,y,scale,col,align,alpha){
  ctx.save();
  if(alpha!==undefined) ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  const cw = 3*scale + scale;
  let sx = x;
  if(align==='center') sx = x - (str.length*cw - scale)/2;
  else if(align==='right') sx = x - (str.length*cw - scale);
  for(let i=0;i<str.length;i++){
    const g = F3[str[i]];
    if(!g) continue;
    for(let ry=0;ry<5;ry++){
      const row = g[ry];
      for(let rx=0;rx<3;rx++){
        if(row[rx]==='X') ctx.fillRect(sx + i*cw + rx*scale, y + ry*scale, scale, scale);
      }
    }
  }
  ctx.restore();
}

function pad(n, len){ return String(Math.min(999999, n)).padStart(len, '0'); }

const SND = new AudioEngine();

let mode = 'TITLE', modeT = 0;
let stageNum = 1;
let score = 0, hi = 0, lives = 3, timeLeft = 200, timeAcc = 0;
let kills = 0, blocksTotal = 0;
let grid = null, door = null, tiles = null, palette = STAGES[0];
let player = null;
let enemies = [], bombs = [], explosions = [], items = [], debris = [], popups = [];
let skullFx = null;
let noDamage = false;
let anyKeyInit = false;
let clearBonus = 0;

try { hi = parseInt(localStorage.getItem('mb_hi') || '0', 10) || 0; } catch(e){}

const held = {U:false,D:false,L:false,R:false};
let dirQueue = [];
let edgeBomb = false, edgePunch = false, edgeRemote = false, edgePause = false;
let edgeConfirm = false, edgeMusic = false, edgeCrt = false, edgeEscape = false;

const KEYMAP = { ArrowUp:'U', KeyW:'U', ArrowDown:'D', KeyS:'D', ArrowLeft:'L', KeyA:'L', ArrowRight:'R', KeyD:'R' };
const BOMB_KEYS = ['Space','KeyX','KeyZ','KeyJ'];

window.addEventListener('keydown', function(e){
  SND.init(); SND.resume();
  if(!anyKeyInit){ anyKeyInit = true; SND.startMusic(); }
  const c = e.code;
  const dir = KEYMAP[c];
  if(dir){
    e.preventDefault();
    if(!held[dir]){ held[dir] = true; dirQueue.push(dir); }
    return;
  }
  if(BOMB_KEYS.indexOf(c) >= 0){ e.preventDefault(); if(!e.repeat) edgeBomb = true; return; }
  if(c==='KeyK'||c==='ShiftLeft'||c==='ShiftRight'){ e.preventDefault(); if(!e.repeat) edgePunch = true; return; }
  if(c==='KeyL'){ e.preventDefault(); if(!e.repeat) edgeRemote = true; return; }
  if(c==='Enter'||c==='NumpadEnter'){ e.preventDefault(); if(!e.repeat) edgeConfirm = true; return; }
  if(c==='KeyP'){ if(!e.repeat) edgePause = true; return; }
  if(c==='KeyM'){ if(!e.repeat) edgeMusic = true; return; }
  if(c==='KeyC'){ if(!e.repeat) edgeCrt = true; return; }
  if(c==='Escape'){ if(!e.repeat) edgeEscape = true; return; }
});

window.addEventListener('keyup', function(e){
  const dir = KEYMAP[e.code];
  if(dir){
    held[dir] = false;
    const i = dirQueue.indexOf(dir);
    if(i >= 0) dirQueue.splice(i, 1);
  }
});

window.addEventListener('blur', function(){
  if(mode === 'PLAYING') mode = 'PAUSED';
});

function heldDirs(){
  const out = [];
  for(let i=dirQueue.length-1;i>=0;i--){
    const d = dirQueue[i];
    if(held[d]) out.push(d);
  }
  if(skullFx && skullFx.type === 'reverse'){
    for(let i=0;i<out.length;i++) out[i] = OPP[out[i]];
  }
  return out;
}

function cellFree(cx, cy, who){
  if(cx<0 || cy<0 || cx>=COLS || cy>=ROWS) return false;
  if(grid[cy][cx].type !== 'floor') return false;
  for(let i=0;i<bombs.length;i++){
    const b = bombs[i];
    if(b.cx===cx && b.cy===cy){
      if(who==='p' && b.owner===player && !b.moving && player.cx===cx && player.cy===cy) continue;
      return false;
    }
  }
  return true;
}

function bombCellFree(cx, cy){
  if(cx<0 || cy<0 || cx>=COLS || cy>=ROWS) return false;
  if(grid[cy][cx].type !== 'floor') return false;
  for(let i=0;i<bombs.length;i++){
    const b = bombs[i];
    if(b.cx===cx && b.cy===cy) return false;
  }
  for(let i=0;i<explosions.length;i++){
    const ex = explosions[i];
    if(ex.t < 0.05 || ex.t > 0.45) continue;
    for(let j=0;j<ex.cells.length;j++){
      if(ex.cells[j].x===cx && ex.cells[j].y===cy) return false;
    }
  }
  return true;
}

function buildStage(n, resetPower){
  stageNum = n;
  palette = STAGES[n-1];
  tiles = buildTiles(palette);
  grid = [];
  for(let y=0;y<ROWS;y++){
    grid[y] = [];
    for(let x=0;x<COLS;x++) grid[y][x] = {type:'floor'};
  }
  for(let x=0;x<COLS;x++){ grid[0][x] = {type:'hard'}; grid[ROWS-1][x] = {type:'hard'}; }
  for(let y=0;y<ROWS;y++){ grid[y][0] = {type:'hard'}; grid[y][COLS-1] = {type:'hard'}; }
  for(let y=1;y<ROWS-1;y++){
    for(let x=1;x<COLS-1;x++){
      if(x%2===0 && y%2===0) grid[y][x] = {type:'hard'};
    }
  }
  const cleared = {};
  cleared['1,1'] = true; cleared['2,1'] = true; cleared['1,2'] = true;
  const count = ENEMY_COUNT[n-1];
  const spawns = SPAWNS.slice(0, count);
  for(let i=0;i<spawns.length;i++){
    const sx = spawns[i][0], sy = spawns[i][1];
    cleared[sx+','+sy] = true;
    cleared[((sx<7)?sx+1:sx-1)+','+sy] = true;
    cleared[sx+','+((sy<6)?sy+1:sy-1)] = true;
  }
  for(let y=1;y<ROWS-1;y++){
    for(let x=1;x<COLS-1;x++){
      if(grid[y][x].type==='floor' && !cleared[x+','+y]) grid[y][x] = {type:'soft'};
    }
  }
  const softCells = [];
  for(let y=1;y<ROWS-1;y++){
    for(let x=1;x<COLS-1;x++){
      if(grid[y][x].type === 'soft') softCells.push([x,y]);
    }
  }
  const dc = softCells[(Math.random()*softCells.length)|0];
  door = {x:dc[0], y:dc[1], active:false, revealed:false};

  const prev = player;
  player = {
    x:1.5, y:1.5, cx:1, cy:1, dir:'D', moving:false, tx:1.5, ty:1.5, animT:0,
    fire:1, maxB:1, spd:0, hasRemote:false, hasGlove:false, alive:true, invuln:2.5
  };
  if(!resetPower && prev){
    player.fire = prev.fire; player.maxB = prev.maxB; player.spd = prev.spd;
    player.hasRemote = prev.hasRemote; player.hasGlove = prev.hasGlove;
  }

  enemies = [];
  const pool = ENEMY_POOL[n-1];
  const stageFactor = 1 + 0.05*(n-1);
  for(let i=0;i<count;i++){
    const type = pool[(Math.random()*pool.length)|0];
    const sx = spawns[i][0], sy = spawns[i][1];
    enemies.push({
      type:type, x:sx+0.5, y:sy+0.5, cx:sx, cy:sy, dir:'D', moving:false,
      tx:sx+0.5, ty:sy+0.5, animT:Math.random()*10, alive:true, dying:false, deadT:0,
      speed:ESP[type]*stageFactor
    });
  }

  bombs = []; explosions = []; items = []; debris = []; popups = [];
  timeLeft = 200; timeAcc = 0; skullFx = null;
}

function startGame(){
  score = 0; lives = 3; kills = 0; blocksTotal = 0;
  buildStage(1, true);
  setMode('INTRO');
}

function setMode(m){
  mode = m;
  modeT = 0;
  if(m === 'INTRO'){
    edgeBomb = edgePunch = edgeRemote = false;
  }
  if(m==='GAMEOVER' || m==='ALLCLEAR'){
    if(score > hi){
      hi = score;
      try { localStorage.setItem('mb_hi', String(hi)); } catch(e){}
    }
    if(m==='GAMEOVER') SND.gameover();
  }
  if(m==='INTRO'){}
}

function processEdges(){
  if(edgeEscape){
    edgeEscape = false;
    if(mode!=='TITLE'){ noDamage = false; setMode('TITLE'); initTitleWorld(); }
    return;
  }
  if(edgeMusic){
    edgeMusic = false;
    SND.toggleMusic();
    if(SND.musicOn) SND.startMusic();
  }
  if(edgeCrt){
    edgeCrt = false;
    document.body.classList.toggle('crt-on');
  }
  if(edgePause){
    edgePause = false;
    if(mode==='PLAYING') mode = 'PAUSED';
    else if(mode==='PAUSED') mode = 'PLAYING';
  }
  if(edgeConfirm){
    edgeConfirm = false;
    if(mode==='TITLE'){ noDamage = false; startGame(); }
    else if(mode==='GAMEOVER' || mode==='ALLCLEAR'){ noDamage = true; setMode('TITLE'); initTitleWorld(); }
  }
}

function tryPlaceBomb(){
  if(!player.alive) return;
  let count = 0;
  for(let i=0;i<bombs.length;i++) if(bombs[i].owner===player) count++;
  if(count >= player.maxB) { SND.denied(); return; }
  for(let i=0;i<bombs.length;i++){
    if(bombs[i].cx===player.cx && bombs[i].cy===player.cy) return;
  }
  bombs.push({
    x:player.cx+0.5, y:player.cy+0.5, cx:player.cx, cy:player.cy,
    vx:0, vy:0, timer:2.2, fire:player.fire, owner:player, moving:false,
    born:performance.now()
  });
  SND.place();
}

function tryPunch(){
  if(!player.alive || !player.hasGlove) return;
  const v = DV[player.dir];
  const tx = player.cx + v[0], ty = player.cy + v[1];
  let hit = false;
  for(let i=0;i<bombs.length;i++){
    const b = bombs[i];
    if(b.cx===tx && b.cy===ty && !b.moving){
      b.moving = true; b.vx = v[0]*7; b.vy = v[1]*7; hit = true; break;
    }
  }
  if(hit) SND.punch();
  else SND.denied();
}

function tryRemote(){
  if(!player.alive || !player.hasRemote) return;
  let oldest = null;
  for(let i=0;i<bombs.length;i++){
    const b = bombs[i];
    if(b.owner===player && (!oldest || b.born < oldest.born)) oldest = b;
  }
  if(oldest){ oldest.timer = 0.05; SND.remote(); }
  else SND.denied();
}

function playerSpeed(){
  let s = 4.4 + 0.85*player.spd;
  if(s > 8.2) s = 8.2;
  if(skullFx && skullFx.type==='slow') s *= 0.55;
  return s;
}

function updatePlayer(dt){
  const p = player;
  if(!p.alive) return;
  if(skullFx && skullFx.type==='auto'){
    skullFx.t2 -= dt;
    if(skullFx.t2 <= 0){
      tryPlaceBomb();
      skullFx.t2 = 0.95;
    }
  }
  const dirs = heldDirs();
  const sp = playerSpeed();
  if(p.moving){
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    const step = sp*dt;
    if(step >= dist){
      p.x = p.tx; p.y = p.ty;
    } else {
      p.x += dx/dist*step; p.y += dy/dist*step;
      p.cx = Math.floor(p.x); p.cy = Math.floor(p.y);
      p.animT += dt;
      return;
    }
    p.cx = Math.floor(p.x); p.cy = Math.floor(p.y);
    let next = null;
    for(let i=0;i<dirs.length;i++){
      const v = DV[dirs[i]];
      if(cellFree(p.cx+v[0], p.cy+v[1], 'p')){ next = dirs[i]; break; }
    }
    if(next){
      p.dir = next;
      const v = DV[next];
      p.tx = p.x + v[0]; p.ty = p.y + v[1];
    } else {
      p.moving = false;
    }
  } else {
    p.cx = Math.floor(p.x); p.cy = Math.floor(p.y);
    for(let i=0;i<dirs.length;i++){
      const v = DV[dirs[i]];
      if(cellFree(p.cx+v[0], p.cy+v[1], 'p')){
        p.dir = dirs[i];
        p.moving = true;
        p.tx = p.x + v[0]; p.ty = p.y + v[1];
        break;
      }
    }
  }
  p.animT += dt;
  if(p.invuln > 0) p.invuln -= dt;
}

function moveBomb(b, dt){
  const nx = b.x + b.vx*dt, ny = b.y + b.vy*dt;
  const nx2 = Math.floor(nx), ny2 = Math.floor(ny);
  const cx = Math.floor(b.x), cy = Math.floor(b.y);
  if(nx2 !== cx || ny2 !== cy){
    if(!noDamage){
      for(let i=0;i<enemies.length;i++){
        const e = enemies[i];
        if(e.alive && !e.dying && e.cx===nx2 && e.cy===ny2){ killEnemy(e); b.timer = 0; return; }
      }
      if(player.alive && player.cx===nx2 && player.cy===ny2){ killPlayer(); b.timer = 0; return; }
    }
    if(!bombCellFree(nx2, ny2)){
      b.x = cx + 0.5; b.y = cy + 0.5; b.vx = 0; b.vy = 0; b.moving = false;
      return;
    }
  }
  b.x = nx; b.y = ny;
}

function updateBombs(dt){
  for(let i=0;i<bombs.length;i++){
    const b = bombs[i];
    if(b.moving) moveBomb(b, dt);
    b.cx = Math.floor(b.x); b.cy = Math.floor(b.y);
    b.timer -= dt;
  }
  for(let i=bombs.length-1;i>=0;i--){
    if(bombs[i].timer <= 0) explodeBomb(bombs[i]);
  }
}

function destroySoft(x, y){
  grid[y][x].type = 'floor';
  if(door && door.x===x && door.y===y) door.revealed = true;
  if(noDamage) return;
  score += 10; blocksTotal++;
  popups.push({x:x+0.5, y:y+0.4, txt:'+10', c:'#ffe8a0', t:0});
  const colA = palette.soft[0], colB = palette.soft[1];
  for(let i=0;i<7;i++){
    debris.push({
      x:x+0.5, y:y+0.5,
      vx:(Math.random()-0.5)*5, vy:-2-Math.random()*4,
      life:0.8, t:0, c:(Math.random()<0.5?colA:colB)
    });
  }
  SND.block();
  if(Math.random() < 0.28){
    const r = Math.random();
    let type;
    if(r < 0.20) type = 'fire';
    else if(r < 0.40) type = 'bomb';
    else if(r < 0.58) type = 'speed';
    else if(r < 0.64) type = 'skate';
    else if(r < 0.70) type = 'heart';
    else if(r < 0.78) type = 'remote';
    else if(r < 0.86) type = 'glove';
    else type = 'skull';
    items.push({x:x+0.5, y:y+0.5, type:type, t:0});
  }
}

function explodeBomb(b){
  const idx = bombs.indexOf(b);
  if(idx >= 0) bombs.splice(idx, 1);
  const cells = [{x:b.cx, y:b.cy, kind:'c', orient:0}];
  const fire = b.fire;
  const dirs = [[0,-1,'u'],[0,1,'d'],[-1,0,'l'],[1,0,'r']];
  for(let d=0;d<4;d++){
    const dx = dirs[d][0], dy = dirs[d][1], o = dirs[d][2];
    for(let i=1;i<=fire;i++){
      const x = b.cx + dx*i, y = b.cy + dy*i;
      if(x<0 || y<0 || x>=COLS || y>=ROWS) break;
      const t = grid[y][x].type;
      if(t === 'hard') break;
      if(t === 'soft'){ cells.push({x:x, y:y, kind:'t', orient:o}); destroySoft(x, y); }
      for(let j=0;j<bombs.length;j++){
        const ob = bombs[j];
        if(ob.cx===x && ob.cy===y) ob.timer = Math.min(ob.timer, 0.12);
      }
      if(t === 'soft') break;
      cells.push({x:x, y:y, kind:(i===fire?'t':'a'), orient:o});
    }
  }
  explosions.push({cells:cells, t:0, dur:0.55});
  SND.explode();
}

function killPlayer(){
  if(!player.alive) return;
  player.alive = false;
  SND.die();
  setMode('DEAD');
}

function killEnemy(e){
  if(e.dying) return;
  e.dying = true;
  e.deadT = 0.55;
  if(noDamage) return;
  score += 200; kills++;
  popups.push({x:e.cx+0.5, y:e.cy+0.3, txt:'+200', c:'#ffd24a', t:0});
  SND.enemy();
}

function updateExplosions(dt){
  for(let i=explosions.length-1;i>=0;i--){
    explosions[i].t += dt;
    if(explosions[i].t >= explosions[i].dur) explosions.splice(i, 1);
  }
  if(noDamage) return;
  const burn = {};
  for(let i=0;i<explosions.length;i++){
    const ex = explosions[i];
    if(ex.t < 0.05 || ex.t > 0.45) continue;
    for(let j=0;j<ex.cells.length;j++){
      burn[ex.cells[j].x+','+ex.cells[j].y] = true;
    }
  }
  if(player.alive && !player.invuln && burn[player.cx+','+player.cy]) killPlayer();
  for(let i=0;i<enemies.length;i++){
    const e = enemies[i];
    if(e.alive && !e.dying && burn[e.cx+','+e.cy]) killEnemy(e);
  }
}

function pickEnemyDir(e){
  const free = [];
  for(const d in DV){
    const v = DV[d];
    if(cellFree(e.cx+v[0], e.cy+v[1], 'e')) free.push(d);
  }
  if(!free.length) return null;
  const cont = free.indexOf(e.dir) >= 0;
  const type = e.type;
  if(type === 'ballom'){
    if(cont && Math.random() < 0.55) return e.dir;
    return free[(Math.random()*free.length)|0];
  }
  if(type === 'onil'){
    if(cont && Math.random() < 0.30) return e.dir;
    return free[(Math.random()*free.length)|0];
  }
  if(type === 'pass'){
    if(cont) return e.dir;
    const perp = [];
    for(let i=0;i<free.length;i++) if(free[i]!==OPP[e.dir]) perp.push(free[i]);
    if(perp.length && Math.random() < 0.75) return perp[(Math.random()*perp.length)|0];
    return free[(Math.random()*free.length)|0];
  }
  if(type === 'dahl'){
    const px = player.cx, py = player.cy;
    if(e.cy===py && e.cx!==px){
      const dir = px > e.cx ? 'R' : 'L';
      let clear = true;
      for(let x=Math.min(px,e.cx)+1;x<Math.max(px,e.cx);x++){
        if(grid[py][x].type !== 'floor' && !(door && door.x===x && door.y===py)) clear = false;
      }
      if(clear && free.indexOf(dir) >= 0) return dir;
    } else if(e.cx===px && e.cy!==py){
      const dir = py > e.cy ? 'D' : 'U';
      let clear = true;
      for(let y=Math.min(py,e.cy)+1;y<Math.max(py,e.cy);y++){
        if(grid[y][px].type !== 'floor' && !(door && door.x===px && door.y===y)) clear = false;
      }
      if(clear && free.indexOf(dir) >= 0) return dir;
    }
    if(cont && Math.random() < 0.5) return e.dir;
    return free[(Math.random()*free.length)|0];
  }
  return free[(Math.random()*free.length)|0];
}

function moveEnemy(e, dt){
  if(e.moving){
    const dx = e.tx - e.x, dy = e.ty - e.y;
    const dist = Math.hypot(dx, dy);
    const step = e.speed*dt;
    if(step >= dist){
      e.x = e.tx; e.y = e.ty;
    } else {
      e.x += dx/dist*step; e.y += dy/dist*step;
      e.cx = Math.floor(e.x); e.cy = Math.floor(e.y);
      return;
    }
  }
  e.cx = Math.floor(e.x); e.cy = Math.floor(e.y);
  e.moving = false;
  const d = pickEnemyDir(e);
  if(d){
    const v = DV[d];
    e.dir = d;
    e.moving = true;
    e.tx = e.x + v[0]; e.ty = e.y + v[1];
  }
}

function updateEnemies(dt){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.dying){
      e.deadT -= dt;
      if(e.deadT <= 0) enemies.splice(i, 1);
      continue;
    }
    e.animT += dt;
    moveEnemy(e, dt);
  }
  if(noDamage) return;
  if(player.alive && !player.invuln){
    for(let i=0;i<enemies.length;i++){
      const e = enemies[i];
      if(e.alive && !e.dying && e.cx===player.cx && e.cy===player.cy){ killPlayer(); break; }
    }
  }
}

function updateItems(dt){
  for(let i=0;i<items.length;i++) items[i].t += dt;
  if(player.alive){
    for(let i=items.length-1;i>=0;i--){
      const it = items[i];
      if(Math.abs(player.x - it.x) < 0.3 && Math.abs(player.y - it.y) < 0.3){
        items.splice(i, 1);
        pickItem(it);
        break;
      }
    }
  }
}

function pickItem(it){
  switch(it.type){
    case 'fire': player.fire = Math.min(8, player.fire+1); break;
    case 'bomb': player.maxB = Math.min(8, player.maxB+1); break;
    case 'speed': player.spd = Math.min(6, player.spd+1); break;
    case 'skate': player.spd = 6; break;
    case 'heart': lives = Math.min(9, lives+1); break;
    case 'remote': player.hasRemote = true; break;
    case 'glove': player.hasGlove = true; break;
    case 'skull': startSkull(); break;
  }
  score += 20;
  popups.push({x:player.cx+0.5, y:player.cy+0.2, txt:'+20', c:'#c8a8ff', t:0});
  SND.item();
}

function startSkull(){
  skullFx = {t:8, type:['reverse','auto','slow'][(Math.random()*3)|0], t2:0.4};
  SND.skull();
}

function updateFx(dt){
  for(let i=debris.length-1;i>=0;i--){
    const d = debris[i];
    d.t += dt;
    d.x += d.vx*dt;
    d.y += d.vy*dt;
    d.vy += 14*dt;
    if(d.t >= d.life) debris.splice(i, 1);
  }
  for(let i=popups.length-1;i>=0;i--){
    popups[i].t += dt;
    if(popups[i].t >= 1) popups.splice(i, 1);
  }
  if(skullFx){
    skullFx.t -= dt;
    if(skullFx.t <= 0) skullFx = null;
  }
}

function update(dt){
  if(mode === 'TITLE'){
    updateTitle(dt);
    return;
  }
  if(mode === 'INTRO'){
    modeT += dt;
    if(modeT >= 2.0) setMode('PLAYING');
    updateFx(dt);
    return;
  }
  if(mode === 'PAUSED') return;
  if(mode === 'PLAYING'){
    if(edgeBomb){ edgeBomb = false; tryPlaceBomb(); }
    if(edgePunch){ edgePunch = false; tryPunch(); }
    if(edgeRemote){ edgeRemote = false; tryRemote(); }
    updatePlayer(dt);
    updateBombs(dt);
    updateExplosions(dt);
    updateEnemies(dt);
    updateItems(dt);
    updateFx(dt);
    timeAcc += dt;
    while(timeAcc >= 1){
      timeAcc -= 1;
      if(timeLeft > 0){
        timeLeft--;
        if(timeLeft <= 30 && timeLeft > 0) SND.tick();
        if(timeLeft === 0 && player.alive) killPlayer();
      }
    }
    let anyAlive = false;
    for(let i=0;i<enemies.length;i++){
      if(enemies[i].alive && !enemies[i].dying){ anyAlive = true; break; }
    }
    if(!anyAlive) door.active = true;
    if(door.active && player.alive && player.cx===door.x && player.cy===door.y){
      clearBonus = timeLeft*10;
      setMode('CLEAR');
      SND.clear();
    }
    return;
  }
  if(mode === 'DEAD'){
    modeT += dt;
    updateBombs(dt);
    updateExplosions(dt);
    updateEnemies(dt);
    updateFx(dt);
    if(modeT >= 1.9){
      lives--;
      if(lives > 0){
        buildStage(stageNum, true);
        setMode('INTRO');
      } else {
        setMode('GAMEOVER');
      }
    }
    return;
  }
  if(mode === 'CLEAR'){
    modeT += dt;
    updateFx(dt);
    if(modeT >= 1.3 && timeLeft > 0){
      score += clearBonus;
      timeLeft = 0;
    }
    if(modeT >= 3.4){
      if(stageNum >= 6) setMode('ALLCLEAR');
      else { buildStage(stageNum+1, false); setMode('INTRO'); }
    }
    return;
  }
  if(mode === 'GAMEOVER' || mode === 'ALLCLEAR'){
    modeT += dt;
    updateFx(dt);
  }
}

let titleWorld = null;
let titleBombT = 0;

function initTitleWorld(){
  noDamage = true;
  buildStage(1, true);
  door = null;
  enemies = [];
  enemies.push(makeTitleEnemy(13, 1, 'ballom'));
  enemies.push(makeTitleEnemy(1, 11, 'onil'));
  enemies.push(makeTitleEnemy(13, 11, 'pass'));
  titleBombT = 0;
}

function makeTitleEnemy(sx, sy, type){
  return {
    type:type, x:sx+0.5, y:sy+0.5, cx:sx, cy:sy, dir:'D', moving:false,
    tx:sx+0.5, ty:sy+0.5, animT:Math.random()*10, alive:true, dying:false, deadT:0,
    speed:ESP[type]
  };
}

function updateTitle(dt){
  modeT += dt;
  updateBombs(dt);
  updateExplosions(dt);
  updateEnemies(dt);
  updateItems(dt);
  updateFx(dt);
  titleBombT -= dt;
  if(titleBombT <= 0){
    titleBombT = 1.4;
    let tries = 0;
    while(tries < 40){
      tries++;
      const x = 1 + ((Math.random()*(COLS-2))|0);
      const y = 1 + ((Math.random()*(ROWS-2))|0);
      if(grid[y][x].type !== 'floor') continue;
      let ok = true;
      for(let i=0;i<bombs.length;i++){
        if(bombs[i].cx===x && bombs[i].cy===y){ ok = false; break; }
      }
      if(ok){
        bombs.push({x:x+0.5, y:y+0.5, cx:x, cy:y, vx:0, vy:0, timer:1.1+Math.random(), fire:2, owner:null, moving:false, born:performance.now()});
        break;
      }
    }
  }
}

function drawS(spr, cx, cy, scale){
  const w = spr.width*scale, h = spr.height*scale;
  ctx.drawImage(spr, cx*TILE - w/2, HUD + cy*TILE - h/2, w, h);
}

function expSprite(c, ex){
  const flip = ((ex.t*16)|0)%2 === 0;
  if(c.kind === 'c') return flip ? SPR.exp.cA : SPR.exp.cB;
  if(c.kind === 'a'){
    if(c.orient==='u' || c.orient==='d') return flip ? SPR.exp.va : SPR.exp.vb;
    return flip ? SPR.exp.ha : SPR.exp.hb;
  }
  if(c.orient === 'u') return flip ? SPR.exp.tuA : SPR.exp.tuB;
  if(c.orient === 'd') return flip ? SPR.exp.tdA : SPR.exp.tdB;
  if(c.orient === 'l') return flip ? SPR.exp.tlA : SPR.exp.tlB;
  return flip ? SPR.exp.trA : SPR.exp.trB;
}

function expScale(ex){
  const t = ex.t;
  if(t < 0.08) return 0.4 + 0.6*(t/0.08);
  if(t < 0.4) return 1;
  return Math.max(0.05, 1 - (t-0.4)/0.15);
}

function renderField(skipPlayer){
  for(let y=0;y<ROWS;y++){
    for(let x=0;x<COLS;x++){
      const c = grid[y][x];
      if(c.type === 'hard'){
        ctx.drawImage(tiles.hard, x*TILE, HUD + y*TILE, TILE, TILE);
      } else {
        ctx.drawImage(tiles.floor, x*TILE, HUD + y*TILE, TILE, TILE);
        if(c.type === 'soft') ctx.drawImage(tiles.soft, x*TILE, HUD + y*TILE, TILE, TILE);
      }
    }
  }
  if(door){
    if(door.active || door.revealed){
      const alpha = door.active ? 1 : 0.55;
      ctx.globalAlpha = alpha;
      drawS(SPR.door, door.x+0.5, door.y+0.5, 2);
      ctx.globalAlpha = 1;
    }
    if(door.active){
      const t = performance.now()*0.005;
      const bx = door.x*TILE + 16, by = HUD + door.y*TILE - 6 + Math.sin(t)*3;
      ctx.fillStyle = '#ffd24a';
      ctx.strokeStyle = '#101024';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx-7, by); ctx.lineTo(bx+7, by); ctx.lineTo(bx, by+9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1;
    }
  }
  for(let i=0;i<items.length;i++){
    const it = items[i];
    const k = Math.min(1, it.t/0.22);
    const spr = SPR.item[it.type];
    const w = spr.width*2*k, h = spr.height*2*k;
    ctx.drawImage(spr, it.x*TILE - w/2, HUD + it.y*TILE - h/2, w, h);
  }
  for(let i=0;i<bombs.length;i++){
    const b = bombs[i];
    const fi = ((performance.now()*0.012)|0)%2;
    drawS(SPR.bomb[fi], b.x, b.y, 2);
  }
  for(let i=0;i<explosions.length;i++){
    const ex = explosions[i];
    const k = expScale(ex);
    const alpha = ex.t < 0.4 ? 1 : Math.max(0, 1-(ex.t-0.4)/0.15);
    ctx.globalAlpha = alpha;
    for(let j=0;j<ex.cells.length;j++){
      const c = ex.cells[j];
      const spr = expSprite(c, ex);
      const s = TILE*k;
      ctx.drawImage(spr, c.x*TILE + 16 - s/2, HUD + c.y*TILE + 16 - s/2, s, s);
    }
    ctx.globalAlpha = 1;
  }
  for(let i=0;i<enemies.length;i++){
    const e = enemies[i];
    if(e.dying){
      ctx.globalAlpha = Math.max(0, e.deadT/0.55);
      drawS(SPR.dead[e.type], e.x, e.y, 2);
      ctx.globalAlpha = 1;
      continue;
    }
    const frame = ((e.animT*6)|0)%2;
    drawS(SPR.enemy[e.type][frame], e.x, e.y, 2);
  }
  if(!skipPlayer) drawPlayer();
  for(let i=0;i<debris.length;i++){
    const d = debris[i];
    ctx.globalAlpha = Math.max(0, 1 - d.t/d.life);
    ctx.fillStyle = d.c;
    ctx.fillRect(d.x*TILE - 3, HUD + d.y*TILE - 3, 6, 6);
    ctx.globalAlpha = 1;
  }
  for(let i=0;i<popups.length;i++){
    const p = popups[i];
    pxText(p.txt, p.x*TILE, HUD + p.y*TILE - p.t*26, 1, p.c, 'center', Math.max(0, 1-p.t));
  }
}

function drawPlayer(){
  const p = player;
  if(!p.alive){
    const k = modeT;
    ctx.globalAlpha = Math.max(0, 1 - k/1.4);
    drawS(SPR.player.ghost, p.x, p.y - k*1.1, 2);
    ctx.globalAlpha = 1;
    return;
  }
  if(p.invuln > 0 && ((performance.now()*0.008)|0)%2 === 0) return;
  if(skullFx){
    ctx.globalAlpha = 0.22 + 0.16*Math.sin(performance.now()*0.02);
    ctx.fillStyle = '#b060ff';
    ctx.beginPath();
    ctx.arc(p.x*TILE, HUD + p.y*TILE - 8, 19, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  let spr;
  if(mode === 'CLEAR' || mode === 'ALLCLEAR') spr = SPR.player.win;
  else {
    const frame = ((p.animT*7)|0)%2;
    if(p.dir==='U') spr = SPR.player.u[frame];
    else if(p.dir==='D') spr = SPR.player.d[frame];
    else if(p.dir==='L') spr = SPR.player.l[frame];
    else spr = SPR.player.r[frame];
  }
  drawS(spr, p.x, p.y, 2);
}

function drawHUD(){
  ctx.fillStyle = '#0e0e20';
  ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = '#232348';
  ctx.fillRect(0, HUD-2, W, 2);
  ctx.fillStyle = '#2e2e5c';
  ctx.fillRect(0, 0, W, 1);
  ctx.fillStyle = '#1a1a34';
  ctx.fillRect(0, 29, W, 1);
  ctx.fillStyle = '#34345e';
  ctx.fillRect(0, 30, W, 1);
  pxText('SCORE', 10, 6, 1, '#8a94b8');
  pxText(pad(score,6), 10, 15, 2, '#ffffff');
  pxText('HI', 108, 6, 1, '#8a94b8');
  pxText(pad(hi,6), 108, 15, 2, '#ffd24a');
  pxText('TIME', 240, 6, 1, '#8a94b8', 'center');
  const urgent = timeLeft <= 30;
  const tc = (urgent && ((performance.now()*0.006)|0)%2 === 0) ? '#ff5040' : '#ffffff';
  pxText(pad(timeLeft,3), 240, 15, 2, tc, 'center');
  for(let i=0;i<lives;i++){
    ctx.drawImage(SPR.item.heart, 352 + i*14, 8, 8, 8);
  }
  ctx.drawImage(SPR.item.bomb, 12, 36, 12, 12);
  pxText('X'+player.maxB, 28, 39, 1, '#e8e8f8');
  ctx.drawImage(SPR.item.fire, 84, 36, 12, 12);
  pxText('X'+player.fire, 100, 39, 1, '#e8e8f8');
  ctx.drawImage(SPR.item.speed, 156, 36, 12, 12);
  pxText('X'+player.spd, 172, 39, 1, '#e8e8f8');
  ctx.globalAlpha = player.hasGlove ? 1 : 0.25;
  ctx.drawImage(SPR.item.glove, 228, 36, 12, 12);
  ctx.globalAlpha = player.hasRemote ? 1 : 0.25;
  ctx.drawImage(SPR.item.remote, 262, 36, 12, 12);
  ctx.globalAlpha = 1;
  if(skullFx && ((performance.now()*0.008)|0)%2 === 0){
    ctx.drawImage(SPR.item.skull, 296, 36, 12, 12);
  }
  pxText('STAGE '+stageNum+' '+palette.name, 472, 39, 1, '#ffd24a', 'right');
}

function drawLogo(){
  const t = performance.now()*0.001;
  const bounce = Math.sin(t*2.4)*3;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.font = 'bold 30px "Arial Black","Arial",sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#101024';
  ctx.strokeText('MEGA', 240, 86 + bounce*0.6);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c82858';
  ctx.strokeText('MEGA', 240, 86 + bounce*0.6);
  const g1 = ctx.createLinearGradient(0, 60, 0, 104);
  g1.addColorStop(0, '#fff8d8');
  g1.addColorStop(0.5, '#ffd24a');
  g1.addColorStop(1, '#ff7a20');
  ctx.fillStyle = g1;
  ctx.fillText('MEGA', 240, 86 + bounce*0.6);
  ctx.font = 'bold 40px "Arial Black","Arial",sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#101024';
  ctx.strokeText('BOMBERMAN', 240, 140 + bounce);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#c82858';
  ctx.strokeText('BOMBERMAN', 240, 140 + bounce);
  const g2 = ctx.createLinearGradient(0, 104, 0, 168);
  g2.addColorStop(0, '#ffffff');
  g2.addColorStop(0.55, '#ffffff');
  g2.addColorStop(0.62, '#ffd24a');
  g2.addColorStop(1, '#ff7a20');
  ctx.fillStyle = g2;
  ctx.fillText('BOMBERMAN', 240, 140 + bounce);
  ctx.restore();
  const pj = Math.abs(Math.sin(t*3))*16;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(96, 292, 30, 7, 0, 0, 7);
  ctx.fill();
  drawS(SPR.player.d[0], 3, 8.9 - pj*0.02, 4);
  drawS(SPR.bomb[((t*6)|0)%2], 12, 8.9, 4);
  const icons = ['fire','bomb','speed','skate','heart','glove','remote'];
  for(let i=0;i<icons.length;i++){
    const sx = 4.6 + i*0.9;
    drawS(SPR.item[icons[i]], sx, 10.3 + Math.sin(t*3+i)*0.06, 2);
  }
  if(((t*2)|0)%2 === 0) pxText('PRESSIONE ENTER', 240, 392, 2, '#ffffff', 'center');
  if(hi > 0) pxText('HI-SCORE '+pad(hi,6), 240, 366, 1, '#ffd24a', 'center');
  pxText('CLONE HTML5 100% CANVAS - SEM ASSETS', 240, 420, 1, '#7a84a8', 'center');
  pxText('SETAS MOVEM - ESPACO BOMBA - SHIFT SOCO', 240, 442, 1, '#5c6488', 'center');
  pxText('L DETONADOR - 6 FASES - DERROTE TODOS!', 240, 456, 1, '#5c6488', 'center');
}

function drawIntro(){
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, HUD, W, H-HUD);
  pxText('STAGE '+stageNum, 240, 196, 3, '#ffd24a', 'center');
  pxText(palette.name, 240, 228, 2, '#ffffff', 'center');
  if(modeT < 1.2){
    if(((modeT*6)|0)%2 === 0) pxText('READY?', 240, 292, 2, '#ffffff', 'center');
  } else {
    pxText('GO!', 240, 290, 4, '#ffffff', 'center');
  }
}

function drawClear(){
  const t = performance.now()*0.001;
  const pj = Math.abs(Math.sin(t*6))*14;
  player.x = door.x + 0.5; player.y = door.y + 0.5 - pj*0.03;
  if(modeT < 1.3){
    pxText('STAGE CLEAR!', 240, 190, 3, '#ffd24a', 'center');
  } else {
    pxText('TIME BONUS +'+clearBonus, 240, 190, 2, '#ffffff', 'center');
  }
}

function drawDark(overlay){
  ctx.fillStyle = overlay || 'rgba(0,0,0,0.85)';
  ctx.fillRect(0, 0, W, H);
}

function render(){
  if(mode === 'TITLE'){
    renderField(true);
    drawLogo();
    return;
  }
  renderField(false);
  if(mode !== 'INTRO') drawHUD();
  if(mode === 'INTRO') drawIntro();
  else if(mode === 'PAUSED'){
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, HUD, W, H-HUD);
    pxText('PAUSA', 240, 224, 4, '#ffffff', 'center');
    pxText('P PARA VOLTAR', 240, 268, 2, '#8a94b8', 'center');
  }
  else if(mode === 'CLEAR') drawClear();
  else if(mode === 'DEAD'){
    if(modeT > 0.4){
      ctx.fillStyle = 'rgba(255,40,40,'+(0.25*Math.min(1,(modeT-0.4)/0.5))+')';
      ctx.fillRect(0, HUD, W, H-HUD);
    }
  }
  else if(mode === 'GAMEOVER'){
    drawDark();
    pxText('GAME OVER', 240, 170, 4, '#ff5040', 'center');
    pxText('SCORE '+pad(score,6), 240, 232, 2, '#ffffff', 'center');
    pxText('HI-SCORE '+pad(hi,6), 240, 256, 2, '#ffd24a', 'center');
    if(((modeT*2)|0)%2 === 0) pxText('PRESSIONE ENTER', 240, 310, 2, '#ffffff', 'center');
  }
  else if(mode === 'ALLCLEAR'){
    drawDark();
    pxText('CONGRATULATIONS!', 240, 150, 3, '#ffd24a', 'center');
    pxText('VOCE VENCEU TODAS AS FASES!', 240, 188, 1, '#ffffff', 'center');
    pxText('SCORE '+pad(score,6), 240, 224, 2, '#ffffff', 'center');
    pxText('HI-SCORE '+pad(hi,6), 240, 248, 2, '#ffd24a', 'center');
    pxText('INIMIGOS '+kills+'  BLOCOS '+blocksTotal, 240, 280, 1, '#8a94b8', 'center');
    if(((modeT*2)|0)%2 === 0) pxText('PRESSIONE ENTER', 240, 330, 2, '#ffffff', 'center');
  }
}

let last = performance.now();
function frame(now){
  const dt = Math.min(0.05, (now - last)/1000);
  last = now;
  processEdges();
  update(dt);
  render();
  requestAnimationFrame(frame);
}

initTitleWorld();
requestAnimationFrame(frame);

})();
