(() => {
  'use strict';
  const DAY_MS=86400000;
  function calendarDay(key){
    if(typeof key!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
    const date=new Date(key+'T00:00:00Z'),value=date.valueOf();
    return Number.isFinite(value)&&date.toISOString().slice(0,10)===key?value/DAY_MS:null;
  }
  function daysBetween(target,today){
    const end=calendarDay(target),start=calendarDay(today);
    return end===null||start===null?null:end-start;
  }
  function describe(event,today){
    const days=daysBetween(event.date,today),title=String(event.title||'').trim();
    if(days===null||!title) return null;
    const text=days===0?'就是今天':days>0?'還有 '+days+' 天':'已過 '+Math.abs(days)+' 天';
    return {...event,title,days,text,line:title+'：'+text};
  }
  function normalizeEvents(value){
    if(!Array.isArray(value)) return [];
    const ids=new Set();
    return value.filter(event=>event&&typeof event==='object'&&!Array.isArray(event)).map((event,index)=>{
      let id=String(event.id||'countdown-'+index).slice(0,80);
      while(ids.has(id)) id+='-'+index;
      ids.add(id);
      return {id,title:String(event.title||'').slice(0,60),date:calendarDay(event.date)===null?'':event.date};
    });
  }
  const api=Object.freeze({calendarDay,daysBetween,describe,normalizeEvents});
  if(typeof module==='object'&&module.exports) module.exports=api;
  else window.CSES_COUNTDOWN=api;
})();
