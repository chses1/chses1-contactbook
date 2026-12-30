const {test}=require('node:test');
const assert=require('node:assert/strict');
const {calendarDay,daysBetween,describe,normalizeEvents}=require('../countdown.js');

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
