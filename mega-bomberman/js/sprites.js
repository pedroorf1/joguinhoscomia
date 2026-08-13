"use strict";
(function(){

const COL = {
  K:'#101024', W:'#ffffff', w:'#d8d8e8',
  P:'#ff8fb5', p:'#ff5f8f', D:'#c43868', R:'#f03048',
  B:'#4888f8', b:'#2050c8',
  Y:'#ffe848', O:'#ff9830', o:'#ff8030', F:'#ffb030', f:'#ff7820', r:'#e04818', C:'#fff8b0',
  G:'#d0d8e8', g:'#98a4c0', g2:'#5c6884',
  S:'#f0c878', s:'#b88848',
  T:'#40c8b0', t:'#208c78',
  V:'#c088ff', v:'#8848c8',
  E:'#f87828', e:'#d05818',
  H:'#60d060', h:'#389038',
  I:'#e8f4ff', i:'#b0d0f0',
  M:'#26263a', m:'#3c3c58', M2:'#e858c8', M3:'#b03098', B2:'#4870e8', B3:'#2c48b0'
};

function makeSprite(rows, pal){
  const h = rows.length, w = rows[0].length;
  for(let y=0;y<h;y++){
    if(rows[y].length!==w) console.warn('sprite row mismatch at '+y+': '+rows[y].length+' != '+w);
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const ch = rows[y][x];
      if(ch==='.') continue;
      const col = pal[ch];
      if(!col) continue;
      c.fillStyle = col;
      c.fillRect(x,y,1,1);
    }
  }
  return cv;
}

function flipX(spr){
  const f = document.createElement('canvas');
  f.width = spr.width; f.height = spr.height;
  const c = f.getContext('2d');
  c.translate(spr.width,0); c.scale(-1,1);
  c.drawImage(spr,0,0);
  return f;
}

function flipY(spr){
  const f = document.createElement('canvas');
  f.width = spr.width; f.height = spr.height;
  const c = f.getContext('2d');
  c.translate(0,spr.height); c.scale(1,-1);
  c.drawImage(spr,0,0);
  return f;
}

const SPR = {};

// ============ PLAYER (16x24) ============
const PPLAY = {p:'#ff5f8f', P:'#ff8fb5', K:'#101024', W:'#ffffff', D:'#c43868', B:'#4888f8', b:'#2050c8'};

const FRONT1 = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPWWWWPPWWWWPK..",
"KPWWWWPPWWWWPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KDDDDDDDDK....",
"..KWWWWWWWWK....",
".KWWWWWWWWWWK...",
".KWWWWWWWWWWK...",
".KBBKWWWWKBBK...",
".KBBKWWWWKBBK...",
".KBBKKBBKKBBK...",
"................",
"................"
];

const FRONT2 = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPWWWWPPWWWWPK..",
"KPWWWWPPWWWWPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KDDDDDDDDK....",
"..KWWWWWWWWK....",
".KWWWWWWWWWWK...",
".KWWWWWWWWWWK...",
"..KBBBBBBBBK....",
"..KBBBBBBBBK....",
"..KBBKKBBKKBBK..",
"................",
"................"
];

const BACK1 = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPPDDDDDDDDPPK..",
"KPPDDDDDDDDPPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KDDDDDDDDK....",
"..KWWWWWWWWK....",
".KWWWWWWWWWWK...",
".KWWWWWWWWWWK...",
".KBBKWWWWKBBK...",
".KBBKWWWWKBBK...",
".KBBKKBBKKBBK...",
"................",
"................"
];

const BACK2 = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPPDDDDDDDDPPK..",
"KPPDDDDDDDDPPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KDDDDDDDDK....",
"..KWWWWWWWWK....",
".KWWWWWWWWWWK...",
".KWWWWWWWWWWK...",
"..KBBBBBBBBK....",
"..KBBBBBBBBK....",
"..KBBKKBBKKBBK..",
"................",
"................"
];

const SIDE1 = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPPPPWWWWWWPPK..",
"KPPPPWWWWWWPPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
".KWWWWWWWWWWKBB.",
".KWWWWWWWWWWKBB.",
".KBBBBBBBBBBK...",
".KBBKBBBBKBBK...",
".KBBKKBBKKBBK...",
"................",
"................"
];

