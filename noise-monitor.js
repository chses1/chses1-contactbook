(() => {
  'use strict';
  const FIRST_REVEAL_SECONDS=10;
  const HIDE_INTERVAL_SECONDS=4;
  const RECOVERY_SECONDS=1.8;
  const SAMPLE_MS=100;
  const PREF_KEY='cses-classroom-noise-monitor-v1';
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
  const DEFAULTS=Object.freeze({threshold:50,interval:30,behavior:'hide'});

  function normalizePrefs(raw={}){
    return {
      threshold:clamp(Math.round(finite(raw.threshold,DEFAULTS.threshold)),15,95),
      interval:[15,30,60,120,300].includes(raw.interval)?raw.interval:DEFAULTS.interval,
      behavior:raw.behavior==='pause'?'pause':'hide'
    };
  }

  // Separate the classroom state machine from the microphone and drawing.
  // It is driven only by measured relative levels and visible elapsed time.
  function createProgress(visible=0){
    return {visible,phase:'waiting',quietTime:0,overTime:0,highTime:0,recoveryTime:0,hideTime:0};
  }
  function advanceProgress(state,level,seconds,prefs,count){
    const dt=clamp(finite(seconds,0),0,.25);
    const threshold=prefs.threshold;
    state.visible=clamp(state.visible,0,count);
    if(!dt||!count) return state;
    if(level>threshold){
      state.overTime+=dt;
      state.highTime=level>threshold+18?state.highTime+dt:0;
      state.recoveryTime=0;
      if(state.phase!=='loud'&&(state.overTime>=3||state.highTime>=1.4)){
        state.phase='loud';
        if(prefs.behavior==='hide'){
          state.quietTime=0;
          if(state.visible>0) state.visible--;
        }
        state.hideTime=0;
      }else if(state.phase==='loud'&&prefs.behavior==='hide'&&state.visible>0){
        state.hideTime+=dt;
        if(state.hideTime>=HIDE_INTERVAL_SECONDS){
          state.visible--;
          state.hideTime-=HIDE_INTERVAL_SECONDS;
        }
      }
      // Ordinary brief noises pause the buildup without erasing it.
      return state;
    }

    state.overTime=0;
    state.highTime=0;
    if(state.phase==='loud'){
      // A small buffer prevents flicker, and only sustained quiet ends a loud period.
      state.recoveryTime=level<=Math.max(0,threshold-3)?state.recoveryTime+dt:0;
      if(state.recoveryTime<RECOVERY_SECONDS) return state;
      state.recoveryTime=0;
      state.hideTime=0;
      if(prefs.behavior==='hide') state.quietTime=0;
    }
    state.phase='quiet';
    if(state.visible<count){
      state.quietTime+=dt;
      const required=state.visible===0?FIRST_REVEAL_SECONDS:prefs.interval;
      if(state.quietTime+1e-8>=required){
        state.visible++;
        state.quietTime=0;
      }
    }else state.quietTime=0;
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
  function calibratedThreshold(levels){
    if(!levels.length) return DEFAULTS.threshold;
    const sorted=[...levels].sort((a,b)=>a-b);
    const ambient=sorted[Math.floor((sorted.length-1)*.8)];
    return clamp(Math.ceil(ambient+10),15,95);
  }

  // Pure logic is also executable from Node for regression tests.
  if(typeof module==='object'&&module.exports){
    module.exports={createProgress,advanceProgress,relativeLevel,calibratedThreshold,normalizePrefs};
    return;
  }
  if(new URLSearchParams(location.search).has('share')) return;
  const $=id=>document.getElementById(id);
  const dialog=$('noiseMonitorDialog'),button=$('noiseMonitorBtn');
  const startButton=$('noiseMonitorStart'),calibrateButton=$('noiseMonitorCalibrate');
  const thresholdInput=$('noiseMonitorThreshold'),thresholdLabel=$('noiseMonitorThresholdValue');
  const intervalInput=$('noiseMonitorInterval'),behaviorInput=$('noiseMonitorBehavior');
  const meter=$('noiseMonitorMeter'),levelLabel=$('noiseMonitorLevel'),status=$('noiseMonitorState');
  const viewStatus=$('noiseMonitorViewStatus'),viewStop=$('noiseMonitorStopView');
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let stored={};
  try{stored=JSON.parse(localStorage.getItem(PREF_KEY)||'{}')||{};}catch(e){}
  let prefs=normalizePrefs(stored);
  let active=false,starting=false,requestId=0;
  let audio=null,stream=null,source=null,analyser=null,samples=null,timer=null;
  let currentScene='',actorCount=0,alphas=[],progress=createProgress(),smoothLevel=null,lastSample=0;
  let paused=false,calibration=null,errorMessage='',notice='';

  function persist(){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){}}
  function setStatus(message,kind=''){
    if(status.textContent!==message) status.textContent=message;
    if(status.dataset.kind!==kind) status.dataset.kind=kind;
  }
  function updateMeter(level){
    const available=Number.isFinite(level),value=available?Math.round(level):0;
    meter.style.setProperty('--monitor-level',value+'%');
    meter.setAttribute('aria-valuenow',String(value));
    meter.setAttribute('aria-valuetext',available?String(value):'尚未量測');
    levelLabel.textContent=available?String(value):'—';
  }
  function updateControls(){
    thresholdInput.value=String(prefs.threshold);
    thresholdLabel.textContent=String(prefs.threshold);
    meter.style.setProperty('--monitor-threshold',prefs.threshold+'%');
    intervalInput.value=String(prefs.interval);
    behaviorInput.value=prefs.behavior;
    button.setAttribute('aria-pressed',String(active));
    button.title=active?'音量監控中，點此調整或停止':'設定教室音量監控';
    viewStatus.hidden=!active;viewStop.hidden=!active;
    startButton.textContent=starting?'取消啟動':active?'停止音量監控':'啟動音量監控';
    startButton.dataset.active=String(active||starting);
    startButton.disabled=!AudioContextClass||!navigator.mediaDevices?.getUserMedia;
    calibrateButton.disabled=!active||!!calibration||paused;
    thresholdInput.disabled=!!calibration;
    calibrateButton.textContent=calibration?'正在校準，請保持安靜…':'校準教室的安靜音量（4 秒）';
  }
  function updateStatus(){
    if(errorMessage) return setStatus(errorMessage,'error');
    if(!AudioContextClass||!navigator.mediaDevices?.getUserMedia) return setStatus('此瀏覽器或連線方式不支援麥克風，請使用 HTTPS 的最新版 Chrome、Edge 或 Safari。','error');
    if(starting) return setStatus('請在瀏覽器允許使用麥克風。');
    if(!active) return setStatus('尚未開始監控；第一個角色會在安靜約 10 秒後出現。');
    if(paused) return setStatus('背景目前暫停顯示，暫停量測與角色進度。');
    if(audio?.state!=='running'||stream?.getAudioTracks().every(track=>track.muted||track.readyState!=='live')) return setStatus('暫時讀不到麥克風，請確認裝置沒有靜音。');
    if(calibration) return setStatus('校準中，請保持安靜約 '+Math.max(1,Math.ceil(4-calibration.elapsed))+' 秒。');
    if(notice) return setStatus(notice);
    if(progress.phase==='loud') return setStatus(prefs.behavior==='hide'?'音量持續超過目標，小動物正在躲起來。':'音量持續超過目標，暫停新角色出現。');
    if(progress.visible>=actorCount&&actorCount>0) return setStatus('動物都出來了，繼續保持安靜！');
    return setStatus('教室保持安靜時，角色會逐一出現。');
  }
  function sceneState(scene,count){
    const size=Math.max(0,count|0);
    if(currentScene===scene&&actorCount===size) return;
    currentScene=scene;actorCount=size;alphas=Array(size).fill(0);progress=createProgress();
  }
  function visibility(scene,count){
    if(!active) return null;
    sceneState(scene,count);
    return alphas;
  }
  function updateFades(dt){
    for(let i=0;i<alphas.length;i++){
      const target=i<progress.visible?1:0;
      const step=reducedMotion.matches?1:dt/(target===1?1.5:1.0);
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
    calibration=null;smoothLevel=null;lastSample=0;notice='';errorMessage=message;
    currentScene='';actorCount=0;alphas=[];progress=createProgress();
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
    lastSample=0;smoothLevel=null;
    progress.overTime=progress.highTime=progress.recoveryTime=0;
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
      smoothLevel=null;updateMeter(null);updateStatus();return;
    }
    analyser.getFloatTimeDomainData(samples);
    const level=relativeLevel(samples);
    smoothLevel=smoothLevel===null?level:smoothLevel+(level-smoothLevel)*.42;
    updateMeter(smoothLevel);
    const scene=document.body.dataset.scene;
    sceneState(scene,window.CSES_SCENE_ANIMALS?.count(scene)||0);
    if(calibration){
      calibration.elapsed+=dt;
      calibration.levels.push(smoothLevel);
      if(calibration.elapsed>=4){
        prefs.threshold=calibratedThreshold(calibration.levels);
        calibration=null;progress=createProgress(progress.visible);
        persist();updateControls();notice='校準完成，已調整允許音量；仍可手動微調。';
        noticeUntil=now+3600;
      }
    }else{
      advanceProgress(progress,smoothLevel,dt,prefs,actorCount);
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
      lastSample=0;smoothLevel=null;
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
    progress.overTime=progress.highTime=progress.recoveryTime=0;
    persist();updateControls();updateStatus();
  });
  intervalInput.addEventListener('change',()=>{prefs.interval=Number(intervalInput.value);persist();updateControls();});
  behaviorInput.addEventListener('change',()=>{prefs.behavior=behaviorInput.value==='pause'?'pause':'hide';progress.hideTime=0;persist();updateControls();updateStatus();});
  calibrateButton.addEventListener('click',()=>{
    if(!active||calibration||paused) return;
    calibration={elapsed:0,levels:[]};notice='';updateControls();updateStatus();
  });
  document.addEventListener('visibilitychange',syncSuspension);
  let copying=document.body.classList.contains('copy-mode');
  new MutationObserver(()=>{
    const next=document.body.classList.contains('copy-mode');
    if(next!==copying){copying=next;syncSuspension();}
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('pagehide',()=>{if(active||starting) stop();});
  updateControls();updateStatus();updateMeter(null);
})();
