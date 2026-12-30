const {test}=require('node:test');
const assert=require('node:assert/strict');
const {semesterFor,semesterRange,semesterStats,attendanceDays,presentStudents,drawStudent,makeGroups}=require('../attendance-tools.js');
const students=Array.from({length:10},(_,index)=>({seat:String(index+1).padStart(2,'0'),name:'學生'+(index+1)}));
const record=status=>({status,time:'07:45'});

test('Taiwan school terms cross the calendar year at the correct boundaries',()=>{
  assert.deepEqual(semesterFor('2026-08-01'),{year:2026,term:1});
  assert.deepEqual(semesterFor('2027-01-31'),{year:2026,term:1});
  assert.deepEqual(semesterFor('2027-02-01'),{year:2026,term:2});
  assert.deepEqual(semesterFor('2027-07-31'),{year:2026,term:2});
  assert.deepEqual(semesterRange(2026,1),{start:'2026-08-01',end:'2027-01-31'});
  assert.deepEqual(semesterRange(2026,2),{start:'2027-02-01',end:'2027-07-31'});
});

test('statistics count recorded days only, including boundary dates and missing students',()=>{
  const roster=students.slice(0,3),range=semesterRange(2026,1);
  const attendance={
    '2026-07-31':{'01':record('late')},
    '2026-08-01':{'01':record('ontime'),'02':record('late'),'03':record('leave')},
    '2026-08-02':{},
    '2026-08-03':{'01':record('leave'),'03':record('ontime')},
    '2027-01-31':{'02':record('ontime')},
    '2027-02-01':{'01':record('late')},
    '2026-09-04':{'99':record('ontime')},
    '2026-99-99':{'01':record('ontime')},
    '2026-09-31':{'01':record('ontime')}
  };
  const snapshot=JSON.stringify(attendance);
  const result=semesterStats(attendance,roster,range);
  assert.deepEqual(result.days,['2026-08-01','2026-08-03','2027-01-31']);
  assert.deepEqual(result.students.map(s=>[s.ontime,s.late,s.leave]),[[1,0,1],[1,1,0],[1,0,1]]);
  assert(result.students.every(s=>!Object.hasOwn(s,'absent')&&s.ontime+s.late+s.leave<=3));
  assert.equal(JSON.stringify(attendance),snapshot);
  assert.deepEqual(attendanceDays({},roster,range),[]);
});

test('the active record cycle accumulates across calendar terms until its records are cleared',()=>{
  const roster=students.slice(0,2),attendance={
    '2026-07-31':{'01':record('ontime')},
    '2026-08-01':{'01':record('late'),'02':record('leave')},
    '2027-02-01':{'02':record('ontime')},
    '2027-02-02':{},
    '2027-99-01':{'01':record('ontime')}
  };
  const result=semesterStats(attendance,roster);
  assert.deepEqual(result.days,['2026-07-31','2026-08-01','2027-02-01']);
  assert.deepEqual(result.students.map(s=>[s.ontime,s.late,s.leave]),[[1,1,0],[1,0,1]]);
  assert.deepEqual(semesterStats({},roster).students.map(s=>[s.ontime,s.late,s.leave]),[[0,0,0],[0,0,0]]);
});

test('semester records include only on-time, late and leave; unregistered seats are never counted as absent',()=>{
  const roster=students.slice(0,3),attendance={
    '2026-12-28':{'01':record('absent')},
    '2026-12-29':{'01':record('ontime'),'02':record('absent')},
    '2026-12-30':{'01':record('late'),'02':record('leave')}
  };
  const result=semesterStats(attendance,roster);
  assert.deepEqual(result.days,['2026-12-29','2026-12-30']);
  assert.deepEqual(result.students.map(s=>[s.ontime,s.late,s.leave]),[[1,1,0],[0,0,1],[0,0,0]]);
  assert(result.students.every(s=>!Object.hasOwn(s,'absent')));
});

test('only today’s present roster seats can enter a draw or a group',()=>{
  const attendance={
    '2026-12-29':{'01':record('ontime'),'04':record('ontime')},
    '2026-12-30':{'01':record('ontime'),'02':record('late'),'03':record('leave'),'99':record('ontime')}
  };
  assert.deepEqual(presentStudents(students,attendance,'2026-12-30').map(s=>s.seat),['01','02']);
  assert.deepEqual(presentStudents(students,attendance,'2026-12-31'),[]);
});

test('no-repeat drawing exhausts eligible students and never includes a previously selected seat',()=>{
  const eligible=students.slice(0,4),taken=new Set();
  for(let index=0;index<eligible.length;index++){
    const chosen=drawStudent(eligible,taken,false,()=>.5);
    assert(chosen&&!taken.has(chosen.seat));taken.add(chosen.seat);
  }
  assert.equal(taken.size,4);
  assert.equal(drawStudent(eligible,taken),null);
  assert.equal(drawStudent([],taken,true),null);
});

test('repeat mode can select the same present student; exclusions still apply when changing modes',()=>{
  const eligible=students.slice(0,2),taken=new Set(['01']);
  assert.equal(drawStudent(eligible,taken,true,()=>0).seat,'01');
  assert.equal(drawStudent(eligible,taken,false,()=>0).seat,'02');
  assert.equal(taken.size,1);
});

test('grouping includes every eligible student once, stays within the chosen size and balances remainders',()=>{
  for(const total of [1,2,3,10]) for(const size of [1,2,3,4,60]){
    const roster=students.slice(0,total),groups=makeGroups(roster,size,()=>.25);
    assert.equal(groups.length,Math.ceil(total/size));
    assert.deepEqual(groups.flat().map(s=>s.seat).sort(),roster.map(s=>s.seat).sort());
    assert.equal(new Set(groups.flat().map(s=>s.seat)).size,total);
    assert(groups.every(g=>g.length>0&&g.length<=size));
    assert(Math.max(...groups.map(g=>g.length))-Math.min(...groups.map(g=>g.length))<=1);
  }
  assert.deepEqual(makeGroups(students,0),[]);
  assert.deepEqual(makeGroups(students,2.5),[]);
  assert.deepEqual(makeGroups([],4),[]);
  assert.deepEqual(students.map(s=>s.seat),['01','02','03','04','05','06','07','08','09','10']);
});