const SIDE2 = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPPPPWWWWWWPPK..",
"KPPPPWWWWWWPPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
".KWWWWWWWWWWKBB.",
".KWWWWWWWWWWKBB.",
".KBBKBBBBBBBBK..",
".KBBKBBBBKBBBK..",
".KBBKKBBKKBBBK..",
"................",
"................"
];

const WIN = [
"......pp........",
"......PP........",
"......WW........",
".....KWWK.......",
".....KWWK.......",
"....KWWWWK......",
"...KWWWWWWK.....",
"..KWWWWWWWWK....",
"..KWWWWWWWWK....",
"KPPPPPPPPPPPPK..",
"KPWWWWPPWWWWPK..",
"KPWWWWPPWWWWPK..",
"KPPPPPPPPPPPPK..",
"KPPPPPPPPPPPPK..",
"..KDDDDDDDDK....",
"..KDDDDDDDDK....",
".KBWWWWWWWWWWBK.",
".KBWWWWWWWWWWBK.",
".KBWWWWWWWWWWBK.",
"..KBBBBBBBBK....",
"..KBBBBBBBBK....",
"..KBBKKBBKKBBK..",
"................",
"................"
];

const GHOST = [
"..KKKKKKKKKK....",
".KWWWWWWWWWWK...",
"KWWWWWWWWWWWWK..",
"KWWKKWWWWKKWWK..",
"KWWKKWWWWKKWWK..",
"KWWWWWWWWWWWWK..",
"KWWWWWWWWWWWWK..",
"KWWWWWWWWWWWWK..",
"KWWWWWWWWWWWWK..",
".KWWWWWWWWWWK...",
"..KWWKWWKWWK....",
"...KK.KK.KK....."
];

SPR.player = {
  d:[makeSprite(FRONT1,PPLAY), makeSprite(FRONT2,PPLAY)],
  u:[makeSprite(BACK1,PPLAY), makeSprite(BACK2,PPLAY)],
  r:[makeSprite(SIDE1,PPLAY), makeSprite(SIDE2,PPLAY)],
  l:[flipX(makeSprite(SIDE1,PPLAY)), flipX(makeSprite(SIDE2,PPLAY))],
  win:makeSprite(WIN,PPLAY),
  ghost:makeSprite(GHOST,{K:'#101024',W:'#ffffff'})
};

// ============ BOMB (16x16) ============
const PBOMB = {K:'#101024', W:'#ffffff', M:'#26263a', Y:'#ffe848', O:'#ff9830'};

const BOMB1 = [
"......YY........",
".....KYYK.......",
".....KWWK.......",
".....KWWK.......",
".....KWWK.......",
"....KMMMMK......",
"...KMMMMMMK.....",
"..KMWMMMMMMK....",
"..KMMMMMMMK.....",
"..KMMMMMMMK.....",
"...KMMMMMMK.....",
"....KMMMMK......",
".....KMMK.......",
"......KK........",
"................",
"................"
];

const BOMB2 = [
"....YYYYYY......",
"....KYYYYK......",
".....KWWK.......",
".....KWWK.......",
".....KWWK.......",
"....KMMMMK......",
"...KMMMMMMK.....",
"..KMWMMMMMMK....",
"..KMMMMMMMK.....",
"..KMMMMMMMK.....",
"...KMMMMMMK.....",
"....KMMMMK......",
".....KMMK.......",
"......KK........",
"................",
"................"
];

const BOMB3 = [
"......OO........",
".....KYYK.......",
".....KWWK.......",
".....KWWK.......",
".....KWWK.......",
"....KMMMMK......",
"...KMMMMMMK.....",
"..KMWMMMMMMK....",
"..KMMMMMMMK.....",
"..KMMMMMMMK.....",
"...KMMMMMMK.....",
"....KMMMMK......",
".....KMMK.......",
"......KK........",
"................",
"................"
];

SPR.bomb = [makeSprite(BOMB1,PBOMB), makeSprite(BOMB2,PBOMB), makeSprite(BOMB3,PBOMB)];

// ============ EXPLOSIONS (16x16) ============
const PEXPA = {K:'#101024', o:'#ff8030', Y:'#ffe048', W:'#ffffff'};
const PEXPB = {K:'#101024', o:'#e04020', Y:'#ffa030', W:'#fff8d0'};

const EXP_C = [
"................",
"................",
"...KKKKKKKKK....",
"..KoooooooooK...",
".KooYYYYYYYooK..",
".KoYYWWWWWYYoK..",
"KoYYWWWWWWWYYoK.",
"KoYYWWWWWWWYYoK.",
"KoYYWWWWWWWYYoK.",
".KoYYWWWWWYYoK..",
".KooYYYYYYYooK..",
"..KoooooooooK...",
"...KKKKKKKKK....",
"................",
"................",
"................"
];

