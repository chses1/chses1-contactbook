(() => {
  'use strict';
  // Classroom ambience stays on this device and is never included in parent shares.
  if(new URLSearchParams(location.search).has('share')) return;
  const $=id=>document.getElementById(id);
  const canvas=$('natureCanvas'), ctx=canvas.getContext('2d');
  const dialog=$('atmosphereDialog');
  const storageKey='cses-classroom-atmosphere-v1';
  const soundNames={morning:'晨光鋼琴',ensemble:'晨風合奏',garden:'花瓣豎琴',spring:'春日新芽',summer:'夏日微光',winter:'秋冬暖光',crystal:'水晶留白',teahouse:'山窗茶語',storybook:'雲上書店'};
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
  const musicScores={
    morning:{instrument:'piano',bpm:58,meter:4,chords:[[48,55,64],[47,55,62],[45,52,60],[41,53,60],[50,57,65],[43,55,62],[48,55,64],[48,52,60],[45,52,64],[41,53,65],[50,57,62],[43,55,59],[48,55,64],[41,53,60],[43,55,62],[48,55,60]],melody:[[0,67],[1.5,64],[2.5,62],[4,59],[6,62],[8,64],[9,60],[11,57],[12,60],[14.5,65],[16,69],[18,65],[19,64],[20,62],[22.5,59],[24,60],[27,0],[32,64],[33.5,67],[35,72],[36,69],[38,65],[40,62],[41.5,65],[43,69],[44,67],[46,62],[48,64],[50,60],[52,57],[54,60],[56,62],[57.5,59],[60,60]]},
    ensemble:{instrument:'ensemble',bpm:60,meter:4,chords:[[53,57,60],[48,55,60],[50,53,57],[46,53,58],[53,57,60],[48,52,55],[46,50,53],[48,55,60],[50,57,60],[45,52,57],[46,53,58],[48,55,60],[53,57,60],[55,59,62],[48,55,60],[48,52,55],[53,57,60],[48,55,60],[50,53,57],[46,53,58],[53,57,60],[46,53,58],[48,55,60],[53,57,60]],melody:[[0,69,1.8,'piano'],[2.5,67,1,'piano'],[4,64,2,'piano'],[7,67,1,'piano'],[8,65,2.5,'flute'],[11,69,1,'flute'],[12,70,1.7,'flute'],[14,69,1.4,'flute'],[16,72,2.4,'piano'],[19,69,1,'piano'],[20,67,1.8,'piano'],[22.5,64,1,'piano'],[24,65,2.5,'flute'],[27,62,1,'flute'],[28,64,2.8,'flute'],[32,69,1.4,'flute'],[34,72,1.5,'flute'],[36,76,2.8,'flute'],[40,74,1.8,'piano'],[42.5,70,1,'piano'],[44,72,2.8,'piano'],[48,77,2.2,'flute'],[51,76,1,'flute'],[52,74,2.5,'flute'],[56,72,1.8,'piano'],[58.5,67,1,'piano'],[60,64,2.8,'piano'],[64,69,1.8,'piano'],[66,72,1.4,'piano'],[68,67,2.8,'piano'],[72,65,2,'flute'],[74.5,69,1,'flute'],[76,70,2.8,'flute'],[80,69,2,'piano'],[82.5,65,1,'piano'],[84,62,2,'flute'],[86.5,65,1,'flute'],[88,64,1.8,'piano'],[90.5,67,1,'piano'],[92,65,3,'flute']]},
    garden:{instrument:'harp',bpm:56,meter:3,chords:[[50,57,62],[47,54,59],[43,50,55],[45,52,57],[50,57,66],[47,54,62],[43,50,59],[45,52,61],[50,57,62],[43,55,62],[45,57,61],[50,57,62],[47,54,62],[43,50,59],[45,52,61],[50,57,62]],melody:[[.5,74],[2,78],[3.5,73],[5,71],[6.5,67],[8,71],[9.5,69],[11,73],[12.5,78],[14,81],[15.5,78],[17,74],[18.5,71],[20,67],[21.5,69],[23,73],[24.5,74],[26,69],[27.5,71],[29,74],[30.5,73],[32,69],[33.5,66],[35,62],[36.5,66],[38,71],[39.5,67],[41,62],[42.5,64],[44,69],[45.5,74]]}
  };
  // Seasonal pieces have their own keys, meters, melodies and accompaniment.
  musicScores.spring={instrument:'harp',season:'spring',bpm:66,meter:3,
    chords:[[55,59,62],[52,59,64],[48,55,60],[50,57,62],[55,59,62],[57,60,64],[50,57,66],[55,59,62],[52,55,59],[48,55,64],[57,60,64],[50,57,62],[55,59,67],[48,55,60],[50,57,66],[55,59,62]],
    melody:[[0,71,1.2,'flute'],[1.5,74,.7,'flute'],[3,76,1.8,'flute'],[5,74,.7,'harp'],[6,72,1.4,'flute'],[7.5,67,.8,'harp'],[9,69,2,'flute'],[12,74,1.4,'flute'],[14,71,.7,'harp'],[15,72,1.2,'flute'],[16.5,76,1,'flute'],[18,78,1.8,'flute'],[21,74,2.4,'harp'],[24,71,1.2,'flute'],[25.5,67,1,'harp'],[27,72,1.4,'flute'],[29,76,.7,'harp'],[30,69,1.4,'flute'],[31.5,72,1,'flute'],[33,74,2,'flute'],[36,79,1.5,'harp'],[38,74,.8,'harp'],[39,76,2,'flute'],[42,74,1.2,'flute'],[43.5,69,1,'harp'],[45,67,2.6,'flute']]};
  musicScores.summer={instrument:'piano',season:'summer',bpm:64,meter:4,
    chords:[[53,60,67],[50,57,65],[46,53,60],[48,55,64],[53,57,64],[45,52,60],[46,53,62],[48,55,62],[50,57,64],[46,53,60],[53,60,69],[48,55,64],[46,53,65],[48,55,62],[53,57,64],[53,60,65]],
    melody:[[0,69],[2,72],[3.5,67],[4,65],[7,69],[8,70],[10.5,65],[12,64],[14,67],[16,69],[18.5,76],[20,72],[23,69],[24,70],[26,74],[28,72],[31,67],[32,69],[35,65],[36,62],[38,65],[40,72],[42,77],[44,76],[46.5,72],[48,74],[51,70],[52,67],[54,64],[56,69],[59,67],[60,65]]};
  musicScores.winter={instrument:'ensemble',season:'winter',bpm:50,meter:4,
    chords:[[51,58,67],[48,55,63],[44,51,60],[46,53,62],[51,55,62],[43,50,58],[44,51,63],[46,53,65],[48,55,63],[44,51,60],[51,58,67],[46,53,62],[44,51,63],[46,53,62],[51,55,62],[51,58,63]],
    melody:[[0,67,2.5,'piano'],[3,65,1,'piano'],[4,63,3,'piano'],[8,60,2.5,'strings'],[11,63,1,'piano'],[12,65,3,'piano'],[16,70,2,'piano'],[18.5,67,1.2,'piano'],[20,65,3,'strings'],[24,63,2,'piano'],[27,60,1,'piano'],[28,62,3,'piano'],[32,67,2,'piano'],[34.5,70,1,'piano'],[36,72,3,'strings'],[40,70,2,'piano'],[43,67,1,'piano'],[44,65,3,'piano'],[48,68,2,'strings'],[51,67,1,'piano'],[52,65,3,'piano'],[56,67,2,'piano'],[59,65,1,'piano'],[60,63,3.5,'strings']]};
  // Original reading pieces: different scales, phrase spacing and instruments.
  musicScores.crystal={instrument:'crystal',style:'crystal',bpm:48,meter:4,
    chords:Array.from({length:24},(_,i)=>[[43,54,62],[40,55,62],[36,52,59],[38,54,64]][Math.floor(i/2)%4]),
    melody:Array.from({length:6},(_,phrase)=>[[0,79],[3,74],[7,78],[10,81],[14,phrase%2?83:79]].map(([at,note])=>[phrase*16+at,note,4,'crystal'])).flat()};
  musicScores.teahouse={instrument:'guzheng',style:'teahouse',bpm:56,meter:4,
    chords:Array.from({length:20},(_,i)=>[[50,57,62],[47,54,62],[43,50,59],[45,52,59],[50,57,64]][i%5]),
    melody:Array.from({length:4},(_,phrase)=>[[0,74,2.4,'xiao'],[3,76,1,'guzheng'],[4.5,78,2.7,'xiao'],[8,81,2.5,'xiao'],[11,78,1,'guzheng'],[12,76,2.8,'xiao'],[16,phrase%2?71:74,3,'xiao']].map(([at,note,held,voice])=>[phrase*20+at,note,held,voice])).flat()};
  musicScores.storybook={instrument:'clarinet',style:'storybook',bpm:72,meter:3,
    chords:Array.from({length:24},(_,i)=>[[48,55,64],[45,52,60],[41,53,60],[43,55,62],[40,55,59],[45,57,64],[50,57,65],[43,55,59]][i%8]),
    melody:Array.from({length:3},(_,phrase)=>[[0,67,1.6],[2,72,.7],[3,71,1.5],[5,69,.7],[6,64,2.5],[9,65,1.5],[11,69,.7],[12,74,2.3],[15,72,1.8],[17,67,.8],[18,phrase===1?76:69,1.6],[20,67,.7],[21,phrase===2?60:64,2.6]].map(([at,note,held])=>[phrase*24+at,note,held,'clarinet'])).flat()};
  const musicBuffers=new Map();
  let stored={};
  try{ stored=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}; }catch(e){}
  const prefs={
    scene:stored.scene==='classic'?'universe':scenicThemes.includes(stored.scene)?stored.scene:'nature',
    randomScene:stored.randomScene===true,
    randomMusic:stored.randomMusic===true,
    sound:['clouds','flute'].includes(stored.sound)?'ensemble':Object.hasOwn(soundNames,stored.sound)?stored.sound:'morning',
    volume:Number.isFinite(stored.volume)?Math.max(0,Math.min(100,stored.volume)):20,
    opacity:Number.isFinite(stored.opacity)?Math.max(40,Math.min(95,stored.opacity)):65
  };
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let width=0, height=0, frame=0, lastTime=0, elapsed=0;
  let audio=null, master=null, graph=null, busy=false, suspendTimer=null;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;

  function persist(){ try{localStorage.setItem(storageKey,JSON.stringify(prefs));}catch(e){} }
  function soundPlaying(){ return !!graph && audio?.state==='running'; }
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
    const label=busy?'準備中…':playing?'停止':graph?'繼續':'播放';
    const playButton=$('ambientPlayBtn'),quickButton=$('ambientQuickBtn');
    $('ambientPlayLabel').textContent=label;
    const action=busy?'準備播放':playing?'停止音樂':(graph?'繼續播放':'播放')+soundNames[prefs.sound];
    playButton.setAttribute('aria-label',action);playButton.title=action;
    quickButton.textContent=busy?'準備播放…':playing?'Ⅱ 停止音樂':`▶ ${graph?'繼續播放':'播放'}${soundNames[prefs.sound]}`;
    [playButton,quickButton].forEach(btn=>{
      btn.setAttribute('aria-pressed',String(playing));
      btn.disabled=busy||!AudioContextClass;
    });
    if(!AudioContextClass) setAmbientStatus('不支援音樂','error');
    else if(busy) setAmbientStatus('準備中','idle');
    else if(playing) setAmbientStatus(prefs.volume===0?'播放中・靜音':'播放中','playing');
    else if(graph) setAmbientStatus('已暫停','idle');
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

  function disposeGraph(old){
    if(!old) return;
    const now=audio.currentTime;
    old.level.gain.cancelScheduledValues(now);
    old.level.gain.setTargetAtTime(0,now,.025);
    old.sources.forEach(node=>{try{node.stop(now+.15);}catch(e){}});
    setTimeout(()=>old.nodes.forEach(node=>node.disconnect()),200);
  }
  function musicBuffer(kind){
    if(musicBuffers.has(kind)) return musicBuffers.get(kind);
    const score=musicScores[kind], rate=22050, beat=60/score.bpm;
    const buffer=audio.createBuffer(2,Math.round(score.chords.length*score.meter*beat*rate),rate);
    const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
    // Piano, harp and a three-section ensemble of piano, flute, harp and soft
    // strings use separate parts. No animal or environmental sounds are added.
    function note(midi,start,amplitude,pan,heldBeats=1.6,voice=score.instrument){
      if(!midi) return;
      const frequency=440*2**((midi-69)/12), flute=voice==='flute';
      const sustained=['strings','xiao','clarinet','airpad'].includes(voice)||flute;
      const duration=sustained?heldBeats*beat:voice==='crystal'?10:voice==='guzheng'?5:voice==='nylon'?4:7, first=Math.round(start*rate);
      for(let i=0;i<duration*rate;i++){
        const t=i/rate, phase=2*Math.PI*frequency*t;
        let value;
        if(voice==='crystal'){
          const envelope=(1-Math.exp(-t*35))*Math.exp(-t*.42)*(1-t/duration);
          value=envelope*(Math.sin(phase+.48*Math.sin(phase*2.756)*Math.exp(-t*1.4))+.19*Math.sin(phase*2.01)*Math.exp(-t*.9));
        }else if(voice==='airpad'){
          const envelope=Math.sin(Math.PI*t/duration)**2;
          value=envelope*(Math.sin(phase)+.2*Math.sin(phase*1.002)+.08*Math.sin(phase*2));
        }else if(voice==='guzheng'){
          const bend=.035*frequency*(1-Math.exp(-t*3));
          const p=phase+bend;
          value=(1-Math.exp(-t*180))*(1-t/duration)*(Math.sin(p)*Math.exp(-t*1.3)+.5*Math.sin(p*2)*Math.exp(-t*2.4)+.22*Math.sin(p*3.01)*Math.exp(-t*4));
        }else if(voice==='xiao'){
          const envelope=(1-Math.exp(-t*5))*Math.min(1,(duration-t)/.55);
          const p=phase+.17*Math.sin(2*Math.PI*4.7*t)*(1-Math.exp(-t*2));
          value=envelope*(.8*Math.sin(p)+.14*Math.sin(p*2)+.04*Math.sin(p*3.02));
        }else if(voice==='clarinet'){
          const envelope=(1-Math.exp(-t*10))*Math.min(1,(duration-t)/.25);
          const p=phase+.08*Math.sin(2*Math.PI*4*t);
          value=envelope*(Math.sin(p)+.32*Math.sin(p*3)+.09*Math.sin(p*5));
        }else if(voice==='nylon'){
          value=(1-Math.exp(-t*90))*(1-t/duration)*(Math.sin(phase)*Math.exp(-t*2.1)+.22*Math.sin(phase*2)*Math.exp(-t*3.5)+.08*Math.sin(phase*3)*Math.exp(-t*5));
        }else if(flute){
          const release=Math.min(1,(duration-t)/.32);
          const envelope=(1-Math.exp(-t*13))*Math.exp(-t*.12)*(.5-.5*Math.cos(Math.PI*release));
          const breathVibrato=frequency*.0023/5.1*Math.sin(2*Math.PI*5.1*t)*(1-Math.exp(-t*3));
          const flutePhase=phase+breathVibrato;
          value=envelope*(Math.sin(flutePhase)+.16*Math.sin(flutePhase*2)+.035*Math.sin(flutePhase*3));
        }else if(voice==='strings'){
          const envelope=Math.sin(Math.PI*t/duration)**1.4;
          const gentleVibrato=.10*Math.sin(2*Math.PI*4.3*t);
          value=envelope*(Math.sin(phase+gentleVibrato)+.2*Math.sin(phase*2)+.07*Math.sin(phase*3));
        }else if(voice==='harp'){
          const attack=1-Math.exp(-t*85);
          value=attack*(Math.sin(phase)*Math.exp(-t*.65)+.38*Math.sin(phase*2)*Math.exp(-t*1.5)+.13*Math.sin(phase*3)*Math.exp(-t*2.7)+.055*Math.sin(phase*4)*Math.exp(-t*4))*(1-t/duration);
        }else{
          const attack=1-Math.exp(-t*48);
          value=attack*(Math.sin(phase)*Math.exp(-t*.92)+.28*Math.sin(phase*2.002)*Math.exp(-t*1.7)+.12*Math.sin(phase*3.009)*Math.exp(-t*2.8)+.045*Math.sin(phase*4.018)*Math.exp(-t*4))*(1-t/duration);
        }
        const index=(first+i)%left.length;
        left[index]+=value*amplitude*Math.sqrt((1-pan)/2);
        right[index]+=value*amplitude*Math.sqrt((1+pan)/2);
      }
    }
    score.chords.forEach((chord,bar)=>{
      const start=bar*score.meter*beat;
      if(score.style==='crystal'){
        if(bar%2===0) chord.forEach((midi,i)=>note(midi,start,.023,(i-1)*.45,7.8,'airpad'));
        if(bar%3===1) note(chord[2]+12,start+2*beat,.07,-.4,2,'crystal');
        return;
      }
      if(score.style==='teahouse'){
        note(chord[0],start,.12,-.3,2,'guzheng');
        note(chord[2],start+1.75*beat,.065,.3,2,'guzheng');
        if(bar%4===2) [0,1,2].forEach(i=>note(chord[i]+12,start+(2.8+i*.16)*beat,.04,-.15+i*.15,1,'guzheng'));
        return;
      }
      if(score.style==='storybook'){
        note(chord[0]-12,start,.13,-.15,1,'nylon');
        [1,2].forEach(at=>chord.slice(1).forEach((midi,i)=>note(midi,start+(at+i*.055)*beat,.055,(i?1:-1)*.3,1,'nylon')));
        if(bar%2===1) note(chord[2]+12,start+2.5*beat,.04,.45,1,'crystal');
        return;
      }
      if(score.season==='spring'){
        [chord[0],chord[1],chord[2],chord[1]+12].forEach((midi,i)=>note(midi,start+i*.65*beat,.06,(i-1.5)*.2,1.6,'harp'));
        if(bar%2===0) note(chord[0]-12,start,.035,-.25,2.8,'strings');
        return;
      }
      if(score.season==='summer'){
        note(chord[0],start,.13,-.3,1.6,'piano');
        note(chord[2],start+1.5*beat,.065,.2,1.6,'harp');
        note(chord[1]+12,start+3*beat,.055,-.1,1.6,'harp');
        return;
      }
      if(score.season==='winter'){
        chord.forEach((midi,i)=>note(midi-(i===0?12:0),start+i*.08,.035,(i-1)*.3,3.9,'strings'));
        note(chord[0],start,.075,-.2,1.6,'piano');
        if(bar%2===0) note(chord[2],start+2.5*beat,.04,.2,1.6,'harp');
        return;
      }
      if(score.instrument==='ensemble'){
        const phrase=bar<8?0:bar<16?1:2;
        note(chord[0]-12,start,.055,-.2,3.8,'strings');
        if(bar>1){
          note(chord[1],start+.15,.04,-.35,3.5,'strings');
          note(chord[2],start+.3,.035,.35,3.3,'strings');
        }
        [chord[0],chord[1],chord[2],chord[1]+12].forEach((midi,i)=>note(midi,start+i*.75*beat,phrase===1?.047:.036,(i-1.5)*.2,1.6,'harp'));
        if(bar%2===0||phrase===2){
          note(chord[0],start,.095,-.2,1.6,'piano');
          note(chord[2],start+2.4*beat,.065,.2,1.6,'piano');
        }
        return;
      }
      if(score.instrument==='harp'){
        [chord[0],chord[1],chord[2],chord[0]+12,chord[1]+12,chord[2]].forEach((midi,i)=>note(midi,start+i*.5*beat,.085,(i-2.5)*.16));
      }else{
        note(chord[0],start,.18,-.3);
        note(chord[1],start+.12,.11,-.1);
        note(chord[2],start+2.5*beat,.08,.1);
      }
    });
    score.melody.forEach(([at,midi,held,voice])=>note(midi,(at+.3)*beat,score.style==='crystal'?.13:score.style==='teahouse'?.105:score.style==='storybook'?.09:score.instrument==='piano' ? .20 : score.instrument==='ensemble' ? (voice==='flute' ? .12 : .16) : .13,.22,held,voice));
    // A small stereo room reflection and matched loudness avoid jumps on switching.
    const dryLeft=left.slice(),dryRight=right.slice();
    const delay=Math.round(rate*(score.style==='crystal'?.61:score.style==='teahouse'?.29:.17));
    let sum=0,peak=0;
    for(let i=0;i<left.length;i++){
      const prior=(i-delay+left.length)%left.length;
      const reflection=score.style==='crystal'?.24:score.style==='teahouse'?.14:.09;
      left[i]+=reflection*dryRight[prior];right[i]+=reflection*dryLeft[prior];
      sum+=left[i]*left[i]+right[i]*right[i];peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    }
    const gain=Math.min(.064/Math.sqrt(sum/(left.length*2)),.65/Math.max(peak,.001));
    for(let i=0;i<left.length;i++){left[i]*=gain;right[i]*=gain;}
    musicBuffers.set(kind,buffer);
    return buffer;
  }
  function createSound(){
    const buffer=musicBuffer(prefs.sound);
    disposeGraph(graph);
    const source=audio.createBufferSource();source.loop=!prefs.randomMusic;source.buffer=buffer;
    source.onended=()=>{
      if(graph?.sources[0]!==source||!prefs.randomMusic) return;
      prefs.sound=nextRandom('sound',Object.keys(soundNames),prefs.sound);
      persist();createSound();renderControls();
    };
    const level=audio.createGain();level.gain.value=0;
    source.connect(level);level.connect(master);
    level.gain.setTargetAtTime(1,audio.currentTime,.15);
    source.start();graph={sources:[source],nodes:[source,level],level};
  }
  function setVolume(){
    if(master){master.gain.cancelScheduledValues(audio.currentTime);master.gain.setTargetAtTime(prefs.volume/100*.8,audio.currentTime,.06);}
  }
  async function toggleAudio(){
    if(busy||!AudioContextClass) return;
    if(soundPlaying()){
      const old=graph;graph=null;disposeGraph(old);
      suspendTimer=setTimeout(()=>{if(!graph&&audio?.state==='running') audio.suspend().catch(()=>{});},220);
      renderControls();return;
    }
    busy=true;renderControls();
    try{
      clearTimeout(suspendTimer);
      if(!audio){
        audio=new AudioContextClass();
        master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
        audio.onstatechange=renderControls;

      }
      await audio.resume();setVolume();
      if(!graph) createSound();
    }catch(err){
      disposeGraph(graph);graph=null;
      busy=false;renderControls();
      setAmbientStatus('無法播放，請重試','error');
      return;
    }
    busy=false;renderControls();
  }
  function openDialog(){renderControls();dialog.showModal();}
  $('atmosphereBtn').onclick=openDialog;
  $('atmosphereSettingsBtn').onclick=openDialog;
  [$('ambientPlayBtn'),$('ambientQuickBtn')].forEach(btn=>btn.onclick=toggleAudio);
  document.querySelectorAll('button[data-scene]').forEach(btn=>btn.onclick=()=>{
    prefs.scene=btn.dataset.scene;scheduleScene(true);persist();renderControls();updateAnimation();
  });
  document.querySelectorAll('[data-sound]').forEach(btn=>btn.onclick=()=>{
    prefs.sound=btn.dataset.sound;persist();
    if(graph) createSound();
    renderControls();
  });
  $('sceneRandom').onchange=event=>{
    prefs.randomScene=event.target.checked;shuffleBags.scene=[];
    scheduleScene(true);persist();renderControls();
  };
  $('musicRandom').onchange=event=>{
    prefs.randomMusic=event.target.checked;shuffleBags.sound=[];
    if(graph) createSound();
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
    pauseSceneTimer();clearTimeout(suspendTimer);cancelAnimationFrame(frame);
    if(audio){disposeGraph(graph);graph=null;audio.suspend().catch(()=>{});}
  });
  window.addEventListener('pageshow',()=>{renderControls();updateAnimation();});
  if(stored.scene==='classic') persist();
  renderControls();resize();
})();
