const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createProgress,advanceProgress}=require('../noise-monitor.js');
const prefs={threshold:50,interval:15};
function advance(state,seconds,level=20,count=3){
  for(let i=0;i<Math.round(seconds*10);i++) advanceProgress(state,level,.1,prefs,count);
  return state;
}

test('stars start only after the entire cast appears, then repeat every full minute',()=>{
  const state=createProgress();
  advance(state,39.9);
  assert.equal(state.visible,2);
  assert.equal(state.stars,0);
  advance(state,.1);
  assert.equal(state.visible,3);
  assert.equal(state.starTime,0);
  advance(state,59.9);
  assert.equal(state.stars,0);
  advance(state,.1);
  assert.equal(state.stars,1);
  advance(state,120);
  assert.equal(state.stars,3);
});

test('the same quiet-minute reward works for every scene cast size',()=>{
  for(const count of [1,3,4,5,6,7]){
    const state=createProgress();
    advance(state,10+15*(count-1),50,count);
    assert.equal(state.visible,count);
    assert.equal(state.stars,0);
    advance(state,60,50,count);
    assert.equal(state.stars,1);
  }
});

test('a loud sample spends a star first, keeps every actor, and restarts the quiet minute',()=>{
  const state=createProgress(3);
  advance(state,119.9);
  assert.equal(state.stars,1);
  advance(state,.1,51);
  assert.equal(state.visible,3);
  assert.equal(state.starTime,0);
  assert.equal(state.stars,0);
  assert.equal(state.lastLoss,'star');
  advance(state,1.7);
  assert.equal(state.phase,'loud');
  advance(state,.1);
  assert.equal(state.visible,3);
  advance(state,59.8);
  assert.equal(state.stars,0);
  advance(state,.1);
  assert.equal(state.stars,1);
});

test('sustained noise spends all stars before taking actors, one loss every four seconds',()=>{
  const state=createProgress(3,2);
  advance(state,.1,80);
  assert.equal(state.visible,3);
  assert.equal(state.stars,1);
  advance(state,4,80);
  assert.equal(state.visible,3);
  assert.equal(state.stars,0);
  advance(state,4,80);
  assert.equal(state.visible,2);
  assert.equal(state.lastLoss,'actor');
  advance(state,8,80);
  assert.equal(state.visible,0);
  assert.equal(state.stars,0);
});

test('a new noise spends one new star; rapid bursts never take actors while the last star flies away',()=>{
  const state=createProgress(3,2);
  advance(state,.1,80);
  advance(state,.1);
  advance(state,.1,80);
  assert.equal(state.stars,0);
  assert.equal(state.visible,3);
  advance(state,.1);
  advance(state,.1,80);
  assert.equal(state.visible,3);
  advance(state,4,80);
  assert.equal(state.visible,2);
});

test('without stars the first noisy crossing still removes an actor immediately',()=>{
  const state=createProgress(3);
  advance(state,.1,80);
  assert.equal(state.stars,0);
  assert.equal(state.visible,2);
  assert.equal(state.lastLoss,'actor');
});

test('invalid signal, no actors, and stalled callbacks cannot award unmeasured minutes',()=>{
  for(const [level,count] of [[null,3],[NaN,3],[20,0]]){
    const state=createProgress(3);
    advance(state,59.9);
    advanceProgress(state,level,.1,prefs,count);
    assert.equal(state.starTime,0);
    assert.equal(state.stars,0);
  }
  const state=createProgress(3);
  advanceProgress(state,20,120,prefs,3);
  assert.equal(state.stars,0);
  assert.equal(state.starTime,.25);
});

test('scene and calibration resets can retain the total; a new session starts at zero',()=>{
  const state=createProgress(3,4);
  advance(state,40);
  for(const visible of [0,state.visible]){
    const reset=createProgress(visible,state.stars);
    assert.equal(reset.stars,4);
    assert.equal(reset.starTime,0);
  }
  assert.equal(createProgress().stars,0);
});