const EXP_V = [
"KKKKKKKKKKKKKKKK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KKKKKKKKKKKKKKKK"
];

const EXP_H = [
"................",
"................",
"................",
"................",
"KKKKKKKKKKKKKKKK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KooYYYYYYYYYYooK",
"KKKKKKKKKKKKKKKK",
"................",
"................",
"................",
"................"
];

const EXP_TU = [
"........KKKK....",
"......KKKoooK...",
"....KKKoooooK...",
"..KKKooYYYYYoK..",
".KKooYYYYYYYooK.",
".KooYYYYYYYYYoK.",
".KooYYYYYYYYYoK.",
".KooYYYYYYYYYoK.",
".KooYYYYYYYYYoK.",
".KooYYYYYYYYYoK.",
".KooYYYYYYYYYoK.",
".KooYYYYYYYYYoK.",
"KKooYYYYYYYYYoKK",
"KoooooYYYYYoooK.",
"..KKKKKKKKKKKK..",
"................"
];

const EXP_TR = [
"................",
"................",
"................",
"KKKKKKKKKKKKKKK.",
"KooYYYYYYYYYoKK.",
"KooYYYYYYYYYooK.",
"KooYYYYYYYYYooK.",
"KooYYYYYYYYYooK.",
"KooYYYYYYYYYooK.",
"KooYYYYYYYYYooK.",
"KooYYYYYYYYYooK.",
"KooYYYYYYYYYooK.",
"KKKoooooooooooK.",
"..KKKKKKKKKKKK..",
"................",
"................"
];

SPR.exp = {
  cA:makeSprite(EXP_C,PEXPA), cB:makeSprite(EXP_C,PEXPB),
  va:makeSprite(EXP_V,PEXPA), vb:makeSprite(EXP_V,PEXPB),
  ha:makeSprite(EXP_H,PEXPA), hb:makeSprite(EXP_H,PEXPB),
  tuA:makeSprite(EXP_TU,PEXPA), tuB:makeSprite(EXP_TU,PEXPB),
  tdA:flipY(makeSprite(EXP_TU,PEXPA)), tdB:flipY(makeSprite(EXP_TU,PEXPB)),
  trA:makeSprite(EXP_TR,PEXPA), trB:makeSprite(EXP_TR,PEXPB),
  tlA:flipX(makeSprite(EXP_TR,PEXPA)), tlB:flipX(makeSprite(EXP_TR,PEXPB))
};

// ============ ITEMS (16x16) ============
const PITEM = {K:'#101024', W:'#ffffff', O:'#ff9830', o:'#ff8030', Y:'#ffe848', M:'#26263a',
  B:'#4888f8', b:'#2050c8', R:'#f03048', G:'#d0d8e0', g:'#98a0b0', V:'#c088ff', v:'#8848c8', F:'#ffb030'};

const ITEM_FIRE = [
".....KKKK.......",
"....KOOOOOK.....",
"...KOOYYYYOK....",
"...KOYYYYYYOK...",
"..KOOYYYYYYYOK..",
"..KOYYYYYYYYYOK.",
"..KOYYYWYYYYOK..",
"..KOYYYWYYYYOK..",
"..KOOYYYYYYYOK..",
"...KOOYYYYYOK...",
"....KOYYYYYOK...",
".....KOYYYOK....",
"......KOOYK.....",
".......KOK......",
"........K.......",
"................"
];

const ITEM_BOMB = [
"................",
"......YY........",
".....KYYK.......",
".....KWWK.......",
"....KMMMMK......",
"...KMMMMMMK.....",
"..KMWMMMMMMK....",
"..KMMMMMMMK.....",
"..KMMMMMMMK.....",
"...KMMMMMMK.....",
"....KMMMMK......",
".....KMMK.......",
"......KK........",
"................",
"................",
"................"
];

const ITEM_SPEED = [
"................",
"..KKKKKKKKK.....",
".KBBBBBBBBBK....",
".KBBBBBBBBBK....",
"KBBBBBBBBBBBK...",
"KBBBBBBBBBBBK...",
"KBBBBBBBBBBBK...",
"KKKKKKKKKKKKK...",
".KYY......YYK...",
"................",
"................",
"................",
"................",
"................",
"................",
"................"
];

