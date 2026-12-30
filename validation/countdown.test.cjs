const {test}=require('node:test');
const assert=require('node:assert/strict');
const {calendarDay,daysBetween,describe,normalizeEvents,moveEvent,placeEvent,resolveDraft}=require('../countdown.js');

test('countdowns use calendar dates, including year boundaries and leap days',()=>{
  assert.equal(daysBetween('2027-01-02','2026-12-30'),3);
  assert.equal(daysBetween('2027-01-01','2026-12-31'),1);
  assert.equal(daysBetween('2028-03-01','2028-02-28'),2);
  assert.equal(daysBetween('2027-03-01','2027-02-28'),1);
  assert.equal(daysBetween('2026-03-09','2026-03-07'),2);
});
test('an event describes the future, today, and elapsed days without negative countdown labels',()=>{
  const event={id:'trip',title:'校外教學',date:'2027-01-02'};
  assert.equal(describe(event,'2026-12-30').text,'還有 3 天');
  assert.equal(describe(event,'2027-01-02').text,'就是今天');
  assert.equal(describe(event,'2027-01-04').text,'已過 2 天');
  assert.equal(describe(event,'2026-12-30').line,'校外教學：還有 3 天');
  assert.equal(event.title,'校外教學');
});
test('invalid dates and unfinished drafts never produce a visible countdown',()=>{
  for(const date of ['',null,'2027-02-29','2026-13-01','2026-04-31','2026-1-1','not a date']){
    assert.equal(calendarDay(date),null);
    assert.equal(describe({title:'活動',date},'2026-12-30'),null);
  }
  assert.equal(describe({title:'  ',date:'2027-01-01'},'2026-12-30'),null);
  assert.equal(daysBetween('2027-01-01','invalid'),null);
});
test('normalization preserves drafts, makes ids unique and safely migrates missing settings',()=>{
  assert.deepEqual(normalizeEvents(undefined),[]);
  const original=[{id:'a',title:'運動會',date:'2027-01-09'},{id:'a',title:'',date:''},null,12,{title:'草稿',date:'invalid'}];
  const events=normalizeEvents(original);
  assert.equal(events.length,3);
  assert.equal(new Set(events.map(item=>item.id)).size,3);
  assert.equal(events[1].title,'');assert.equal(events[1].date,'');
  assert.equal(events[2].title,'草稿');assert.equal(events[2].date,'');
  assert.equal(original[1].id,'a');
});

test('manual countdown ordering preserves event data and drafts without sorting by date',()=>{
  const events=[{id:'late',title:'結業式',date:'2027-01-20'},{id:'early',title:'期末考',date:'2027-01-12'},{id:'draft',title:'未完成',date:''}];
  const original=JSON.stringify(events),ordered=moveEvent(events,'early',-1);
  assert.deepEqual(ordered.map(item=>item.id),['early','late','draft']);
  assert.deepEqual(moveEvent(ordered,'early',1),events);
  assert.deepEqual(moveEvent(events,'draft',-1).map(item=>item.id),['late','draft','early']);
  assert.equal(JSON.stringify(events),original);
  assert.equal(ordered[0],events[1]);
});

test('countdown reordering respects both ends and ignores unsupported moves',()=>{
  const events=[{id:'a'},{id:'b'}];
  for(const [id,step] of [['a',-1],['b',1],['missing',1],['a',0],['a',2]]) assert.deepEqual(moveEvent(events,id,step),events);
  assert.deepEqual(moveEvent([], 'a',1),[]);
});

test('dragging places an event directly before or after its target without changing data',()=>{
  const events=[{id:'a',title:'甲',date:''},{id:'b',title:'乙',date:'2027-01-01'},{id:'c',title:'丙',date:'2027-01-02'},{id:'d',title:'丁',date:''}];
  assert.deepEqual(placeEvent(events,'a','d',true).map(e=>e.id),['b','c','d','a']);
  assert.deepEqual(placeEvent(events,'d','b').map(e=>e.id),['a','d','b','c']);
  assert.deepEqual(placeEvent(events,'b','c',true).map(e=>e.id),['a','c','b','d']);
  assert.deepEqual(placeEvent(events,'a','a'),events);
  assert.deepEqual(placeEvent(events,'missing','b'),events);
  assert.deepEqual(events.map(e=>e.id),['a','b','c','d']);
});

test('cloud snapshots retain an unacknowledged countdown draft and release it only on matching acknowledgement',()=>{
  const remote=[{id:'a',title:'期末',date:'2027-01-12'},{id:'b',title:'結業',date:'2027-01-20'}];
  const draft=[{id:'b',title:'結業式',date:'2027-01-20'},{id:'a',title:'期末考',date:'2027-01-12'}];
  const merged=resolveDraft(remote,draft);
  assert.equal(merged.acknowledged,false);assert.deepEqual(merged.events,draft);
  assert.equal(resolveDraft(draft,draft).acknowledged,true);
  assert.deepEqual(remote.map(e=>e.title),['期末','結業']);
});
