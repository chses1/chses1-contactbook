(() => {
  'use strict';
  const FIRST_REVEAL_SECONDS=10;
  const HIDE_INTERVAL_SECONDS=4;
  const RECOVERY_SECONDS=1.8;
  const SAMPLE_MS=100;
  const STAR_INTERVAL_SECONDS=60;
  const STAR_RETURN_SECONDS=3.6;
  const PREF_KEY='cses-classroom-noise-monitor-v1';
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
  const DEFAULTS=Object.freeze({threshold:50,interval:30});

  function normalizePrefs(raw={}){
    return {
      threshold:clamp(Math.round(finite(raw.threshold,DEFAULTS.threshold)),15,95),
      interval:[15,30,60,120,300].includes(raw.interval)?raw.interval:DEFAULTS.interval
    };
  }

  // Separate the classroom state machine from the microphone and drawing.
  // It is driven only by measured relative levels and visible elapsed time.
  function createProgress(visible=0,stars=0,starFlightTime=0){
    return {visible,stars,starFlightTime,starTime:0,lastLoss:'',phase:'waiting',quietTime:0,overLimit:false,recoveryTime:0,hideTime:0};
  }
  function loseReward(state){
    if(state.stars>0){state.stars--;state.starFlightTime=STAR_RETURN_SECONDS;state.lastLoss='star';}
    else if(state.starFlightTime>1e-8) return;
    else if(state.visible>0){state.visible--;state.lastLoss='actor';}
    else state.lastLoss='';
  }
  function advanceProgress(state,level,seconds,prefs,count){
    const dt=clamp(finite(seconds,0),0,.25);
    const threshold=prefs.threshold;
    state.visible=clamp(state.visible,0,count);
    if(!Number.isFinite(level)||!count){state.starTime=0;return state;}
    state.starFlightTime=Math.max(0,state.starFlightTime-dt);
    if(level>threshold){
      state.phase='loud';
      state.quietTime=0;
      state.starTime=0;
      state.recoveryTime=0;
      if(!state.overLimit){
        // React to the very first measured crossing, even on a short noise.
        state.overLimit=true;
        state.hideTime=0;
        loseReward(state);
      }else{
        state.hideTime+=dt;
        if(state.hideTime+1e-8>=HIDE_INTERVAL_SECONDS){
          loseReward(state);
          state.hideTime-=HIDE_INTERVAL_SECONDS;
        }
      }
      return state;
    }

    // Every new crossing is eligible for an immediate loss. Keep the warning
    // briefly visible after a short sound, without delaying subsequent losses.
    state.overLimit=false;
    state.hideTime=0;
    if(state.phase==='loud'){
      state.recoveryTime+=dt;
      if(state.recoveryTime+1e-8<RECOVERY_SECONDS) return state;
      state.recoveryTime=0;
    }
    state.phase='quiet';
    if(state.visible<count){
      state.starTime=0;
      state.quietTime+=dt;
      const required=state.visible===0?FIRST_REVEAL_SECONDS:prefs.interval;
      if(state.quietTime+1e-8>=required){
        state.visible++;
        state.quietTime=0;
      }
    }else{
      state.quietTime=0;
      state.starTime+=dt;
      if(state.starTime+1e-8>=STAR_INTERVAL_SECONDS){
        state.stars++;
        state.starTime=Math.max(0,state.starTime-STAR_INTERVAL_SECONDS);
      }
    }
    return state;
  }

  function relativeLevel(samples){
    if(!samples.length) return 0;
    let total=0,energy=0;
    for(let i=0;i<samples.length;i++){
      const x=samples[i];total+=x;energy+=x*x;
    }
    const rms=Math.sqrt(Math.max(0,energy/samples.length-(total/samples.length)**2));
    const db=20*Math.log10(Math.max(rms,1e-6));
    // This is a device-relative amplitude scale, not a calibrated sound pressure level.
    return clamp((db+70)*100/60,0,100);
  }
  // All three meters use the same teacher-selected threshold and measured level.
  function meterState(level,threshold){
    if(!Number.isFinite(level)) return 'idle';
    if(level>threshold) return 'loud';
    if(level>=threshold-10) return 'near';
    return 'quiet';
  }
  function calibratedThreshold(levels){
    if(!levels.length) return DEFAULTS.threshold;
    const sorted=[...levels].sort((a,b)=>a-b);
    const ambient=sorted[Math.floor((sorted.length-1)*.8)];
    return clamp(Math.ceil(ambient+10),15,95);
  }

  // Pure logic is also executable from Node for regression tests.
  if(typeof module==='object'&&module.exports){
    module.exports={createProgress,advanceProgress,relativeLevel,calibratedThreshold,normalizePrefs,meterState};
    return;
  }
  if(new URLSearchParams(location.search).has('share')) return;
  const $=id=>document.getElementById(id);
  const dialog=$('noiseMonitorDialog'),button=$('noiseMonitorBtn');
  const startButton=$('noiseMonitorStart'),calibrateButton=$('noiseMonitorCalibrate');
  const thresholdInput=$('noiseMonitorThreshold'),thresholdLabel=$('noiseMonitorThresholdValue');
  const intervalInput=$('noiseMonitorInterval');
  const startLabel=$('noiseMonitorStartLabel'),calibrateLabel=$('noiseMonitorCalibrateLabel');
  const meter=$('noiseMonitorMeter'),levelLabel=$('noiseMonitorLevel'),status=$('noiseMonitorState');
  const viewStatus=$('noiseMonitorViewStatus'),viewStop=$('noiseMonitorStopView');
  const inlineMeter=$('noiseMonitorInline'),viewMeter=$('noiseMonitorViewMeter'),warning=$('noiseMonitorWarning');
  const meters=[{element:meter,label:levelLabel},{element:inlineMeter,label:$('noiseMonitorInlineLevel')},{element:viewMeter,label:$('noiseMonitorViewLevel')}];
  const inlineGroup=$('noiseMonitorInlineGroup');
  const starCounters=[...document.querySelectorAll('[data-noise-stars]')];
  const starLayer=$('noiseMonitorStarLayer');
  // One quiet, sleepy face for both the falling reward and its counter icon.
  const sleepingStar='<svg viewBox="0 0 104 104" fill="none" aria-hidden="true" focusable="false">'+
    '<path d="M48 16Q51 9 55 16L66 37L89 41Q97 42 91 48L74 65L77 89Q78 97 71 93L51 82L30 93Q23 97 24 89L28 65L11 48Q5 42 13 41L37 37Z" fill="#ffdf82" stroke="#ba862f" stroke-width="2.5" stroke-linejoin="round"/>'+
    '<path d="M33 55Q38 61 44 55M58 55Q64 61 69 55" stroke="#78562f" stroke-width="3" stroke-linecap="round"/>'+
    '<ellipse cx="31" cy="65" rx="6" ry="3.5" fill="#efa38c" opacity=".65"/><ellipse cx="71" cy="65" rx="6" ry="3.5" fill="#efa38c" opacity=".65"/>'+
    '<path d="M47 68Q51 72 55 68" stroke="#78562f" stroke-width="2.5" stroke-linecap="round"/>'+
    '<path d="M77 23H85L77 32H85M89 8H98L89 18H98" stroke="#a9c9ee" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'+
    '</svg>';
  const awakenedStar=sleepingStar
    .replace('<path d="M33 55Q38 61 44 55M58 55Q64 61 69 55" stroke="#78562f" stroke-width="3" stroke-linecap="round"/>',
      '<path d="M31 46L42 42M60 42L71 46" stroke="#78562f" stroke-width="3" stroke-linecap="round"/>'+
      '<ellipse cx="38" cy="56" rx="5" ry="7" fill="#fffaf0"/><ellipse cx="65" cy="56" rx="5" ry="7" fill="#fffaf0"/>'+
      '<ellipse cx="38" cy="57" rx="2.8" ry="4.5" fill="#78562f"/><ellipse cx="65" cy="57" rx="2.8" ry="4.5" fill="#78562f"/>')
    .replace('<path d="M47 68Q51 72 55 68" stroke="#78562f" stroke-width="2.5" stroke-linecap="round"/>',
      '<ellipse cx="51" cy="71" rx="4" ry="5.5" fill="#a76542"/>')
    .replace('<path d="M77 23H85L77 32H85M89 8H98L89 18H98" stroke="#a9c9ee" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
      '<path d="M82 9L79 22M94 16L87 26M98 31L90 33" stroke="#f3ad65" stroke-width="3.5" stroke-linecap="round"/>');
  document.querySelectorAll('[data-noise-star-icon]').forEach(icon=>{icon.innerHTML=sleepingStar;});
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let stored={};
  try{stored=JSON.parse(localStorage.getItem(PREF_KEY)||'{}')||{};}catch(e){}
  let prefs=normalizePrefs(stored);
  let active=false,starting=false,requestId=0;
  let audio=null,stream=null,source=null,analyser=null,samples=null,timer=null;
  let currentScene='',actorCount=0,alphas=[],progress=createProgress(),liveLevel=null,lastSample=0;
  let paused=false,calibration=null,errorMessage='',notice='';
  const restingStars=[],leavingStars=new Set();
  let nextStarId=0;

  function persist(){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){}}
  function updateStars(){
    for(const counter of starCounters){
      const value=String(progress.stars);
      if(counter.querySelector('b').textContent!==value) counter.querySelector('b').textContent=value;
      const label='目前有 '+value+' 顆星星';
      if(counter.getAttribute('aria-label')!==label) counter.setAttribute('aria-label',label);
      counter.title=label;
    }
  }
  function layoutStars(){
    const width=starLayer.clientWidth,height=starLayer.clientHeight;
    if(!width||!height) return;
    const size=clamp(width*.065,54,80),step=size*.84;
    const viewing=document.body.classList.contains('window-view');
    const anchor=(viewing?viewStatus:inlineGroup).getBoundingClientRect();
    // Fill the strip beside the live volume display, from left to right.
    const startX=clamp(anchor.right+12,16,Math.max(16,width-size-16));
    const columns=Math.max(1,Math.floor((width-16-startX-size)/step)+1);
    const rows=Math.max(1,Math.ceil(restingStars.length/columns));
    const rowStep=Math.min(size*.65,height*.28/rows);
    const footer=document.querySelector('.status-footer')?.getBoundingClientRect();
    const normalY=footer&&footer.height>0?footer.top-size-12:height-size-70;
    const besideY=anchor.top+(anchor.height-size)/2;
    const firstY=clamp(viewing&&anchor.height>0?besideY:normalY,8,Math.max(8,height-size-(viewing?0:8)));
    restingStars.forEach((entry,index)=>{
      entry.y=Math.max(8,firstY-Math.floor(index/columns)*rowStep);
      entry.element.style.width=entry.element.style.height=size+'px';
      entry.element.style.left=(startX+(index%columns)*step)+'px';
      entry.element.style.top=entry.y+'px';
    });
  }
  function clearStars(){
    for(const entry of [...restingStars,...leavingStars]) entry.animation?.cancel();
    restingStars.length=0;leavingStars.clear();starLayer.replaceChildren();
  }
  function pauseStarAnimations(){
    for(const entry of [...restingStars,...leavingStars]){
      if(entry.animation){if(paused) entry.animation.pause();else entry.animation.play();}
    }
  }
  function dropStar(){
    const star=document.createElement('span');
    star.className='noise-reward-star';star.innerHTML=sleepingStar;
    star.dataset.state='falling';star.dataset.starId=String(++nextStarId);
    const entry={element:star,animation:null,y:0};
    restingStars.push(entry);
    starLayer.append(star);
    layoutStars();
    if(reducedMotion.matches){star.dataset.state='grounded';return;}
    const start=-(entry.y+100),sway=28+Math.random()*20;
    const fall=star.animate([
      {transform:`translate(-${sway}px,${start}px) rotate(-10deg)`,opacity:0},
      {transform:`translate(${sway}px,${start*.72}px) rotate(9deg)`,opacity:1,offset:.28},
      {transform:`translate(-${sway*.65}px,${start*.4}px) rotate(-8deg)`,opacity:1,offset:.58},
      {transform:`translate(${sway*.4}px,${start*.14}px) rotate(6deg)`,opacity:1,offset:.82},
      {transform:'translate(0,0) rotate(0deg)',opacity:1}
    ],{duration:16000,easing:'ease-in-out',fill:'both'});
    entry.animation=fall;
    fall.onfinish=()=>{
      if(entry.animation!==fall||star.dataset.state!=='falling') return;
      star.dataset.state='grounded';fall.cancel();entry.animation=null;
    };
  }
  function wakeLatestStar(){
    const entry=restingStars.pop();
    if(!entry) return;
    const star=entry.element,position=star.getBoundingClientRect();
    entry.animation?.cancel();entry.animation=null;
    // Even a star caught just as it enters must visibly wake before leaving.
    const top=clamp(position.top,24,Math.max(24,starLayer.clientHeight-position.height-20));
    star.style.left=clamp(position.left,8,Math.max(8,starLayer.clientWidth-position.width-8))+'px';
    star.style.top=top+'px';
    star.innerHTML=awakenedStar;star.dataset.state='awakened';
    leavingStars.add(entry);
    const rise=-(top+120);
    const frames=reducedMotion.matches?[{opacity:1},{opacity:0}]:[
      {transform:'translate(0,0) rotate(0deg)',opacity:1},
      {transform:'translate(-7px,-4px) rotate(-12deg)',opacity:1,offset:.04},
      {transform:'translate(7px,-4px) rotate(12deg)',opacity:1,offset:.08},
      {transform:'translate(0,-8px) rotate(0deg)',opacity:1,offset:.18},
      {transform:`translate(-20px,${rise*.45}px) rotate(-6deg)`,opacity:1,offset:.65},
      {transform:`translate(16px,${rise}px) rotate(8deg)`,opacity:0}
    ];
    entry.animation=star.animate(frames,{duration:reducedMotion.matches?1000:STAR_RETURN_SECONDS*1000,easing:'ease-in',fill:'both'});
    entry.animation.onfinish=()=>{star.remove();leavingStars.delete(entry);entry.animation=null;};
    layoutStars();
  }
  function setStatus(message,kind=''){
    if(status.textContent!==message) status.textContent=message;
    if(status.dataset.kind!==kind) status.dataset.kind=kind;
  }
  function updateMeter(level){
    const available=Number.isFinite(level),value=available?Math.round(clamp(level,0,100)):0;
    const state=meterState(level,prefs.threshold);
    const description={idle:'尚未量測',quiet:'安靜',near:'接近音量上限',loud:'超過音量上限'}[state];
    for(const {element,label} of meters){
      element.style.setProperty('--monitor-level',value+'%');
      element.style.setProperty('--monitor-threshold',prefs.threshold+'%');
      element.dataset.levelState=state;
      element.setAttribute('aria-valuenow',String(value));
      element.setAttribute('aria-valuetext',available?value+'，'+description:description);
      const text=available?String(value):'—';
      if(label.textContent!==text) label.textContent=text;
    }
  }
  function updateWarning(){
    const hasSignal=active&&!paused&&!calibration&&Number.isFinite(liveLevel)&&audio?.state==='running'
      &&stream?.getAudioTracks().some(track=>track.enabled&&!track.muted&&track.readyState==='live');
    const show=!!hasSignal&&progress.phase==='loud';
    const message=progress.lastLoss==='star'?'太大聲了，星星被驚醒了！':'太大聲了，大家都被嚇跑了！';
    if(warning.textContent!==message) warning.textContent=message;
    if(warning.hidden===show) warning.hidden=!show;
  }
  function updateControls(){
    thresholdInput.value=String(prefs.threshold);
    thresholdLabel.textContent=String(prefs.threshold);
    updateMeter(liveLevel);
    intervalInput.value=String(prefs.interval);
    button.setAttribute('aria-pressed',String(active));
    button.title=active?'音量監控中，點此調整或停止':'設定教室音量監控';
    inlineGroup.hidden=!active;viewStatus.hidden=!active;viewStop.hidden=!active;
    updateStars();
    document.body.classList.toggle('noise-monitoring',active);
    startLabel.textContent=starting?'取消啟動':active?'停止監控':'啟動監控';
    startButton.dataset.active=String(active||starting);
    startButton.disabled=!AudioContextClass||!navigator.mediaDevices?.getUserMedia;
    calibrateButton.disabled=!active||!!calibration||paused;
    thresholdInput.disabled=!!calibration;
    calibrateLabel.textContent=calibration?'校準中…':'校準音量';
  }
  function updateStatus(){
    updateWarning();
    if(errorMessage) return setStatus(errorMessage,'error');
    if(!AudioContextClass||!navigator.mediaDevices?.getUserMedia) return setStatus('麥克風不支援，請使用 HTTPS 網站。','error');
    if(starting) return setStatus('請允許麥克風權限');
    if(!active) return setStatus('未啟動','idle');
    if(paused) return setStatus('已暫停','idle');
    if(audio?.state!=='running'||stream?.getAudioTracks().every(track=>track.muted||track.readyState!=='live')) return setStatus('麥克風暫無訊號','error');
    if(calibration) return setStatus('請保持安靜 '+Math.max(1,Math.ceil(4-calibration.elapsed))+' 秒','idle');
    if(progress.phase==='loud') return setStatus('音量超標','loud');
    if(notice) return setStatus(notice,'quiet');
    if(progress.visible>=actorCount&&actorCount>0) return setStatus('角色全數出現・再安靜 '+Math.max(1,Math.ceil(STAR_INTERVAL_SECONDS-progress.starTime))+' 秒獲得 ★','quiet');
    return setStatus('監控中','quiet');
  }
  function sceneState(scene,count){
    const size=Math.max(0,count|0);
    if(currentScene===scene&&actorCount===size) return;
    currentScene=scene;actorCount=size;alphas=Array(size).fill(0);progress=createProgress(0,progress.stars,progress.starFlightTime);
  }
  function visibility(scene,count){
    if(!active) return null;
    sceneState(scene,count);
    return alphas;
  }
  function updateFades(dt){
    for(let i=0;i<alphas.length;i++){
      const target=i<progress.visible?1:0;
      const step=reducedMotion.matches||target===0?1:dt/1.5;
      alphas[i]=target>alphas[i]?Math.min(target,alphas[i]+step):Math.max(target,alphas[i]-step);
    }
  }
  // The animation renderer reads this object, not any raw sound data.
  window.CSES_NOISE_MONITOR=Object.freeze({get active(){return active;},visibility});

  function stopTracks(media){media?.getTracks().forEach(track=>{try{track.stop();}catch(e){}});}
  function stop(message=''){
    ++requestId;starting=false;active=false;paused=false;
    clearInterval(timer);timer=null;
    const oldAudio=audio,oldStream=stream,oldSource=source,oldAnalyser=analyser;
    audio=stream=source=analyser=samples=null;
    try{oldSource?.disconnect();oldAnalyser?.disconnect();}catch(e){}
    stopTracks(oldStream);
    if(oldAudio&&oldAudio.state!=='closed') oldAudio.close().catch(()=>{});
    calibration=null;liveLevel=null;lastSample=0;notice='';errorMessage=message;
    currentScene='';actorCount=0;alphas=[];progress=createProgress();
    clearStars();
    updateMeter(null);updateControls();updateStatus();
    window.dispatchEvent(new Event('noise-monitor-mode'));
  }

  function isPaused(){return document.hidden||document.body.classList.contains('copy-mode');}
  function syncSuspension(){
    if(!active) return;
    const next=isPaused();
    if(paused===next) return;
    paused=next;
    stream?.getAudioTracks().forEach(track=>{track.enabled=!paused;});
    // Do not count any hidden time, or let the previous noisy sample leak into re-entry.
    lastSample=0;liveLevel=null;
    progress.overLimit=false;progress.recoveryTime=progress.hideTime=0;
    progress.starTime=0;pauseStarAnimations();
    if(paused) updateMeter(null);
    else if(audio?.state==='suspended') audio.resume().catch(()=>{});
    updateControls();updateStatus();
  }

  function tick(){
    if(!active||!analyser||!samples) return;
    syncSuspension();
    const now=performance.now();
    const dt=lastSample?clamp((now-lastSample)/1000,0,.25):0;
    lastSample=now;
    if(paused||audio?.state!=='running'||stream?.getAudioTracks().every(track=>track.muted||track.readyState!=='live')){
      progress.starTime=0;lastSample=0;
      liveLevel=null;updateMeter(null);updateStatus();return;
    }
    analyser.getFloatTimeDomainData(samples);
    const level=relativeLevel(samples);
    // Compare the latest 100 ms sample directly, so no smoothing delays the loss.
    liveLevel=level;
    updateMeter(liveLevel);
    const scene=document.body.dataset.scene;
    sceneState(scene,window.CSES_SCENE_ANIMALS?.count(scene)||0);
    if(calibration){
      calibration.elapsed+=dt;
      calibration.levels.push(liveLevel);
      if(calibration.elapsed>=4){
        prefs.threshold=calibratedThreshold(calibration.levels);
        calibration=null;progress=createProgress(progress.visible,progress.stars,progress.starFlightTime);
        persist();updateControls();notice='校準完成';
        noticeUntil=now+3600;
      }
    }else{
      const previousStars=progress.stars;
      advanceProgress(progress,liveLevel,dt,prefs,actorCount);
      if(progress.stars>previousStars){updateStars();dropStar();}
      else if(progress.stars<previousStars){updateStars();wakeLatestStar();}
    }
    if(notice&&now>=noticeUntil) notice='';
    updateFades(dt);updateStatus();
    window.dispatchEvent(new Event('noise-monitor-render'));
  }
  let noticeUntil=0;

  async function start(){
    if(active||starting||!AudioContextClass||!navigator.mediaDevices?.getUserMedia) return;
    const id=++requestId;
    starting=true;errorMessage='';notice='';updateControls();updateStatus();
    let candidateAudio=null,acquired=null;
    try{
      // Create/resume in the teacher's button gesture. There is no connection
      // to the audio destination and no MediaRecorder, persistence or upload.
      candidateAudio=new AudioContextClass();
      audio=candidateAudio;
      const resumed=candidateAudio.resume().catch(()=>{});
      acquired=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false},video:false});
      if(id!==requestId){stopTracks(acquired);return;}
      stream=acquired;
      await resumed;
      if(id!==requestId){stopTracks(acquired);return;}
      if(candidateAudio.state!=='running') throw new Error('AudioContext not running');
      source=candidateAudio.createMediaStreamSource(acquired);
      analyser=candidateAudio.createAnalyser();analyser.fftSize=2048;
      source.connect(analyser);samples=new Float32Array(analyser.fftSize);
      acquired.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{
        if(id===requestId&&active) stop('麥克風連線已中斷，請重新啟動。');
      },{once:true}));
      starting=false;active=true;paused=false;
      currentScene='';actorCount=0;alphas=[];progress=createProgress();
      lastSample=0;liveLevel=null;
      updateControls();syncSuspension();updateStatus();
      window.dispatchEvent(new Event('noise-monitor-mode'));
      timer=setInterval(tick,SAMPLE_MS);tick();
    }catch(err){
      stopTracks(acquired);
      if(id!==requestId) return;
      let message='無法啟動麥克風，請檢查裝置後再試一次。';
      if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(err?.name))
        message='尚未取得麥克風權限。請在瀏覽器網站設定允許麥克風後，再按啟動。';
      else if(['NotFoundError','DevicesNotFoundError'].includes(err?.name))
        message='找不到麥克風，請確認裝置已連接。';
      else if(err?.name==='NotReadableError') message='無法讀取麥克風，可能正被其他程式使用。';
      stop(message);
    }
  }

  function open(){updateControls();updateStatus();if(!dialog.open) dialog.showModal();}
  button.addEventListener('click',open);
  startButton.addEventListener('click',()=>{if(active||starting) stop();else start();});
  viewStop.addEventListener('click',()=>stop());
  thresholdInput.addEventListener('input',()=>{
    prefs.threshold=Number(thresholdInput.value);
    if(Number.isFinite(liveLevel)&&liveLevel<=prefs.threshold) progress.overLimit=false;
    persist();updateControls();updateStatus();
  });
  intervalInput.addEventListener('change',()=>{prefs.interval=Number(intervalInput.value);persist();updateControls();});
  calibrateButton.addEventListener('click',()=>{
    if(!active||calibration||paused) return;
    progress.starTime=0;
    calibration={elapsed:0,levels:[]};notice='';updateControls();updateStatus();
  });
  document.addEventListener('visibilitychange',syncSuspension);
  window.addEventListener('resize',layoutStars);
  reducedMotion.addEventListener?.('change',()=>{
    for(const entry of restingStars){
      if(entry.animation){entry.animation.cancel();entry.animation=null;entry.element.dataset.state='grounded';}
    }
  });
  let copying=document.body.classList.contains('copy-mode');
  new MutationObserver(()=>{
    const next=document.body.classList.contains('copy-mode');
    if(next!==copying){copying=next;syncSuspension();}
    layoutStars();
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('pagehide',()=>{if(active||starting) stop();});
  updateControls();updateStatus();updateMeter(null);
})();