const ITEM_SKATE = [
"................",
"..KKKKKKKKK.....",
".KVVVVVVVVVK....",
".KVVWVVVVVVK....",
"KVVVVVVVVVVVK...",
"KVVVVVVVVVVVK...",
"KVVVVVVVVVVVK...",
"KKKKKKKKKKKKK...",
".KYY......YYK...",
"................",
"................",
"................",
"................",
"................",
"................",
"................"
];

const ITEM_HEART = [
"..KK....KK......",
".KRRK..KRRK.....",
"KRRRRKKRRRRK....",
"KRRRRRRRRRRK....",
"KRRRRRRRRRRK....",
".KRRRRRRRRK.....",
"..KRRRRRRK......",
"...KRRRRK.......",
"....KRRK........",
".....KK.........",
"................",
"................",
"................",
"................",
"................",
"................"
];

const ITEM_REMOTE = [
"......KK........",
"......WW........",
"......KK........",
"..KKKKKKKKKKK...",
".KGGGGGGGGGGGK..",
".KGGGGGGGGGGGK..",
".KGKKGGGGGGGGK..",
".KGKRRGGGGGGGK..",
".KGKRRGGGGGGGK..",
".KGKKGGGGGGGGK..",
".KGGGGGGGGGGGK..",
"..KKKKKKKKKKK...",
"................",
"................",
"................",
"................"
];

const ITEM_GLOVE = [
"........KKKK....",
".......KRRRRK...",
"......KRRRRRK...",
".....KRRRRRRK...",
"....KRRRRRRRK...",
"...KRRRRRRRRK...",
"...KBBBBBBBBK...",
"...KBBKBBKBBK...",
"...KBBKBBKBBK...",
"....KKKBBKKK....",
"................",
"................",
"................",
"................",
"................",
"................"
];

const ITEM_SKULL = [
"................",
"..KKKKKKKKKKK...",
".KWWWWWWWWWWWK..",
"KWWKKWWWWKKWWWK.",
"KWWKKWWWWKKWWWK.",
"KWWWWWWWWWWWWWK.",
"KWWWWWWWWWWWWWK.",
".KWWWWWWWWWWWK..",
".KWWKWWWWKWWK...",
".KWWKWWWWKWWK...",
".KWWWWWWWWWWK...",
"..KKKKKKKKKK....",
"................",
"................",
"................",
"................"
];

SPR.item = {
  fire:makeSprite(ITEM_FIRE,PITEM),
  bomb:makeSprite(ITEM_BOMB,PITEM),
  speed:makeSprite(ITEM_SPEED,PITEM),
  skate:makeSprite(ITEM_SKATE,PITEM),
  heart:makeSprite(ITEM_HEART,PITEM),
  remote:makeSprite(ITEM_REMOTE,PITEM),
  glove:makeSprite(ITEM_GLOVE,PITEM),
  skull:makeSprite(ITEM_SKULL,PITEM)
};

// ============ DOOR (16x16) ============
const PDOOR = {K:'#101024', V:'#c088ff', D:'#181830'};

const DOOR = [
"..KKKKKKKKKKK...",
".KVVVVVVVVVVVK..",
"KVVDDDDDDDDDVVK.",
"KVDVVVVVVVVVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVDDDDDDDVDVK.",
"KVDVVVVVVVVVDVK.",
"KVDVVVVVVVVVDVK.",
"KVVDDDDDDDDDVVK.",
".KVVVVVVVVVVVK..",
"..KKKKKKKKKKK..."
];
SPR.door = makeSprite(DOOR,PDOOR);

// ============ ENEMIES (16x24) ============
const E_BALLOOM = [
"....KKKKKK......",
"..KKEEEEEEKK....",
".KEEEEEEEEEEK...",
".KEEEEEEEEEEK...",
"KEEEEEEEEEEEEK..",
"KEEWWWWWWWWEEK..",
"KEWWWKWWKWWWEK..",
"KEWWWKWWKWWWEK..",
"KEWWWWWWWWWWEK..",
"KEEWWWWWWWWEEK..",
"KEEEWKKKKWEEK...",
".KEEWWWWWWEEK...",
"..KEEEEEEEEK....",
"..KKKKKKKKKK....",
"..KPPK..KPPK....",
"..KKKK..KKKK...."
].concat(["................","................","................","................","................","................","................","................"]);

