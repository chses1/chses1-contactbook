(() => {
  'use strict';
  if(new URLSearchParams(location.search).has('share')) return;
  const entry=document.getElementById('windowViewBtn');
  const restore=document.getElementById('windowViewRestore');
  const shell=document.querySelector('.app-shell');
  let active=false,hideTimer=null,previousScroll=[0,0];
  function reveal(){
    if(!active) return;
    if(!document.body.classList.contains('window-view-controls-visible')) document.body.classList.add('window-view-controls-visible');
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>document.body.classList.remove('window-view-controls-visible'),2800);
  }
  function setView(value){
    if(active===value) return;
    active=value;clearTimeout(hideTimer);
    if(active){
      previousScroll=[window.scrollX,window.scrollY];
      document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
    }
    document.body.classList.toggle('window-view',active);
    entry.setAttribute('aria-pressed',String(active));
    shell.inert=active;
    if(active){restore.focus({preventScroll:true});reveal();}
    else{
      document.body.classList.remove('window-view-controls-visible');
      entry.focus({preventScroll:true});
      window.scrollTo(...previousScroll);
    }
  }
  entry.addEventListener('click',()=>setView(true));
  restore.addEventListener('click',()=>setView(false));
  document.addEventListener('pointermove',reveal,{passive:true});
  document.addEventListener('pointerdown',reveal,{passive:true});
  document.addEventListener('keydown',event=>{
    if(!active) return;
    if(event.key==='Escape'){event.preventDefault();setView(false);}
    else reveal();
  });
  document.addEventListener('fullscreenchange',()=>{
    if(active&&!document.fullscreenElement) setView(false);
  });
  // The viewing mode is temporary; returning to the page keeps controls usable.
  window.addEventListener('pagehide',()=>{if(active) setView(false);});
})();
