(() => {
  'use strict';
  // Transparent character atlases: four poses per row, four rows.
  // Characters use their own textures, soft lighting and expressions, rather
  // than geometric icons. Only the current scene's atlas is loaded.
  const species=Object.freeze({
    snoopy:['snoopy','woodstock'],
    christmas:['capybara'],forest:['muntjac','forest-bird','sika-deer','butterfly'],
    ocean:['jellyfish','whale-shark','clownfish','sea-turtle'],
    tides:['fiddler-crab','seagull','waterbird','mudskipper'],
    nature:['rhinoceros-beetle','magpie','bee','butterfly']
  });
  const atlasFiles={nature:'garden',forest:'forest',ocean:'ocean',tides:'tides',christmas:'christmas',snoopy:'snoopy'};
  const atlases=new Map();
  const TAU=Math.PI*2;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const smooth=n=>n*n*(3-2*n);
  const isGrounded=a=>a.lane==='ground'||a.lane==='shore';
  const isBird=a=>['forest-bird','magpie','seagull','woodstock'].includes(a.kind);
  const canRoll=kind=>['capybara','sea-turtle','mudskipper','bee','butterfly'].includes(kind);
  // Each leg covers the full width. Stops are part of the route so they
  // stay away from both edges, where the animal should turn straight back.
  const groundStages=[
    {action:'roam',seconds:11,distance:.23},
    {action:'look',seconds:3,distance:0},
    {action:'roam',seconds:8,distance:.19},
    {action:'idle',seconds:4,distance:0},
    {action:'chase',seconds:10,distance:.26},
    {action:'wave',seconds:3,distance:0},
    {action:'roam',seconds:9,distance:.20},
    {action:'roll',seconds:2.5,distance:0},
    {action:'roam',seconds:5,distance:.12}
  ];
  const groundLegSeconds=groundStages.reduce((sum,stage)=>sum+stage.seconds,0);
  // In the water, buoyant characters can drift during a pose.
  const actions=['roam','look','roam','wave','chase','idle','nod','roam','roll','look'];
  const spans=[12,4,10,4,12,5,3,11,5,4];
  const cycleLength=spans.reduce((a,b)=>a+b,0);
  const pace=actions.map(action=>action==='chase'?1.25:action==='roam'?1:.75);
  const averagePace=spans.reduce((sum,duration,i)=>sum+duration*pace[i],0)/cycleLength;
  function actionState(a,t,action,progress){
    if(action==='roll'&&!canRoll(a.kind)) action='nod';
    const blinkPhase=(t+a.seed*.43)%(4.6+a.seed%3*.4);
    return {action,progress,blink:blinkPhase<.17};
  }
  function behavior(a,t){
    const offset=a.seed;
    const clock=(t+offset)%cycleLength;
    let at=clock,index=0;
    while(at>=spans[index]) at-=spans[index++];
    return actionState(a,t,actions[index],at/spans[index]);
  }
  function groundMotion(a,t){
    const clock=t+a.routeStart*groundLegSeconds;
    const leg=Math.floor(clock/groundLegSeconds);
    let remaining=clock%groundLegSeconds,distance=0;
    for(const stage of groundStages){
      if(remaining<stage.seconds){
        const progress=remaining/stage.seconds;
        return {route:leg+distance+stage.distance*progress,state:actionState(a,t,stage.action,progress)};
      }
      remaining-=stage.seconds;
      distance+=stage.distance;
    }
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
    snoopy:[actor('snoopy',0,'ground',200,0),actor('woodstock',1,'air',88,12),actor('woodstock',3,'air',72,32)],
    christmas:[actor('capybara',0,'ground',190,0,1),actor('capybara',0,'ground',166,27,1),actor('capybara',0,'ground',151,44),actor('capybara',0,'ground',174,62)],
    forest:[actor('muntjac',0,'ground',170,2,1),actor('sika-deer',2,'ground',188,10,1),actor('forest-bird',1,'air',110,21),actor('forest-bird',1,'air',92,33),actor('butterfly',3,'air',85,41),actor('butterfly',3,'air',70,57)],
    ocean:[actor('jellyfish',0,'water',145,0),actor('jellyfish',0,'water',110,26),actor('whale-shark',1,'water',265,12),actor('clownfish',2,'water',112,3,2),actor('clownfish',2,'water',88,10,2),actor('sea-turtle',3,'water',177,36)],
    tides:[actor('fiddler-crab',0,'shore',139,0),actor('fiddler-crab',0,'shore',102,19),actor('seagull',1,'air',121,11),actor('seagull',1,'air',95,28),actor('waterbird',2,'shore',155,37),actor('mudskipper',3,'shore',130,52)],
    nature:[actor('rhinoceros-beetle',0,'ground',133,2),actor('magpie',1,'air',135,25),actor('bee',2,'air',105,0,3),actor('bee',2,'air',88,7,3),actor('bee',2,'air',78,39),actor('butterfly',3,'air',103,17),actor('butterfly',3,'air',83,45)]
  };
  for(const actors of Object.values(cast)) actors.forEach((a,index)=>{
    // Evenly spaced phases on a round trip spread actors across both directions.
    a.routeStart=(2*index+.5)/actors.length;
    const lane=actors.filter(other=>other.lane===a.lane);
    a.lanePosition=(lane.indexOf(a)+.5)/lane.length;
    a.initialPaceOffset=paceOffset(a.seed);
  });
  function paceOffset(clock){
    // Offset from the average pace stays bounded, so different actions won't
    // gradually bunch the actors together.
    let remaining=clock%cycleLength,offset=0;
    for(let i=0;i<spans.length;i++){
      const duration=Math.min(remaining,spans[i]);
      offset+=duration*(pace[i]-averagePace);
      remaining-=duration;
      if(remaining<=0) break;
    }
    return offset;
  }
  function position(a,t,w,h,motion=isGrounded(a)?groundMotion(a,t):null){
    const mobile=w<600,scale=clamp(w/1300,.55,1.25);
    const size=Math.min(a.size*scale,w*.35,h*.30);
    const margin=size*.52;
    const routeWidth=Math.max(1,w-margin*2);
    const route=motion?.route??(a.routeStart+t/groundLegSeconds+(paceOffset(t+a.seed)-a.initialPaceOffset)*.018);
    const phase=((route%2)+2)%2;
    const facing=phase<1?1:-1;
    // Reflect any distance past an edge and face the return direction at once.
    const across=facing===1?phase:2-phase;
    const x=margin+routeWidth*across;
    const turning=across<.04||across>.96;
    let y;
    if(a.lane==='water') y=h*(.20+a.lanePosition*.60+Math.sin(t*.13+a.seed)*.045);
    else if(a.lane==='air') y=h*(.16+a.lanePosition*.43+Math.sin(t*.20+a.seed)*.045);
    else if(a.lane==='shore') y=h*(.87-.46*x/w+(a.lanePosition-.5)*.13);
    else y=h*(.63+a.lanePosition*.27+Math.sin(x/w*TAU+a.seed)*.025);
    // Keep all characters within view, including on phones and short screens.
    y=clamp(y,size*.65,h-size*.54-(mobile?12:8));
    return {x,y,size,facing,turning};
  }
  function pose(a,state,t){
    let row=a.row,col=state.blink?1:0,rotation=0,stretch=1,bob=0,stride=0;
    const moving=state.action==='roam'||state.action==='chase';
    const gait=t*(state.action==='chase'?9:6)+a.seed;
    if(isBird(a)){
      // The other three bird frames depict standing or greeting on land.
      const flap=Math.sin(t*7+a.seed);
      return {row,col:3,rotation:Math.sin(t*.9+a.seed)*.085,stretch:1+flap*.055,bob:flap*2,stride};
    }
    const wave=Math.sin(state.progress*Math.PI*6);
    if(['look','wave','nod'].includes(state.action)) col=2;
    if(state.action==='wave'){rotation=wave*.045;stretch=1+wave*.015;}
    if(state.action==='nod'){rotation=Math.sin(state.progress*Math.PI*4)*.075;stretch=1-Math.max(0,Math.sin(state.progress*Math.PI*4))*.055;bob=(1-stretch)*20;}
    if(moving){
      bob=Math.sin(gait*2)*1.3;
      stretch=1+Math.sin(t*2.8+a.seed)*.018;
      if(a.kind==='bee'||a.kind==='butterfly'){
        col=Math.sin(t*3.4+a.seed)>.1?3:state.blink?1:0;
        rotation=Math.sin(t*.8+a.seed)*.07;
      }
      if(['fiddler-crab','waterbird','mudskipper','rhinoceros-beetle'].includes(a.kind)) col=3;
      if(['muntjac','sika-deer','waterbird','fiddler-crab'].includes(a.kind)) stride=Math.sin(gait);
      if(a.kind==='mudskipper') bob-=Math.abs(Math.sin(gait*.5))*12;
      if(a.kind==='rhinoceros-beetle') bob-=6;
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
      if(moving){row=1;col=Math.sin(gait)>0?0:1;}
      if(state.action==='wave'&&wave>.35){row=2;col=2;}
      if(state.action==='roll'){row=0;col=3;}
    }
    if(a.kind==='snoopy'){
      if(moving){col=3;rotation=Math.sin(gait)*.025;}
      if(state.action==='idle'){row=2;col=state.blink?1:0;}
      if(state.action==='nod'){row=2;col=3;bob-=Math.abs(Math.sin(gait*.5))*5;}
    }
    return {row,col,rotation,stretch,bob,stride};
  }
  function drawFrame(ctx,image,sx,sy,sw,sh,size,stride,drawHeight=size){
    const half=size/2;
    if(!stride){
      ctx.drawImage(image,sx,sy,sw,sh,-half,-drawHeight/2,size,drawHeight);
      return;
    }
    // Keep the torso fixed and animate the legs in opposite directions.
    // A gradual offset near the knees keeps the two parts joined.
    const legStart=.68,bands=10;
    ctx.drawImage(image,sx,sy,sw,sh*legStart,-half,-half,size,size*legStart);
    for(let band=0;band<bands;band++){
      const top=legStart+(1-legStart)*band/bands;
      const bandHeight=Math.min(1-top,(1-legStart)/bands+.003);
      const step=stride*size*.045*(band/bands)**1.4;
      const y=size*top-half;
      ctx.drawImage(image,sx,sy+top*sh,sw/2,bandHeight*sh,-half+step,y,half,bandHeight*size);
      ctx.drawImage(image,sx+sw/2,sy+top*sh,sw/2,bandHeight*sh,-step,y,half,bandHeight*size);
    }
  }
  function paint(ctx,image,a,p,state,t){
    const visibleState=p.turning?{...state,action:'roam'}:state;
    const f=pose(a,visibleState,t),cellW=image.naturalWidth/4,cellH=image.naturalHeight/4;
    const breathing=isGrounded(a)?1:1+Math.sin(t*1.4+a.seed)*.009;
    // A soft ground contact shadow joins the textured character to the scene.
    if(isGrounded(a)){
      ctx.save();ctx.fillStyle='rgba(62,53,47,.13)';ctx.beginPath();
      ctx.ellipse(p.x,p.y+p.size*.35,p.size*.27,p.size*.038,0,0,TAU);ctx.fill();ctx.restore();
    }
    ctx.save();ctx.translate(p.x,p.y+f.bob);
    ctx.scale(p.facing,1);ctx.rotate(f.rotation);
    ctx.scale(breathing*(2-f.stretch),breathing*f.stretch);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(a.kind==='snoopy'||a.kind==='woodstock'){
      // The generated atlas has unequal row padding; keep every pose whole.
      const rows=[0,.28,.5,.78,1];
      const sourceY=rows[f.row]*image.naturalHeight;
      const sourceH=(rows[f.row+1]-rows[f.row])*image.naturalHeight;
      drawFrame(ctx,image,f.col*cellW+.5,sourceY+.5,cellW-1,sourceH-1,p.size,0,p.size*sourceH/cellW);
    }else{
      drawFrame(ctx,image,f.col*cellW+.5,f.row*cellH+.5,cellW-1,cellH-1,p.size,f.stride);
    }
    ctx.restore();
  }
  function draw(ctx,scene,w,h,t){
    if(!ctx||!cast[scene]||w<=0||h<=0) return;
    preload(scene);const atlas=atlases.get(scene);if(!atlas?.loaded) return;
    const actors=cast[scene].map(a=>{
      const motion=isGrounded(a)?groundMotion(a,t):null;
      return {a,p:position(a,t,w,h,motion),state:motion?.state??behavior(a,t)};
    });
    // Keep synchronized swimming poses without overriding any ground stops.
    for(const item of actors){
      if(item.a.lane!=='water') continue;
      const leader=item.a.pair?actors.find(other=>other.a.pair===item.a.pair):null;
      if(leader?.state.action==='chase') item.state={...item.state,action:'chase'};
    }
    actors.sort((a,b)=>a.p.y-b.p.y);
    for(const item of actors) paint(ctx,atlas.image,item.a,item.p,item.state,t);
  }
  window.CSES_SCENE_ANIMALS=Object.freeze({draw,preload,species});
})();