const E_BALLOOM2 = [
"....KKKKKK......",
"..KKEEEEEEKK....",
".KEEEEEEEEEEK...",
".KEEEEEEEEEEK...",
"KEEEEEEEEEEEEK..",
"KEEWWWWWWWWEEK..",
"KEWWWKWWKWWWEK..",
"KEWWWKWWKWWWEK..",
"KEWWWWWWWWWWEK..",
"KEEWWWWWWWWEEK..",
"KEEEWKKKKWEEK...",
".KEEWWWWWWEEK...",
"..KEEEEEEEEK....",
"..KKKKKKKKKK....",
"....KPPK........",
"....KKKK........"
].concat(["................","................","................","................","................","................","................","................"]);

const E_ONIL = [
"....KKKKKK......",
"..KKBBBBBBKK....",
".KBBBBBBBBBBK...",
".KBBBBBBBBBBK...",
"KBBBBBBBBBBBBK..",
"KBBWWWWWWWWBBK..",
"KBWWKWKWWKWWBK..",
"KBWWKWKWWKWWBK..",
"KBWWWWWWWWWWBK..",
"KBBWWWWWWWWBBK..",
"KBBWKKKKKKWBBK..",
".KBBWWWWWWBBK...",
"..KBBBBBBBBK....",
"..KKKKKKKKKK....",
"..KYYK..KYYK....",
"..KKKK..KKKK...."
].concat(["................","................","................","................","................","................","................","................"]);

const E_ONIL2 = [
"....KKKKKK......",
"..KKBBBBBBKK....",
".KBBBBBBBBBBK...",
".KBBBBBBBBBBK...",
"KBBBBBBBBBBBBK..",
"KBBWWWWWWWWBBK..",
"KBWWKWKWWKWWBK..",
"KBWWKWKWWKWWBK..",
"KBWWWWWWWWWWBK..",
"KBBWWWWWWWWBBK..",
"KBBWKKKKKKWBBK..",
".KBBWWWWWWBBK...",
"..KBBBBBBBBK....",
"..KKKKKKKKKK....",
"....KYYK........",
"....KKKK........"
].concat(["................","................","................","................","................","................","................","................"]);

const E_PASS = [
"....KKKKKK......",
"..KKMMMMMMKK....",
".KMMMMMMMMMMK...",
".KMMMMMMMMMMK...",
"KMMWWWWWWWWMMK..",
"KMWWKWWWWKWWMK..",
"KMWWKWWWWKWWMK..",
"KMMWWWWWWWWMMK..",
"KMMWWWWWWWWMMK..",
".KMMMMMMMMMMK...",
"..KMMMMMMMMK....",
"...KKKKKKKK.....",
"..KYYK..KYYK....",
"..KKKK..KKKK....",
"................",
"................"
].concat(["................","................","................","................","................","................","................","................"]);

const E_PASS2 = [
"....KKKKKK......",
"..KKMMMMMMKK....",
".KMMMMMMMMMMK...",
".KMMMMMMMMMMK...",
"KMMWWWWWWWWMMK..",
"KMWWKWWWWKWWMK..",
"KMWWKWWWWKWWMK..",
"KMMWWWWWWWWMMK..",
"KMMWWWWWWWWMMK..",
".KMMMMMMMMMMK...",
"..KMMMMMMMMK....",
"...KKKKKKKK.....",
"....KYYK........",
"....KKKK........",
"................",
"................"
].concat(["................","................","................","................","................","................","................","................"]);

const E_DAHL = [
"....KKKKKK......",
"..KKHHHHHHKK....",
".KHHHHHHHHHHK...",
".KHHHHHHHHHHK...",
"KHHHHHHHHHHHHK..",
"KHHWWWWWWWWHHK..",
"KHWWKKWWKKWWHK..",
"KHWWKKWWKKWWHK..",
"KHHWWWWWWWWHHK..",
"KHHWKKKKKKWWHK..",
"KHHWWWWWWWWHHK..",
".KHHHHHHHHHHK...",
"..KHHHHHHHHK....",
"..KKKKKKKKKK....",
"..KhhK..KhhK....",
"..KKKK..KKKK...."
].concat(["................","................","................","................","................","................","................","................"]);

