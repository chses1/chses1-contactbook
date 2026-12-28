(() => {
  'use strict';
  // Classroom ambience stays on this device and is never included in parent shares.
  if(new URLSearchParams(location.search).has('share')) return;
  const $=id=>document.getElementById(id);
  const canvas=$('natureCanvas'), ctx=canvas.getContext('2d');
  const dialog=$('atmosphereDialog');
  const storageKey='cses-classroom-atmosphere-v1';
  // All nine tracks are the supplied full-length, local MP3 recordings.
  const soundTracks={
    morning:{name:'晨光靜讀',file:'Light_Through_the_Pane.mp3'},
    guitar:{name:'吉他輕語',file:'Across_the_Wooden_Floor.mp3'},
    crystal:{name:'水晶靜心',file:'Glass_and_Breath.mp3'},
    spring:{name:'春日花語',file:'Petals_at_Daybreak.mp3'},
    summer:{name:'夏日微光',file:'Sun_Kissed_Pages.mp3'},
    autumn:{name:'秋日暖弦',file:'Between_the_Leaf_and_Page.mp3'},
    winter:{name:'冬日飄雪',file:'Snow_on_the_Sill.mp3'},
    coffee:{name:'咖啡時光',file:'Before_the_Rush.mp3'},
    rain:{name:'雨天即景',file:'Between_Rain_and_Glass.mp3'}
  };
  const soundNames=Object.fromEntries(Object.entries(soundTracks).map(([key,track])=>[key,track.name]));
  const oldSoundKeys={ensemble:'guitar',clouds:'guitar',flute:'guitar',garden:'spring',teahouse:'coffee',storybook:'morning'};
  const scenicThemes=['nature','ocean','forest','tides','christmas','snoopy','maruko','universe'];
  const sceneInterval=5*60*1000;
  let sceneTimer=null, sceneRemaining=sceneInterval, sceneStarted=0;
  const shuffleBags={scene:[],sound:[]};
  // Each shuffled bag visits every choice before refilling, without immediate repeats.
  function nextRandom(group,choices,current){
    let bag=shuffleBags[group];
    if(!bag.length){
      bag=[...choices];
      for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
      if(bag[bag.length-1]===current) [bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];
      shuffleBags[group]=bag;
    }
    if(bag[bag.length-1]===current){
      const other=bag.findIndex(value=>value!==current);
      if(other>=0) [bag[other],bag[bag.length-1]]=[bag[bag.length-1],bag[other]];
      else {bag.pop();return nextRandom(group,choices,current);}
    }
    return bag.pop();
  }
  let stored={};
  try{ stored=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}; }catch(e){}
  const prefs={
    scene:stored.scene==='classic'?'universe':scenicThemes.includes(stored.scene)?stored.scene:'nature',
    randomScene:stored.randomScene===true,
    randomMusic:stored.randomMusic===true,
    sound:Object.hasOwn(soundTracks,stored.sound)?stored.sound:(Object.hasOwn(oldSoundKeys,stored.sound)?oldSoundKeys[stored.sound]:'morning'),
    volume:Number.isFinite(stored.volume)?Math.max(0,Math.min(100,stored.volume)):20,
    opacity:Number.isFinite(stored.opacity)?Math.max(40,Math.min(95,stored.opacity)):65
  };
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let width=0, height=0, frame=0, lastTime=0, elapsed=0;
  const media=$('ambientAudio');
  const musicSupported=!!media?.canPlayType('audio/mpeg');
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  let audioContext=null,master=null,mediaSource=null,webAudioUnavailable=false;
  let active=false,busy=false,playGeneration=0,playError='';


  function persist(){ try{localStorage.setItem(storageKey,JSON.stringify(prefs));}catch(e){} }
  function soundPlaying(){return active&&!media.paused&&!media.ended&&!busy;}
  function monitoring(){return window.CSES_NOISE_MONITOR?.active===true;}
  // All eight themes now have their own individually monitored cast.
  function effectiveScene(){return prefs.scene;}
  function renderControls(){
    const scene=effectiveScene();
    document.body.dataset.scene=scene;
    window.CSES_SCENE_ANIMALS?.preload(scene);
    document.body.dataset.scenic='true';
    document.body.style.setProperty('--scene-opacity',prefs.opacity/100);
    document.body.style.setProperty('--scene-card-opacity',Math.max(.2,prefs.opacity/100-.30));
    document.querySelectorAll('button[data-scene]').forEach(btn=>{
      btn.setAttribute('aria-pressed',String(btn.dataset.scene===scene));
    });
    document.querySelectorAll('[data-sound]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.sound===prefs.sound)));
    $('ambientVolume').value=prefs.volume;
    $('ambientVolumeLabel').textContent=prefs.volume+'%';
    $('sceneOpacity').value=prefs.opacity;
    $('sceneOpacityLabel').textContent=prefs.opacity+'%';
    $('sceneRandom').checked=prefs.randomScene;
    $('musicRandom').checked=prefs.randomMusic;
    const playing=soundPlaying();
    const label=active?'停止':'播放';
    const playButton=$('ambientPlayBtn'),quickButton=$('ambientQuickBtn');
    $('ambientPlayLabel').textContent=label;
    const action=active?'停止音樂':'播放'+soundNames[prefs.sound];
    playButton.setAttribute('aria-label',action);playButton.title=action;
    quickButton.textContent=active?'Ⅱ 停止音樂':`▶ 播放${soundNames[prefs.sound]}`;
    [playButton,quickButton].forEach(btn=>{
      btn.setAttribute('aria-pressed',String(active));
      btn.disabled=!musicSupported;
    });
    if(!musicSupported) setAmbientStatus('不支援音樂','error');
    else if(playError) setAmbientStatus(playError,'error');
    else if(busy) setAmbientStatus('載入中','idle');
    else if(playing) setAmbientStatus(prefs.volume===0?'播放中・靜音':'播放中','playing');
    else if(active) setAmbientStatus('已暫停','idle');
    else setAmbientStatus('未播放','idle');
  }

  function setAmbientStatus(message,kind){
    const status=$('ambientStatus');
    if(status.textContent!==message) status.textContent=message;
    if(status.dataset.kind!==kind) status.dataset.kind=kind;
  }

  function oval(x,y,rx,ry,color,angle=0){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
  }
  function stroke(points,color,lineWidth=2){
    ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.stroke();
  }
  function lightRays(color){
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<4;i++){
      const x=width*(.63+i*.09)+Math.sin(elapsed*.12+i)*width*.025;
      const beam=ctx.createLinearGradient(x,0,x-width*.25,height);
      beam.addColorStop(0,color);beam.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+width*.018,0);
      ctx.lineTo(x-width*.16,height);ctx.lineTo(x-width*.36,height);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  function drawOcean(){
    lightRays('rgba(192,241,236,.11)');
    ctx.strokeStyle='rgba(212,250,255,.35)';ctx.lineWidth=1;
    for(let i=0;i<17;i++){
      const x=width*((i*.173+Math.sin(elapsed*.12+i)*.012)%1);
      const y=height*(1-(i*.143+elapsed*.012)%1);
      ctx.beginPath();ctx.arc(x,y,1.5+i%4,0,Math.PI*2);ctx.stroke();
    }
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<5;i++){
      ctx.strokeStyle='rgba(191,248,244,.12)';ctx.lineWidth=2;ctx.beginPath();
      for(let x=0;x<=width;x+=16){
        const y=height*(.8+i*.045)+Math.sin(x/width*16+elapsed*.32+i)*12;
        if(x===0) ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawForest(){
    lightRays('rgba(249,243,185,.09)');
    // Overlapping fog volumes drift at different speeds to suggest depth.
    for(let layer=0;layer<3;layer++){
      const y=height*(.43+layer*.17), drift=Math.sin(elapsed*(.06+layer*.025)+layer)*width*.17;
      const mist=ctx.createRadialGradient(width*.5+drift,y,2,width*.5+drift,y,width*.62);
      mist.addColorStop(0,`rgba(223,245,234,${.10+layer*.025})`);mist.addColorStop(1,'rgba(227,246,236,0)');
      ctx.fillStyle=mist;ctx.fillRect(0,0,width,height);
    }
    for(let i=0;i<24;i++){
      const x=width*((i*.157+elapsed*.002*(1+i%3))%1);
      const y=height*(.26+(i*.137)% .67)+Math.sin(elapsed*.2+i)*10;
      oval(x,y,1+i%2,1+i%2,'rgba(255,237,173,.48)');
    }
  }
  function drawTides(){
    const swell=Math.sin(elapsed*.18)*height*.018;
    for(let wave=0;wave<4;wave++){
      ctx.beginPath();
      for(let x=-20;x<=width+20;x+=12){
        const y=height*(.90-.54*x/width)-wave*height*.029+swell+Math.sin(x/width*13+elapsed*.27+wave*.7)*height*.01;
        if(x===-20) ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=`rgba(255,255,255,${.30-wave*.055})`;ctx.lineWidth=wave===0?3:1.5;ctx.stroke();
    }
    for(let i=0;i<46;i++){
      const progress=(i*.173+elapsed*.0015)%1;
      const x=width*progress;
      const y=height*(.90-.54*progress)+swell+Math.sin(progress*13+elapsed*.27)*height*.01-(i%4)*4;
      oval(x,y,1.5+i%3,1,'rgba(255,255,255,.29)');
    }
    for(let i=0;i<9;i++){
      const x=(i*.173*width+elapsed*2)%width;
      const y=height*(.19+i*.035)+Math.sin(elapsed*.18+i)*3;
      oval(x,y,12+i%3*6,.8,'rgba(255,252,218,.20)');
    }
  }
  function drawGarden(){
    ctx.save();ctx.translate(width,0);ctx.scale(-1,1);lightRays('rgba(255,239,192,.07)');ctx.restore();
    for(let i=0;i<15;i++){
      const x=((i*.193*width+elapsed*(5+i%4))%(width+60))-30;
      const y=((i*.149*height+elapsed*(3+i%3))%(height+60))-30;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(elapsed*.35+i)+i);
      oval(0,0,4+i%3,2.5,i%3?'rgba(242,173,192,.64)':'rgba(255,239,189,.75)');ctx.restore();
    }
  }
  function drawChristmas(){
    // Slow snow accompanies the warm lights in the illustrated backdrop.
    for(let i=0;i<38;i++){
      const x=(width*(i*.173%1)+Math.sin(elapsed*.16+i)*15+width)%width;
      const y=(height*(i*.137%1)+elapsed*(5+i%4))%(height+20)-10;
      oval(x,y,1+i%3*.6,1+i%3*.6,'rgba(255,255,255,.65)');
    }
    window.CSES_SCENE_ANIMALS?.draw(ctx,'christmas',width,height,elapsed);
  }
  function drawSnoopy(){
    // A light breeze carries tiny petals across the quiet neighborhood.
    for(let i=0;i<12;i++){
      const x=(width*(i*.193%1)+elapsed*(5+i%3))%(width+30)-15;
      const y=height*(.13+(i*.137)%.74)+Math.sin(elapsed*.4+i)*12;
      oval(x,y,3+i%2,1.8,'rgba(255,249,214,.65)',Math.sin(elapsed*.3+i));
    }
  }
  function drawMaruko(){
    // Separate blossoms drift over the artwork while the five friends stroll.
    for(let i=0;i<18;i++){
      const x=(width*(i*.193%1)+elapsed*(7+i%4))%(width+40)-20;
      const y=(height*(i*.137%1)+elapsed*(4+i%3))%(height+30)-15;
      const sway=Math.sin(elapsed*.55+i);
      oval(x+sway*14,y,3+i%3,1.8,'rgba(255,182,202,.78)',sway+i);
    }
  }
  // Occasional, separate meteors travel diagonally down the sky. They are
  // ambient particles, never counted as the six planets in volume monitoring.
  let meteors=[],nextMeteorAt=0,lastMeteorDraw=-Infinity;
  function drawUniverse(){
    if(reducedMotion.matches) return;
    if(elapsed-lastMeteorDraw>1){
      meteors=[];
      nextMeteorAt=elapsed+.7+Math.random()*1.6;
    }
    lastMeteorDraw=elapsed;
    if(elapsed>=nextMeteorAt){
      const direction=Math.random()<.78?-1:1;
      meteors.push({
        start:elapsed,duration:1.75+Math.random()*1.2,
        x:direction<0?.38+Math.random()*.7:-.08+Math.random()*.62,
        y:-.13+Math.random()*.36,
        dx:direction*(.28+Math.random()*.32),dy:.47+Math.random()*.35,
        length:.10+Math.random()*.09,size:1.2+Math.random()*1.4
      });
      nextMeteorAt=elapsed+2.6+Math.random()*4.8;
    }
    meteors=meteors.filter(m=>elapsed-m.start<m.duration);
    for(const m of meteors){
      const p=(elapsed-m.start)/m.duration;
      const x=(m.x+m.dx*p)*width,y=(m.y+m.dy*p)*height;
      const vx=m.dx*width,vy=m.dy*height,travel=Math.hypot(vx,vy);
      if(!travel) continue;
      const tail=Math.min(width,height)*m.length,tx=x-vx/travel*tail,ty=y-vy/travel*tail;
      const fade=Math.max(0,Math.min(1,p*7,(1-p)*5));
      ctx.save();
      ctx.globalAlpha=fade;ctx.globalCompositeOperation='screen';
      const trail=ctx.createLinearGradient(tx,ty,x,y);
      trail.addColorStop(0,'rgba(119,158,255,0)');
      trail.addColorStop(.58,'rgba(141,186,255,.29)');
      trail.addColorStop(.90,'rgba(194,225,255,.87)');
      trail.addColorStop(1,'rgba(255,255,248,1)');
      ctx.shadowColor='rgba(125,180,255,.68)';ctx.shadowBlur=7;
      ctx.strokeStyle=trail;ctx.lineWidth=m.size;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
      oval(x,y,m.size*.78,m.size*.78,'rgba(255,255,251,.98)');
      ctx.restore();
    }
  }
  function draw(){
    if(!ctx) return;
    ctx.clearRect(0,0,width,height);
    const scene=effectiveScene();
    if(scene==='nature') drawGarden();
    else if(scene==='ocean') drawOcean();
    else if(scene==='forest') drawForest();
    else if(scene==='tides') drawTides();
    else if(scene==='christmas'){drawChristmas();return;}
    else if(scene==='snoopy') drawSnoopy();
    else if(scene==='maruko') drawMaruko();
    else if(scene==='universe') drawUniverse();
    window.CSES_SCENE_ANIMALS?.draw(ctx,scene,width,height,elapsed);
  }
  function canAnimate(){
    return !!ctx&&!reducedMotion.matches&&!document.hidden&&!document.body.classList.contains('copy-mode');
  }
  function animate(time){
    frame=0;
    if(!canAnimate()) return;
    if(!lastTime||time-lastTime>=40){
      if(lastTime) elapsed+=Math.min(time-lastTime,100)/1000;
      lastTime=time;draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function pauseSceneTimer(){
    if(sceneTimer!==null){
      clearTimeout(sceneTimer);sceneTimer=null;
      sceneRemaining=Math.max(0,sceneRemaining-(Date.now()-sceneStarted));
    }
  }
  function scheduleScene(reset=false){
    pauseSceneTimer();
    if(reset) sceneRemaining=sceneInterval;
    if(!prefs.randomScene||monitoring()||document.hidden||document.body.classList.contains('copy-mode')) return;
    sceneStarted=Date.now();
    sceneTimer=setTimeout(()=>{
      sceneTimer=null;
      prefs.scene=nextRandom('scene',scenicThemes,prefs.scene);
      sceneRemaining=sceneInterval;persist();renderControls();updateAnimation();
    },sceneRemaining);
  }
  function updateAnimation(){
    scheduleScene();
    cancelAnimationFrame(frame);frame=0;lastTime=0;
    document.body.dataset.sceneMotion=canAnimate()?'running':'paused';
    draw();
    if(canAnimate()) frame=requestAnimationFrame(animate);
  }
  function resize(){
    width=window.innerWidth;height=window.innerHeight;
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx?.setTransform(dpr,0,0,dpr,0,0);
    updateAnimation();
  }

  function setVolume(){
    const gain=prefs.volume/100*.8;
    media.muted=prefs.volume===0;
    if(master&&audioContext){
      master.gain.cancelScheduledValues(audioContext.currentTime);
      master.gain.setTargetAtTime(gain,audioContext.currentTime,.06);
      media.volume=1;
    }else{
      media.volume=gain;
    }
  }
  // Use a single streaming media element. A media-element gain supports volume
  // adjustment even on devices that disallow changing HTMLAudioElement.volume.
  // Native playback is retained when Web Audio is unavailable.
  function prepareAudio(){
    if(!master&&!webAudioUnavailable&&AudioContextClass){
      try{
        audioContext=new AudioContextClass();
        const gain=audioContext.createGain();
        gain.connect(audioContext.destination);
        mediaSource=audioContext.createMediaElementSource(media);
        mediaSource.connect(gain);
        master=gain;
      }catch(e){
        webAudioUnavailable=true;
        if(!mediaSource){audioContext?.close().catch(()=>{});audioContext=null;}
      }
    }
    setVolume();
    if(audioContext&&master&&audioContext.state!=='running') audioContext.resume().catch(()=>{});
  }
  function stopAudio(error=''){
    ++playGeneration;
    active=false;busy=false;playError=error;
    media.pause();
    media.removeAttribute('src');
    media.load();
    renderControls();
  }
  function playTrack(){
    if(!musicSupported) return;
    const generation=++playGeneration,track=soundTracks[prefs.sound];
    active=true;busy=true;playError='';
    media.loop=!prefs.randomMusic;
    prepareAudio();
    // Assign the selected file only when requested; no nine-track eager download.
    media.src='assets/music/'+track.file;
    renderControls();
    try{
      const playback=media.play();
      Promise.resolve(playback).catch(()=>{
        if(generation===playGeneration&&active) stopAudio('無法播放，請重試');
      });
    }catch(e){
      if(generation===playGeneration&&active) stopAudio('無法播放，請重試');
    }
  }
  function toggleAudio(){
    if(!musicSupported) return;
    if(active){stopAudio();return;}
    playTrack();
  }
  media.addEventListener('playing',()=>{
    if(active&&!media.paused){busy=false;renderControls();}
  });
  media.addEventListener('waiting',()=>{
    if(active&&!media.paused){busy=true;renderControls();}
  });
  media.addEventListener('pause',()=>{
    if(active&&!busy&&!media.ended) renderControls();
  });
  media.addEventListener('error',()=>{
    if(active&&media.error) stopAudio('無法播放，請重試');
  });
  media.addEventListener('ended',()=>{
    if(!active||!media.ended) return;
    // The media element handles a single-song loop itself; random mode rotates
    // through the catalog without an immediate repeat and keeps the selected name.
    if(prefs.randomMusic){
      prefs.sound=nextRandom('sound',Object.keys(soundNames),prefs.sound);
      persist();playTrack();
    }else{
      const generation=playGeneration;
      media.currentTime=0;
      Promise.resolve(media.play()).catch(()=>{
        if(generation===playGeneration&&active) stopAudio('無法播放，請重試');
      });
    }
  });
  function openDialog(){renderControls();dialog.showModal();}
  $('atmosphereBtn').onclick=openDialog;
  $('atmosphereSettingsBtn').onclick=openDialog;
  [$('ambientPlayBtn'),$('ambientQuickBtn')].forEach(btn=>btn.onclick=toggleAudio);
  document.querySelectorAll('button[data-scene]').forEach(btn=>btn.onclick=()=>{
    prefs.scene=btn.dataset.scene;scheduleScene(true);persist();renderControls();updateAnimation();
  });
  document.querySelectorAll('[data-sound]').forEach(btn=>btn.onclick=()=>{
    if(btn.dataset.sound===prefs.sound) return;
    prefs.sound=btn.dataset.sound;playError='';shuffleBags.sound=[];
    persist();
    if(active) playTrack();
    else renderControls();
  });
  $('sceneRandom').onchange=event=>{
    prefs.randomScene=event.target.checked;shuffleBags.scene=[];
    scheduleScene(true);persist();renderControls();
  };
  $('musicRandom').onchange=event=>{
    prefs.randomMusic=event.target.checked;shuffleBags.sound=[];
    media.loop=!prefs.randomMusic;
    persist();renderControls();
  };
  $('sceneOpacity').oninput=event=>{prefs.opacity=Number(event.target.value);persist();renderControls();};
  $('ambientVolume').oninput=event=>{prefs.volume=Number(event.target.value);persist();setVolume();renderControls();};
  window.addEventListener('scene-art-ready',updateAnimation);
  window.addEventListener('noise-monitor-mode',()=>{renderControls();updateAnimation();});
  // Reduced-motion users still see individual animals appear, without motion.
  window.addEventListener('noise-monitor-render',()=>{if(!canAnimate()&&!document.hidden) draw();});
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',updateAnimation);
  reducedMotion.addEventListener?.('change',()=>{renderControls();updateAnimation();});
  let copying=document.body.classList.contains('copy-mode');
  new MutationObserver(()=>{
    const value=document.body.classList.contains('copy-mode');
    if(value!==copying){copying=value;updateAnimation();}
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('pagehide',()=>{
    pauseSceneTimer();cancelAnimationFrame(frame);
    if(active) stopAudio();
    if(audioContext&&master&&audioContext.state==='running') audioContext.suspend().catch(()=>{});
  });
  window.addEventListener('pageshow',()=>{renderControls();updateAnimation();});
  if(stored.scene==='classic'||(stored.sound&&stored.sound!==prefs.sound)) persist();
  renderControls();resize();
})();
