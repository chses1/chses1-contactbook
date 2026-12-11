(() => {
  'use strict';
  // Original transparent 3D character atlases: four poses per row, four rows.
  // Characters use their own textures, soft lighting and expressions, rather
  // than geometric icons. Only the current scene's atlas is loaded.
  const species=Object.freeze({
    christmas:['capybara'],forest:['muntjac','forest-bird','sika-deer','butterfly'],
    ocean:['jellyfish','whale-shark','clownfish','sea-turtle'],
    tides:['fiddler-crab','seagull','waterbird','mudskipper'],
    nature:['rhinoceros-beetle','magpie','bee','butterfly']
  });
  const atlasFiles={nature:'garden',forest:'forest',ocean:'ocean',tides:'tides',christmas:'christmas'};
  const atlases=new Map();
  const TAU=Math.PI*2;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const smooth=n=>n*n*(3-2*n);
  // A cycle alternates travelling and social/idle actions. Offsets keep the
  // animals independent; each chase pair shares a route with a small delay.
  const actions=['roam','look','roam','wave','chase','idle','nod','roam','roll','look'];
  const spans=[12,4,10,4,12,5,3,11,5,4];
  const cycleLength=spans.reduce((a,b)=>a+b,0);
  const cycleDistance=spans.reduce((sum,duration,i)=>sum+duration*(actions[i]==='roam'?1:actions[i]==='chase'?1.6:0),0);
  function behavior(t,offset,kind){
    const clock=(t+offset)%cycleLength;
    let at=clock,index=0;
    while(at>=spans[index]) at-=spans[index++];
    let action=actions[index];
    if(action==='roll'&&!['capybara','sea-turtle','mudskipper','bee','butterfly'].includes(kind)) action='nod';
    const blinkPhase=(t+offset*.43)%(4.6+offset%3*.4);
    return {action,progress:at/spans[index],blink:blinkPhase<.17,index};
  }
  function preload(scene){
    if(!atlasFiles[scene]||atlases.has(scene)) return;
    const image=new Image();
    const entry={image,loaded:false,failed:false};atlases.set(scene,entry);
    image.onload=()=>{entry.loaded=true;window.dispatchEvent(new Event('scene-art-ready'));};
    image.onerror=()=>{entry.failed=true;console.warn('Character artwork could not load:',scene);};
    image.src=`assets/characters/${atlasFiles[scene]}.png?v=20261211-3d`;
  }
  const actor=(kind,row,lane,size,seed,pair=0)=>({kind,row,lane,size,seed,pair});
  const cast={
    christmas:[actor('capybara',0,'ground',190,0,1),actor('capybara',0,'ground',166,27,1),actor('capybara',0,'ground',151,44),actor('capybara',0,'ground',174,62)],
    forest:[actor('muntjac',0,'ground',170,2,1),actor('sika-deer',2,'ground',188,10,1),actor('forest-bird',1,'air',110,21),actor('forest-bird',1,'air',92,33),actor('butterfly',3,'air',85,41),actor('butterfly',3,'air',70,57)],
    ocean:[actor('jellyfish',0,'water',145,0),actor('jellyfish',0,'water',110,26),actor('whale-shark',1,'water',265,12),actor('clownfish',2,'water',112,3,2),actor('clownfish',2,'water',88,10,2),actor('sea-turtle',3,'water',177,36)],
    tides:[actor('fiddler-crab',0,'shore',139,0),actor('fiddler-crab',0,'shore',102,19),actor('seagull',1,'air',121,11),actor('seagull',1,'air',95,28),actor('waterbird',2,'shore',155,37),actor('mudskipper',3,'shore',130,52)],
    nature:[actor('rhinoceros-beetle',0,'ground',133,2),actor('magpie',1,'air',135,25),actor('bee',2,'air',105,0,3),actor('bee',2,'air',88,7,3),actor('bee',2,'air',78,39),actor('butterfly',3,'air',103,17),actor('butterfly',3,'air',83,45)]
  };
  cast.christmas.forEach((a,i)=>a.start=[.33,.33,.63,.86][i]);
  for(const actors of Object.values(cast)) for(const a of actors){
    const leader=a.pair?actors.find(other=>other.pair===a.pair):a;
    a.routeSeed=leader.seed;a.routeStart=leader.start??(leader.seed%60)/60*.7+.25;a.trail=a===leader?0:.15;
  }
  function travel(t,a){
    // Integrated speeds preserve position at behavior transitions. Pauses give
    // room for eye contact, nodding and greetings without sliding sideways.
    const full=Math.floor((t+a.seed)/cycleLength);
    const phase=(t+a.seed)%cycleLength;
    let distance=full*cycleDistance,remaining=phase;
    for(let i=0;i<spans.length;i++){
      const duration=Math.min(remaining,spans[i]);
      const speed=actions[i]==='roam'?1:actions[i]==='chase'?1.6:0;
      distance+=duration*speed;remaining-=duration;
      if(remaining<=0) break;
    }
    return distance;
  }
  function position(a,t,w,h){
    const mobile=w<600,scale=clamp(w/1300,.55,1.25);
    const size=Math.min(a.size*scale,w*.35,h*.30);
    const margin=size*.48;
    const routeWidth=Math.max(1,w-margin*2);
    const route=(travel(t,{seed:a.routeSeed})-travel(0,{seed:a.routeSeed}))*.012+a.routeStart-a.trail;
    const triangle=((route%2)+2)%2;
    const x=margin+routeWidth*(triangle<=1?smooth(triangle):smooth(2-triangle));
    const facing=triangle<=1?1:-1;
    let y;
    if(a.lane==='water') y=h*(.28+(a.seed%5)*.105+Math.sin(t*.13+a.seed)*.12);
    else if(a.lane==='air') y=h*(.25+(a.seed%4)*.095+Math.sin(t*.20+a.seed)*.14);
    else if(a.lane==='shore') y=h*(.9-.48*x/w)+Math.sin(a.seed)*h*.045;
    else y=h*(.70+(a.seed%4)*.052)+Math.sin(x/w*Math.PI*2+a.seed)*h*.065;
    // Keep all characters within view, including on phones and short screens.
    y=clamp(y,size*.65,h-size*.54-(mobile?12:8));
    return {x,y,size,facing};
  }
  function pose(a,state,t){
    let row=a.row,col=state.blink?1:0,rotation=0,stretch=1,bob=0;
    const wave=Math.sin(state.progress*Math.PI*6);
    if(['look','wave','nod'].includes(state.action)) col=2;
    if(state.action==='wave'){rotation=wave*.045;stretch=1+wave*.015;}
    if(state.action==='nod'){rotation=Math.sin(state.progress*Math.PI*4)*.075;stretch=1-Math.max(0,Math.sin(state.progress*Math.PI*4))*.055;bob=(1-stretch)*20;}
    if(['roam','chase'].includes(state.action)){
      bob=Math.sin(t*(state.action==='chase'?4:2.8)+a.seed)*2;
      stretch=1+Math.sin(t*2.8+a.seed)*.018;
      if(['forest-bird','magpie','seagull','bee','butterfly'].includes(a.kind)){
        col=Math.sin(t*3.4+a.seed)>.1?3:state.blink?1:0;
        rotation=Math.sin(t*.8+a.seed)*.07;
      }
      if(a.kind==='mudskipper') bob-=Math.max(0,Math.sin(t*1.4+a.seed))**4*16;
    }
    if(state.action==='roll'){
      col=3;rotation=smooth(state.progress)*TAU;
      bob=-Math.sin(state.progress*Math.PI)*14;
    }
    if(a.kind==='jellyfish'){
      stretch=1+Math.sin(t*1.3+a.seed)*.045;
      if(state.action==='roam') col=Math.sin(t*1.3+a.seed)>.45?3:state.blink?1:0;
    }
    if(a.kind==='capybara'){
      if(state.action==='idle'){row=1;col=3;}
      if(state.action==='nod'){row=1;col=2;}
      if(['roam','chase'].includes(state.action)){row=state.blink?0:1;col=state.blink?1:Math.sin(t*2.5+a.seed)>0?0:1;}
      if(state.action==='wave'&&wave>.35){row=2;col=2;}
      if(state.action==='roll'){row=0;col=3;}
    }
    return {row,col,rotation,stretch,bob};
  }
  function paint(ctx,image,a,p,state,t){
    const f=pose(a,state,t),cellW=image.naturalWidth/4,cellH=image.naturalHeight/4;
    const breathing=1+Math.sin(t*1.4+a.seed)*.009;
    // A soft ground contact shadow joins the textured character to the scene.
    if(['ground','shore'].includes(a.lane)){
      ctx.save();ctx.fillStyle='rgba(62,53,47,.13)';ctx.beginPath();
      ctx.ellipse(p.x,p.y+p.size*.35,p.size*.27,p.size*.038,0,0,TAU);ctx.fill();ctx.restore();
    }
    ctx.save();ctx.translate(p.x,p.y+f.bob);
    // A front-facing greeting is never mirrored; eye contact reads naturally.
    const front=['look','wave','nod'].includes(state.action);
    ctx.scale(front?1:p.facing,1);ctx.rotate(f.rotation);
    ctx.scale(breathing*(2-f.stretch),breathing*f.stretch);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,f.col*cellW+.5,f.row*cellH+.5,cellW-1,cellH-1,-p.size/2,-p.size/2,p.size,p.size);
    ctx.restore();
  }
  function draw(ctx,scene,w,h,t){
    if(!ctx||!cast[scene]||w<=0||h<=0) return;
    preload(scene);const atlas=atlases.get(scene);if(!atlas?.loaded) return;
    const actors=cast[scene].map(a=>({a,p:position(a,t,w,h),state:behavior(t,a.seed,a.kind)}));
    // Companions share a continuous route with a time/distance offset; no
    // position snapping is needed when they briefly speed up to chase.
    for(const item of actors){
      const leader=item.a.pair?actors.find(other=>other.a.pair===item.a.pair):null;
      if(leader?.state.action==='chase') item.state={...item.state,action:'chase'};
    }
    actors.sort((a,b)=>a.p.y-b.p.y);
    for(const item of actors) paint(ctx,atlas.image,item.a,item.p,item.state,t);
  }
  window.CSES_SCENE_ANIMALS=Object.freeze({draw,preload,species});
})();