const E_DAHL2 = [
"....KKKKKK......",
"..KKHHHHHHKK....",
".KHHHHHHHHHHK...",
".KHHHHHHHHHHK...",
"KHHHHHHHHHHHHK..",
"KHHWWWWWWWWHHK..",
"KHWWKKWWKKWWHK..",
"KHWWKKWWKKWWHK..",
"KHHWWWWWWWWHHK..",
"KHHWKKKKKKWWHK..",
"KHHWWWWWWWWHHK..",
".KHHHHHHHHHHK...",
"..KHHHHHHHHK....",
"..KKKKKKKKKK....",
"....KhhK........",
"....KKKK........"
].concat(["................","................","................","................","................","................","................","................"]);

function makeDead(body){
  const rows = [
    "................",
    "................",
    "................",
    "................",
    "................",
    "..KKKKKKKKKKK...",
    ".KBBBBBBBBBBBK..",
    ".KBKBBKBBKBBBK..",
    ".KBKBBKBBKBBBK..",
    ".KBBBBBBBBBBBK..",
    ".KBBBBBBBBBBBK..",
    "..KKKKKKKKKKK...",
    "................",
    "................",
    "................",
    "................"
  ];
  return makeSprite(rows, {K:'#101024', B:body});
}

SPR.enemy = {
  ballom:[makeSprite(E_BALLOOM,{K:'#101024',E:'#f87828',e:'#d05818',W:'#ffffff',P:'#ff8fb0'}),
          makeSprite(E_BALLOOM2,{K:'#101024',E:'#f87828',e:'#d05818',W:'#ffffff',P:'#ff8fb0'})],
  onil:[makeSprite(E_ONIL,{K:'#101024',B:'#4870e8',W:'#ffffff',Y:'#ffe848'}),
        makeSprite(E_ONIL2,{K:'#101024',B:'#4870e8',W:'#ffffff',Y:'#ffe848'})],
  pass:[makeSprite(E_PASS,{K:'#101024',M:'#e858c8',W:'#ffffff',Y:'#ffe848'}),
        makeSprite(E_PASS2,{K:'#101024',M:'#e858c8',W:'#ffffff',Y:'#ffe848'})],
  dahl:[makeSprite(E_DAHL,{K:'#101024',H:'#60d060',h:'#389038',W:'#ffffff'}),
        makeSprite(E_DAHL2,{K:'#101024',H:'#60d060',h:'#389038',W:'#ffffff'})]
};

SPR.dead = {
  ballom:makeDead('#f87828'),
  onil:makeDead('#4870e8'),
  pass:makeDead('#e858c8'),
  dahl:makeDead('#60d060')
};

// ============ TILES (16x16, per-stage palette) ============
SPR.tileRows = {
  floor: [
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "GGGGGGGGgggggggg",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG",
    "ggggggggGGGGGGGG"
  ],
  soft: [
    "..KKKKKKKKKKK...",
    ".KSSSSSSSSSSSK..",
    ".KSSSSSSSSSSSK..",
    ".KSSsSSSSSSSSK..",
    ".KSSSSsSSsSSSK..",
    ".KSSSSSSSSSSSK..",
    ".KsssssssssssK..",
    ".KsssssssssssK..",
    ".KSSSSSSSSSSSK..",
    ".KSSSSsSSsSSSK..",
    ".KSSsSSSSSSSSK..",
    ".KSSSSSSSSSSSK..",
    ".KSSSSSSSSSSSK..",
    ".KSSSSSSSSSSSK..",
    ".KsssssssssssK..",
    "..KKKKKKKKKKK..."
  ],
  hard: [
    ".KKKKKKKKKKKKK..",
    ".KGGGGGGGGGGGK..",
    ".KGKKGGGGGKKGK..",
    ".KGKKGGGGGKKGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGGGGGGGGGGGK..",
    ".KGKKGGGGGKKGK..",
    ".KGKKGGGGGKKGK..",
    ".KgggggggggggK..",
    ".KKKKKKKKKKKKK.."
  ]
};

function buildTiles(pal){
  return {
    floor: makeSprite(SPR.tileRows.floor, {G:pal.floor[0], g:pal.floor[1]}),
    soft:  makeSprite(SPR.tileRows.soft,  {K:'#101024', S:pal.soft[0], s:pal.soft[1]}),
    hard:  makeSprite(SPR.tileRows.hard,  {K:'#101024', G:pal.wall[0], g:pal.wall[1]})
  };
}

window.SPR = SPR;
window.makeSprite = makeSprite;
window.flipX = flipX;
window.flipY = flipY;
window.buildTiles = buildTiles;

})();
