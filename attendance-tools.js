(() => {
  'use strict';
  const statuses={ontime:'準時',late:'遲到',leave:'請假',absent:'未到'};
  const validDate=key=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const date=new Date(key+'T00:00:00Z');
    return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===key;
  };
  function semesterFor(key){
    const [year,month]=key.split('-').map(Number);
    return {year:month>=8?year:year-1,term:month>=8||month===1?1:2};
  }
  function semesterRange(year,term){
    return Number(term)===1?{start:year+'-08-01',end:(year+1)+'-01-31'}:
      {start:(year+1)+'-02-01',end:(year+1)+'-07-31'};
  }
  function attendanceDays(attendance,students,range){
    return Object.keys(attendance).filter(key=>validDate(key)&&key>=range.start&&key<=range.end&&
      students.some(student=>Object.hasOwn(statuses,attendance[key]?.[student.seat]?.status))).sort();
  }
  function semesterStats(attendance,students,range){
    const days=attendanceDays(attendance,students,range);
    return {days,students:students.map(student=>{
      const counts={ontime:0,late:0,leave:0,absent:0};
      for(const day of days){
        const status=attendance[day]?.[student.seat]?.status;
        counts[Object.hasOwn(statuses,status)?status:'absent']++;
      }
      return {...student,...counts};
    })};
  }
  function presentStudents(students,attendance,today){
    return students.filter(student=>['ontime','late'].includes(attendance[today]?.[student.seat]?.status));
  }
  function shuffleStudents(students,random=Math.random){
    const shuffled=[...students];
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
    return shuffled;
  }
  function makeGroups(students,size,random=Math.random){
    if(!students.length||!Number.isInteger(size)||size<1||size>60) return [];
    const groups=Array.from({length:Math.ceil(students.length/size)},()=>[]);
    shuffleStudents(students,random).forEach((student,index)=>groups[index%groups.length].push(student));
    return groups;
  }
  function drawStudent(students,taken,repeat=false,random=Math.random){
    const pool=repeat?students:students.filter(student=>!taken.has(String(student.seat)));
    return pool.length?pool[Math.floor(random()*pool.length)]:null;
  }
  if(typeof module==='object'&&module.exports){
    module.exports={semesterFor,semesterRange,attendanceDays,semesterStats,presentStudents,shuffleStudents,makeGroups,drawStudent};
    return;
  }
  if(new URLSearchParams(location.search).has('share')) return;
  const $=id=>document.getElementById(id);
  const html=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const dateLabel=key=>key.slice(5).replace('-','/');
  const dialogs={stats:$('semesterDialog'),lottery:$('lotteryDialog'),groups:$('groupingDialog')};
  const prefKey='cses-classroom-tools-v1',drawKey='cses-classroom-draw-v1';
  const emptySession=date=>({date,history:[],taken:[]});
  let prefs={mode:'exclude',groupSize:4},session=emptySession('');
  try{
    const saved=JSON.parse(localStorage.getItem(prefKey)||'{}');
    if(saved.mode==='repeat') prefs.mode='repeat';
    if(Number.isInteger(saved.groupSize)&&saved.groupSize>=1&&saved.groupSize<=60) prefs.groupSize=saved.groupSize;
    const draw=JSON.parse(localStorage.getItem(drawKey)||'{}');
    if(typeof draw.date==='string'&&Array.isArray(draw.history)){
      const history=draw.history.filter(item=>item&&typeof item.seat==='string').slice(-100);
      session={date:draw.date,history,taken:[...new Set((Array.isArray(draw.taken)?draw.taken:history.map(item=>item.seat)).filter(seat=>typeof seat==='string'))]};
    }
  }catch(e){}
  let readData=null,actions={},statsTab='summary',recordDate='',groups=[],groupSignature='';
  function persist(){try{localStorage.setItem(prefKey,JSON.stringify(prefs));}catch(e){}}
  function persistDraw(){try{localStorage.setItem(drawKey,JSON.stringify(session));}catch(e){}}
  function current(){return readData();}
  function ensureSession(today){if(session.date!==today){session=emptySession(today);persistDraw();}}
  function snapshotSignature(data){return data.today+'|'+presentStudents(data.students,data.attendance,data.today).map(s=>s.seat+':'+s.name).join('|');}
  function seatChip(student,extra='',showName=true){
    return '<span class="seat-chip '+extra+'"'+(showName?' title="'+html(student.name)+'"':' aria-label="'+html(student.seat)+'號"')+'>'+html(student.seat)+(showName?'<small>'+html(student.name)+'</small>':'')+'</span>';
  }
  function statusBadge(record){
    const status=Object.hasOwn(statuses,record?.status)?record.status:'absent';
    return '<span class="attendance-badge '+status+'">'+statuses[status]+'</span>';
  }
  function setTab(tab){
    statsTab=tab;
    dialogs.stats.dataset.view=tab;
    for(const [name,id] of [['summary','Summary'],['records','Records']]){
      const selected=name===tab,button=$('semester'+id+'Tab');
      button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
      $('semester'+id+'Panel').hidden=!selected;
    }
    requestAnimationFrame(layoutStatsGrid);
  }
  function layoutStatsGrid(){
    const grid=$(statsTab==='summary'?'semesterStudentGrid':'dailyStudentGrid');
    if(!grid||!dialogs.stats.open) return;
    const count=grid.children.length,width=grid.clientWidth,height=grid.clientHeight,gap=6;
    if(!count||!width||!height) return;
    let best={score:-1,columns:1,rows:count,cardWidth:width,cardHeight:height/count};
    for(let columns=1;columns<=Math.min(count,10);columns++){
      const rows=Math.ceil(count/columns),cardWidth=(width-gap*(columns-1))/columns,cardHeight=(height-gap*(rows-1))/rows;
      const score=Math.min(cardWidth/125,cardHeight/64);
      if(score>best.score) best={score,columns,rows,cardWidth,cardHeight};
    }
    grid.style.setProperty('--semester-columns',best.columns);
    grid.style.setProperty('--semester-rows',best.rows);
    grid.style.setProperty('--semester-seat-font',Math.max(10,Math.min(22,best.cardHeight*.32))+'px');
    grid.style.setProperty('--semester-count-font',Math.max(7,Math.min(16,best.cardHeight*.24,best.cardWidth/10))+'px');
    grid.style.setProperty('--semester-name-font',Math.max(8,Math.min(13,best.cardHeight*.22))+'px');
    grid.style.setProperty('--semester-card-padding',Math.max(1,Math.min(8,best.cardHeight*.08))+'px');
    grid.dataset.compact=String(best.cardHeight<34);
  }
  function updateStatsFilters(data,reset=false){
    const initial=semesterFor(data.selectedDate),previousYear=Number($('semesterYear').value)||initial.year;
    const years=new Set([initial.year,initial.year-1,initial.year+1,previousYear]);
    for(const key of Object.keys(data.attendance)) if(validDate(key)) years.add(semesterFor(key).year);
    $('semesterYear').innerHTML=[...years].sort((a,b)=>b-a).map(year=>'<option value="'+year+'">'+(year-1911)+' 學年度</option>').join('');
    $('semesterYear').value=String(reset?initial.year:previousYear);
    if(reset) $('semesterTerm').value=String(initial.term);
    const seat=reset?'':$('semesterStudent').value;
    $('semesterStudent').innerHTML='<option value="">全班</option>'+data.students.map(student=>'<option value="'+html(student.seat)+'">'+html(student.seat+' '+student.name)+'</option>').join('');
    $('semesterStudent').value=data.students.some(student=>String(student.seat)===seat)?seat:'';
  }
  function renderStatistics(){
    const data=current(),range=semesterRange(Number($('semesterYear').value),Number($('semesterTerm').value));
    const stats=semesterStats(data.attendance,data.students,range),seat=$('semesterStudent').value;
    $('semesterRange').textContent=range.start.replaceAll('-','/')+' – '+range.end.replaceAll('-','/');
    $('semesterDays').textContent='已登記 '+stats.days.length+' 天';
    $('clearSemesterRecordsBtn').disabled=!Object.values(data.attendance).some(day=>Object.keys(day||{}).length);
    const cards=stats.students.filter(student=>!seat||String(student.seat)===seat).map(student=>{
      const counts=['ontime','late','leave','absent'].map(status=>'<span class="stat-'+status+'">'+student[status]+'</span>').join('');
      const label=student.seat+' '+student.name+'，'+['ontime','late','leave','absent'].map(status=>statuses[status]+student[status]).join('，');
      return '<button type="button" class="semester-student-card" data-seat="'+html(student.seat)+'" data-record-seat="'+html(student.seat)+'" aria-label="'+html(label)+'"><span class="semester-student-title"><b>'+html(student.seat)+'</b><span>'+html(student.name)+'</span></span><span class="semester-card-counts" aria-hidden="true">'+counts+'</span></button>';
    });
    $('semesterSummaryPanel').innerHTML='<div class="semester-legend"><span class="stat-ontime">✓ 準時</span><span class="stat-late">◷ 遲到</span><span class="stat-leave">− 請假</span><span class="stat-absent">○ 未到</span></div><div id="semesterStudentGrid" class="semester-student-grid" aria-label="全班學期出席總覽">'+cards.join('')+'</div>';
    renderRecords(data,stats.days,seat);
    requestAnimationFrame(layoutStatsGrid);
  }
  function renderRecords(data,days,seat){
    const panel=$('semesterRecordsPanel');
    if(!days.length){panel.innerHTML='<p class="classroom-empty">本學期尚無出席紀錄</p>';return;}
    if(!days.includes(recordDate)) recordDate=days.includes(data.selectedDate)?data.selectedDate:days.at(-1);
    const index=days.indexOf(recordDate),totals={ontime:0,late:0,leave:0,absent:0};
    for(const student of data.students){
      const status=data.attendance[recordDate]?.[student.seat]?.status;
      totals[Object.hasOwn(statuses,status)?status:'absent']++;
    }
    const cards=data.students.filter(student=>!seat||String(student.seat)===seat).map(student=>{
      const record=data.attendance[recordDate]?.[student.seat];
      const status=Object.hasOwn(statuses,record?.status)?record.status:'absent';
      const time=['ontime','late'].includes(status)?record.time||'—':'—';
      return '<article class="semester-student-card daily-student-card '+status+'" data-seat="'+html(student.seat)+'" aria-label="'+html(student.seat+' '+student.name+'，'+statuses[status]+'，'+time)+'"><span class="semester-student-title"><b>'+html(student.seat)+'</b><span>'+html(student.name)+'</span></span><span class="daily-card-detail">'+statusBadge(record)+'<time>'+html(time)+'</time></span></article>';
    });
    panel.innerHTML='<div class="daily-date-controls"><button type="button" aria-label="上一筆紀錄" data-record-date="'+(days[index-1]||'')+'"'+(index===0?' disabled':'')+'>‹</button><select id="dailyRecordDate" aria-label="紀錄日期">'+[...days].reverse().map(day=>'<option value="'+day+'"'+(day===recordDate?' selected':'')+'>'+day.replaceAll('-','/')+'</option>').join('')+'</select><button type="button" aria-label="下一筆紀錄" data-record-date="'+(days[index+1]||'')+'"'+(index===days.length-1?' disabled':'')+'>›</button></div>'+
      '<div class="semester-legend daily-totals"><span class="stat-ontime">已到 '+(totals.ontime+totals.late)+'</span><span class="stat-late">遲到 '+totals.late+'</span><span class="stat-leave">請假 '+totals.leave+'</span><span class="stat-absent">未到 '+totals.absent+'</span></div><div id="dailyStudentGrid" class="semester-student-grid" aria-label="當日每位學生出席狀況">'+cards.join('')+'</div>';
  }

  function renderLottery(){
    const data=current(),present=presentStudents(data.students,data.attendance,data.today);
    ensureSession(data.today);
    const taken=new Set(session.taken);
    const pool=prefs.mode==='repeat'?present:present.filter(student=>!taken.has(String(student.seat)));
    $('lotteryDate').textContent=dateLabel(data.today)+' · 本日出席 '+present.length+' 人';
    $('lotteryPool').textContent='可抽 '+pool.length+' 人';
    document.querySelectorAll('input[name="drawMode"]').forEach(input=>{input.checked=input.value===prefs.mode;});
    const winner=present.length?session.history.at(-1):null;
    $('lotteryWinner').innerHTML=winner?'<strong>'+html(winner.seat)+'</strong><span>'+html(winner.name)+'</span>':'<strong>—</strong>';
    $('drawStudentBtn').disabled=!pool.length;
    $('resetDrawBtn').disabled=!session.history.length;
    const hasRecords=data.students.some(student=>Object.hasOwn(statuses,data.attendance[data.today]?.[student.seat]?.status));
    $('lotteryStatus').textContent=!hasRecords?'請先設定出席狀況，再進行抽獎':!present.length?'本日沒有可抽獎的出席學生':!pool.length?'已抽完':'';
    $('lotteryStatus').dataset.empty=String(!present.length);
    $('lotteryHistory').innerHTML=present.length?session.history.slice(-30).reverse().map(student=>seatChip(student)).join(''):'';
  }
  function renderGroups(){
    const data=current(),present=presentStudents(data.students,data.attendance,data.today),signature=snapshotSignature(data);
    const changed=groups.length&&signature!==groupSignature;
    if(changed) groups=[];
    $('groupingDate').textContent=dateLabel(data.today)+' · 本日出席 '+present.length+' 人';
    $('groupingPool').textContent=groups.length?groups.length+' 組':present.length+' 人';
    const size=Number($('groupSize').value),valid=Number.isInteger(size)&&size>=1&&size<=60;
    $('makeGroupsBtn').disabled=!present.length||!valid;
    $('groupingStatus').textContent=!present.length?'請先設定本日出席狀況':!valid?'每組人數請填 1–60 人':changed?'出席名單已更新，請重新分組':'';
    $('groupingResults').innerHTML=groups.map((members,index)=>'<section class="student-group"><h3>第 '+(index+1)+' 組 <small>'+members.length+' 人</small></h3><div class="seat-chip-list">'+members.map(student=>seatChip(student,'',false)).join('')+'</div></section>').join('');
  }
  function refresh(){
    if(!readData) return;
    if(dialogs.stats.open){updateStatsFilters(current());renderStatistics();}
    if(dialogs.lottery.open) renderLottery();
    if(dialogs.groups.open) renderGroups();
  }
  function open(kind,reader,callbacks={}){
    if(!dialogs[kind]) return;
    readData=reader;actions=callbacks;
    if(kind==='stats'){updateStatsFilters(current(),true);recordDate='';setTab('summary');renderStatistics();}
    if(kind==='lottery') renderLottery();
    if(kind==='groups'){$('groupSize').value=String(prefs.groupSize);renderGroups();}
    if(!dialogs[kind].open) dialogs[kind].showModal();
    if(kind==='stats') requestAnimationFrame(layoutStatsGrid);
  }
  $('semesterYear').addEventListener('change',()=>{recordDate='';renderStatistics();});
  $('semesterTerm').addEventListener('change',()=>{recordDate='';renderStatistics();});
  $('semesterStudent').addEventListener('change',renderStatistics);
  $('semesterSummaryTab').addEventListener('click',()=>setTab('summary'));
  $('semesterRecordsTab').addEventListener('click',()=>setTab('records'));
  dialogs.stats.querySelector('[role="tablist"]').addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();setTab(event.key==='Home'?'summary':event.key==='End'?'records':statsTab==='summary'?'records':'summary');
    $(statsTab==='summary'?'semesterSummaryTab':'semesterRecordsTab').focus();
  });
  $('semesterSummaryPanel').addEventListener('click',event=>{
    const button=event.target.closest('[data-record-seat]');
    if(button){$('semesterStudent').value=button.dataset.recordSeat;renderStatistics();setTab('records');}
  });
  $('semesterRecordsPanel').addEventListener('click',event=>{
    const button=event.target.closest('[data-record-date]');
    if(button){recordDate=button.dataset.recordDate;renderStatistics();}
  });
  $('semesterRecordsPanel').addEventListener('change',event=>{
    if(event.target.id==='dailyRecordDate'){recordDate=event.target.value;renderStatistics();}
  });
  $('clearSemesterRecordsBtn').addEventListener('click',()=>{
    if(actions.clearRecords?.()){session=emptySession(current().today);persistDraw();groups=[];renderStatistics();}
  });
  document.querySelectorAll('input[name="drawMode"]').forEach(input=>input.addEventListener('change',()=>{
    if(input.checked){prefs.mode=input.value;persist();renderLottery();}
  }));
  $('drawStudentBtn').addEventListener('click',()=>{
    const data=current();ensureSession(data.today);
    const student=drawStudent(presentStudents(data.students,data.attendance,data.today),new Set(session.taken),prefs.mode==='repeat');
    if(student){
      session.history.push({seat:String(student.seat),name:student.name});session.history=session.history.slice(-100);
      session.taken=[...new Set([...session.taken,String(student.seat)])];persistDraw();
    }
    renderLottery();
  });
  $('resetDrawBtn').addEventListener('click',()=>{session=emptySession(current().today);persistDraw();renderLottery();});
  $('groupSize').addEventListener('input',()=>{
    const size=Number($('groupSize').value);
    if(Number.isInteger(size)&&size>=1&&size<=60){prefs.groupSize=size;persist();}
    groups=[];renderGroups();
  });
  $('makeGroupsBtn').addEventListener('click',()=>{
    const data=current();groups=makeGroups(presentStudents(data.students,data.attendance,data.today),Number($('groupSize').value));
    groupSignature=snapshotSignature(data);renderGroups();
  });
  for(const [button,title] of [['statsBtn','semesterTitle'],['lotteryBtn','lotteryTitle'],['groupingBtn','groupingTitle']]){
    $(title).insertAdjacentHTML('afterbegin',$(button).querySelector('svg').outerHTML);
  }
  const statsObserver=new ResizeObserver(layoutStatsGrid);
  statsObserver.observe($('semesterSummaryPanel'));
  statsObserver.observe($('semesterRecordsPanel'));
  window.addEventListener('resize',layoutStatsGrid);
  window.CSES_CLASSROOM_TOOLS=Object.freeze({open,refresh});
})();
