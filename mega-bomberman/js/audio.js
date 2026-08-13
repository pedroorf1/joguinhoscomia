"use strict";
class AudioEngine {
  constructor(){
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.musicTimer = null;
    this.nextStepTime = 0;
    this.step = 0;
    this.noiseBuf = null;
  }
  init(){
    if(this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.30;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.5;
    this.sfxGain.connect(this.master);
    const len = Math.floor(this.ctx.sampleRate * 0.5);
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for(let i=0;i<len;i++) d[i] = Math.random()*2-1;
    return true;
  }
  resume(){
    if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMusic(){
    this.musicOn = !this.musicOn;
    if(!this.musicOn) this.stopMusic();
  }
  toggleSfx(){ this.sfxOn = !this.sfxOn; }
  tone(freq, dur, type, vol, slideTo, delay){
    if(!this.ctx || !this.sfxOn) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  noise(dur, vol, cut, delay){
    if(!this.ctx || !this.sfxOn || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut || 800, t0);
    f.frequency.exponentialRampToValueAtTime(80, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }
  place(){ this.tone(500,0.07,'square',0.16,240); this.tone(160,0.09,'triangle',0.24,90,0.04); }
  explode(){ this.noise(0.5,0.75,900); this.tone(120,0.5,'sine',0.7,35); }
  block(){ this.noise(0.08,0.28,2400); }
  item(){ this.tone(660,0.07,'square',0.2); this.tone(880,0.07,'square',0.2,null,0.07); this.tone(1320,0.12,'square',0.2,null,0.14); }
  enemy(){ this.tone(700,0.07,'square',0.18,1400); this.tone(350,0.1,'square',0.18,90,0.07); }
  die(){ this.tone(880,0.18,'sawtooth',0.28,220); this.tone(440,0.18,'sawtooth',0.28,110,0.18); this.tone(220,0.4,'sawtooth',0.28,55,0.36); }
  punch(){ this.noise(0.1,0.22,3000); this.tone(300,0.1,'square',0.1,160); }
  remote(){ this.tone(1400,0.06,'square',0.18); this.tone(1800,0.06,'square',0.18,null,0.06); }
  denied(){ this.tone(110,0.15,'square',0.18,100); }
  tick(){ this.tone(1200,0.03,'square',0.08); }
  skull(){ this.tone(494,0.12,'square',0.18); this.tone(370,0.12,'square',0.18,null,0.1); this.tone(311,0.22,'square',0.18,null,0.2); }
  go(){ this.tone(784,0.1,'square',0.24); this.tone(1046,0.3,'square',0.24,null,0.1); }
  clear(){ [523,659,784,1046,1318].forEach((f,i)=>this.tone(f,0.16,'square',0.22,null,i*0.11)); this.tone(1568,0.5,'square',0.22,null,0.55); }
  gameover(){ [392,330,262,196].forEach((f,i)=>this.tone(f,0.3,'triangle',0.26,null,i*0.25)); }
  startMusic(){
    if(!this.ctx || this.musicTimer) return;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(()=>this.schedule(), 50);
  }
  stopMusic(){
    if(this.musicTimer){ clearInterval(this.musicTimer); this.musicTimer = null; }
  }
  schedule(){
    if(!this.ctx || !this.musicOn) return;
    const STEP = 60/150/4;
    while(this.nextStepTime < this.ctx.currentTime + 0.18){
      this.playStep(this.step, this.nextStepTime);
      this.nextStepTime += STEP;
      this.step = (this.step + 1) % 32;
    }
  }
  nf(m){ return 440 * Math.pow(2, (m-69)/12); }
  playStep(s, t){
    const LEAD = [76,79,81,79,76,72,74,76,72,74,76,79,81,79,76,74,76,79,81,84,83,79,81,83,84,83,81,79,76,74,72,74];
    const BASS = [48,55,57,52,53,48,55,57];
    const m = LEAD[s];
    if(m) this.melNote(m, t, 0.09);
    if(s % 2 === 0){
      const b = BASS[(s/2) % 8];
      if(b) this.bassNote(b, t, 0.16);
      this.hat(t, s % 4 === 0 ? 0.055 : 0.028);
    }
  }
  melNote(m, t, dur){
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.value = this.nf(m);
    g.gain.setValueAtTime(0.10, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.musicGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  bassNote(m, t, dur){
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = this.nf(m);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.musicGain);
    o.start(t); o.stop(t + dur + 0.02);
    const o2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    o2.type = 'square';
    o2.frequency.value = this.nf(m) * 0.5;
    g2.gain.setValueAtTime(0.07, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o2.connect(g2); g2.connect(this.musicGain);
    o2.start(t); o2.stop(t + dur + 0.02);
  }
  hat(t, vol){
    if(!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    src.connect(f); f.connect(g); g.connect(this.musicGain);
    src.start(t); src.stop(t + 0.05);
  }
}
window.AudioEngine = AudioEngine;
