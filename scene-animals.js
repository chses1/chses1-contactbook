(() => {
  'use strict';
  const species=Object.freeze({
    christmas:['capybara'],
    forest:['muntjac','forest-bird','sika-deer'],
    ocean:['jellyfish','whale-shark','clownfish','sea-turtle'],
    tides:['fiddler-crab','seagull','waterbird','mudskipper'],
    nature:['rhinoceros-beetle','magpie','bee']
  });
  let c, time;
  function oval(x,y,rx,ry,fill,angle=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),angle,0,Math.PI*2);c.fill();
  }
  function line(points,color,width=2){
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();
    c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.stroke();
  }
  function polygon(points,fill){
    c.fillStyle=fill;c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill();
  }
  function shade(x,y,rx,ry,light,base,dark){
    const g=c.createLinearGradient(x-rx*.4,y-ry,x+rx*.25,y+ry);
    g.addColorStop(0,light);g.addColorStop(.45,base);g.addColorStop(1,dark);return g;
  }
  function eye(x,y,r=2){oval(x,y,r*1.15,r*1.25,'#fbf5df');oval(x+.3,y+.3,r*.7,r*.8,'#283e42');oval(x+.1,y-r*.3,r*.23,r*.23,'#fff');}
  function model(x,y,size,facing,paint){c.save();c.translate(x,y);c.scale(size*facing,size);paint();c.restore();}
  function shadow(x,y,rx,ry){oval(x,y,rx,ry,'rgba(32,61,53,.12)');}
  function flight(w,speed,phase,margin=110){return ((w*(phase+.2)+time*speed)%(w+margin*2)+w+margin*2)%(w+margin*2)-margin;}

  function deer(x,y,size,facing,spotted){
    model(x,y,size,facing,()=>{
      const walking=Math.sin(time*.1+(spotted?2:0))>-.4;
      const gait=walking?time*1.7:0;
      const coat=spotted?'#ad7951':'#ba8049',dark=spotted?'#78573f':'#895b34';
      shadow(0,44,48,6);
      [-25,-15,19,28].forEach((px,i)=>{
        const step=Math.sin(gait+i%2*Math.PI)*(walking?8:1);
        line([[px,9],[px+step*.4,28],[px+step,43]],i%2?coat:dark,5);
        line([[px+step-2,44],[px+step+3,44]],'#655145',4);
      });
      oval(0,0,38,22,shade(0,0,38,22,'#e1bf87',coat,dark));
      oval(-29,-5,11,16,coat,.2);oval(-39,-8,7,3,'#eddfc0',Math.sin(time*.9)*.2);
      oval(26,-16,13,28,shade(26,-16,13,28,'#d7af78',coat,dark),.4);
      if(spotted){
        [[-23,-9],[-8,-13],[8,-11],[18,-5],[-16,0],[1,-2],[10,7],[-25,7]].forEach(([a,b])=>oval(a,b,2.8,1.8,'#f7eac9',-.15));
      }
      c.save();c.translate(41,-35);c.rotate(walking?Math.sin(time*.7)*.03:.35+Math.sin(time*.3)*.1);
      oval(0,0,17,11,shade(0,0,17,11,'#dfb67e',coat,dark),.1);
      oval(13,4,9,7,spotted?'#e0cba5':'#ac753e');oval(20,3,3.2,2.4,'#584d41');
      oval(-8,-17,5,13,coat,-.7);oval(5,-17,5,13,coat,.4);
      oval(-8,-17,2,8,'#d8b3a0',-.7);oval(5,-17,2,8,'#d8b3a0',.4);eye(5,-1,1.9);
      line([[-3,-9],[-5,-22],[-9,-30]],'#81634a',2.5);line([[5,-9],[9,-25],[15,-30]],'#81634a',2.5);
      if(spotted){
        line([[-5,-20],[-15,-24]],'#81634a',2);line([[10,-23],[18,-21]],'#81634a',2);
        line([[-9,-29],[-5,-35]],'#81634a',2);line([[14,-29],[12,-35]],'#81634a',2);
        oval(10,9,7,2,'#f5e7cc');
      }else{
        line([[-1,-11],[2,-4]],'#68482f',2);polygon([[12,8],[13,13],[15,8]],'#f5ead6');
      }
      c.restore();
    });
  }
  function bird(x,y,size,facing,kind,phase=0){
    model(x,y,size,facing,()=>{
      const magpie=kind==='magpie',gull=kind==='seagull';
      const base=magpie?'#344650':gull?'#e9eeeb':'#8faed1';
      const wing=magpie?'#375562':gull?'#b1c4c9':'#6387ac';
      const flap=Math.sin(time*(gull?1.1:2.3)+phase);
      polygon([[-12,2],[-(magpie?49:29),magpie?13:5],[-13,-4]],magpie?'#36575f':wing);
      oval(0,0,18,10,shade(0,0,18,10,'#f2f2e5',base,wing),-.05);
      c.save();c.translate(-2,-3);c.rotate(-.3+flap*.65);
      c.fillStyle=wing;c.beginPath();c.moveTo(-11,2);c.quadraticCurveTo(-5,-28,23,-30);c.quadraticCurveTo(11,-5,7,6);c.closePath();c.fill();
      if(magpie) oval(8,-15,5,10,'#f0eee5',.65);
      if(gull) line([[18,-28],[14,-19]],'#667d85',3);
      c.restore();
      oval(13,-5,10,9,magpie?'#344650':gull?'#f6f4e8':base);eye(17,-7,1.5);
      polygon([[21,-5],[31,-2],[22,0]],gull?'#dcbb6d':'#757260');
      if(magpie) oval(1,5,11,5,'#eeeade');
    });
  }
  function jellyfish(x,y,size,phase){
    model(x,y,size,1,()=>{
      const pulse=.92+Math.sin(time*1.2+phase)*.08;
      for(let i=0;i<7;i++){
        c.strokeStyle=i%2?'rgba(211,190,239,.68)':'rgba(228,218,244,.56)';c.lineWidth=i%2?1.4:2.3;c.beginPath();
        c.moveTo(-17+i*5,5);
        for(let j=1;j<6;j++) c.lineTo(-17+i*5+Math.sin(time*1.1+j*.8+i)*4,5+j*10);
        c.stroke();
      }
      const g=shade(0,-7,26,22,'rgba(249,240,255,.86)','rgba(201,170,231,.70)','rgba(132,129,201,.60)');
      c.fillStyle=g;c.beginPath();c.ellipse(0,0,27*pulse,24*pulse,0,Math.PI,Math.PI*2);c.quadraticCurveTo(0,14,-27*pulse,0);c.closePath();c.fill();
      c.strokeStyle='rgba(252,242,255,.75)';c.lineWidth=2;c.beginPath();c.ellipse(0,0,25*pulse,6,0,0,Math.PI*2);c.stroke();
      oval(-8,-12,5,8,'rgba(255,255,255,.28)',.5);
    });
  }
  function whaleShark(x,y,size,facing){
    model(x,y,size,facing,()=>{
      const wag=Math.sin(time*.75)*7;
      polygon([[-57,1],[-103,-24+wag],[-83,0+wag],[-103,25+wag]],'#508b9d');
      polygon([[-7,-13],[-13,-43],[20,-15]],'#548fa0');
      polygon([[6,8],[-23,37],[40,11]],'#75a8ad');
      const body=shade(0,0,72,23,'#b4d2cf','#658f9d','#3a6b81');
      c.fillStyle=body;c.beginPath();c.moveTo(-71,0);c.bezierCurveTo(-30,-23,38,-29,66,-15);c.quadraticCurveTo(88,-1,67,15);c.bezierCurveTo(28,28,-28,18,-71,0);c.closePath();c.fill();
      c.fillStyle='rgba(231,239,215,.72)';c.beginPath();c.moveTo(-36,11);c.quadraticCurveTo(20,27,69,12);c.quadraticCurveTo(15,35,-36,11);c.fill();
      for(let row=0;row<4;row++) for(let col=0;col<12;col++) oval(-44+col*8,row*6-10+Math.sin(col*.7)*2,1.1,1.2,'rgba(229,238,219,.82)');
      for(let i=0;i<4;i++) line([[39-i*4,-5],[37-i*4,8]],'#3f7385',1.2);
      eye(64,-6,1.5);line([[68,4],[77,3]],'#3b6475',1.2);
    });
  }
  function clownfish(x,y,size,facing){
    model(x,y,size,facing,()=>{
      const fin=Math.sin(time*2.4)*2;
      polygon([[-18,0],[-31,-11+fin],[-31,11+fin]],'#d8893e');
      line([[-30,-10+fin],[-30,10+fin]],'#7f725b',2);
      oval(0,0,24,14,shade(0,0,24,14,'#ffcf7a','#eaa057','#bd7442'));
      c.save();c.beginPath();c.ellipse(0,0,24,14,0,0,Math.PI*2);c.clip();
      [-14,1,17].forEach(a=>{line([[a-3,-18],[a+2,18]],'#7d715f',7);line([[a-3,-18],[a+2,18]],'#fff0cd',4.6);});c.restore();
      oval(3,5,7,3,'#edae6e',Math.sin(time*2)*.2);eye(16,-3,2.3);
    });
  }
  function turtle(x,y,size,facing){
    model(x,y,size,facing,()=>{
      const paddle=Math.sin(time*.9)*.28;
      oval(-14,14,25,7,'#759f83',-.5+paddle);oval(19,15,28,8,'#8ab191',.6-paddle);
      oval(-14,-13,20,6,'#7fa98a',.5-paddle);oval(21,-13,24,7,'#8bb497',-.5+paddle);
      oval(2,0,34,23,shade(2,0,34,23,'#b3c893','#819d70','#526f60'));
      polygon([[-9,-13],[12,-14],[23,0],[12,15],[-9,15],[-21,0]],'#839d72');
      line([[-20,0],[23,0]],'#b2c49c',1.2);line([[1,-19],[1,20]],'#b2c49c',1.2);
      oval(40,0,15,10,shade(40,0,15,10,'#c3d2a4','#98b395','#729483'));eye(47,-3,2);
      polygon([[-30,-3],[-42,1],[-30,5]],'#779681');
    });
  }
  function crab(x,y,size){
    model(x,y,size,1,()=>{
      const gait=Math.sin(time*2.0)*3;
      shadow(0,18,23,3);
      for(let i=0;i<3;i++){
        line([[-8,i*3],[-22,i*5-2],[-27+gait,16]],'#c98962',2);
        line([[8,i*3],[21,i*5-2],[27-gait,16]],'#c98962',2);
      }
      oval(0,0,15,9,shade(0,0,15,9,'#f1bc87','#c68660','#916e55'));
      line([[-5,-4],[-7,-13]],'#98745a',2);line([[5,-4],[7,-13]],'#98745a',2);eye(-7,-14,1.7);eye(7,-14,1.7);
      const wave=Math.sin(time*.8)*5;
      line([[11,-1],[23,-13],[25,-26+wave]],'#c88660',4);
      oval(25,-27+wave,10,13,'#edbf83',-.3);polygon([[20,-38+wave],[17,-49+wave],[27,-38+wave]],'#f0cd98');polygon([[28,-38+wave],[34,-47+wave],[32,-31+wave]],'#edbf83');
      line([[-11,0],[-20,-9],[-24,-10]],'#bb815f',2);oval(-25,-11,4,3,'#deb486');
    });
  }
  function wader(x,y,size,facing){
    model(x,y,size,facing,()=>{
      const step=Math.sin(time*.9)*8;
      shadow(1,36,19,3);
      line([[-4,8],[-5+step*.3,22],[-5+step,35],[step+3,35]],'#8d8e76',2);
      line([[5,8],[5-step*.3,22],[5-step,35],[13-step,35]],'#8d8e76',2);
      oval(0,0,19,12,shade(0,0,19,12,'#fffdf0','#e7e9de','#b7c6c3'));
      line([[13,-3],[18,-18],[10,-30],[18,-39]],'#edf0e4',7);
      oval(21,-39,9,6,'#f5f4e6');eye(25,-40,1.3);polygon([[28,-40],[49,-36],[29,-36]],'#d3b274');
      line([[-12,-3],[2,5],[10,1]],'#c2ceca',1.4);
    });
  }
  function mudskipper(x,y,size,facing){
    model(x,y,size,facing,()=>{
      const wiggle=Math.sin(time*1.3)*3;
      shadow(0,12,30,4);
      polygon([[-14,1],[-43,-3+wiggle],[-36,7+wiggle]],'#8d9d84');
      oval(0,2,28,11,shade(0,2,28,11,'#b9c2a0','#909f84','#687c70'));
      oval(14,-4,16,10,'#9baa8c');oval(10,-11,5,6,'#bac5a4');oval(21,-10,5,6,'#bac5a4');eye(11,-13,2.8);eye(22,-12,2.8);
      oval(7,11,12,4,'#a8b79b',.35);oval(-6,11,11,4,'#9cac92',-.2);
      [-16,-7,2,12].forEach(a=>oval(a,1,2,1.4,'#6f867a'));line([[21,2],[28,2]],'#647c70',1);
    });
  }
  function beetle(x,y,size,angle){
    model(x,y,size,1,()=>{
      c.rotate(angle);
      for(let i=0;i<3;i++){
        const step=Math.sin(time*2+i)*3;
        line([[-8,i*7-8],[-18-step,i*9-10],[-23-step,i*10-5]],'#697260',2);
        line([[8,i*7-8],[18+step,i*9-10],[23+step,i*10-5]],'#697260',2);
      }
      oval(0,9,14,19,shade(0,9,14,19,'#98a480','#596b56','#344b45'));
      line([[0,-6],[0,25]],'#cad0a1',.8);oval(-5,5,4,10,'rgba(221,225,160,.2)',.2);
      oval(0,-9,12,10,shade(0,-9,12,10,'#a1a885','#526950','#324a42'));
      c.strokeStyle='#526950';c.lineWidth=5;c.beginPath();c.moveTo(0,-15);c.quadraticCurveTo(1,-35,8,-39);c.stroke();
      line([[7,-37],[3,-43]],'#526950',3);line([[7,-37],[13,-40]],'#526950',3);
      eye(-7,-13,1.2);eye(7,-13,1.2);
    });
  }
  function bee(x,y,size,phase){
    model(x,y,size,1,()=>{
      const flutter=.45+Math.abs(Math.sin(time*7+phase))*.55;
      oval(-4,-7,10,6*flutter,'rgba(242,250,246,.82)',-.6);oval(6,-8,10,6*flutter,'rgba(242,250,246,.82)',.6);
      oval(0,0,15,9,shade(0,0,15,9,'#fff2bd','#e5c477','#b99c62'));
      c.save();c.beginPath();c.ellipse(0,0,15,9,0,0,Math.PI*2);c.clip();[-6,0,6].forEach(a=>line([[a,-10],[a,10]],'#7d7962',3));c.restore();
      oval(13,-1,6,6,'#c7b17d');eye(16,-2,1.4);line([[14,-6],[15,-12]],'#7d7962',1);
      for(let i=0;i<3;i++) line([[i*4-6,6],[i*4-8,12]],'#8e8769',1);
    });
  }
  function capybara(x,y,size,pose,phase){
    model(x,y,size,1,()=>{
      const breath=Math.sin(time*.9+phase), asleep=pose==='sleep';
      shadow(0,34,62,8);
      if(asleep){
        oval(0,27,66,13,'#a6bfa9');oval(0,24,61,10,'#ced9b9');
      }
      c.save();c.translate(0,breath*1.1);
      const coat=shade(0,0,58,31,'#eed0a2','#c39a70','#99724f');
      if(pose!=='bath'){
        [-30,-5,27].forEach(px=>oval(px,23,asleep?16:10,asleep?8:13,'#a77e56',-.08));
        oval(-5,asleep?8:0,asleep?60:47,asleep?24:33,coat);
        oval(-25,-8,12,6,'rgba(255,226,181,.25)',-.35);
      }else{
        oval(-8,6,39,33,coat);
      }
      // Broad square muzzle, tiny rounded ears and relaxed eyes distinguish capybaras.
      c.save();c.translate(asleep?35:24,asleep?2:-19);c.rotate(asleep?-.10:Math.sin(time*.25+phase)*.035);
      oval(-20,-23,9,11,'#b48a60',-.25);oval(7,-24,8,10,'#ba9066',.2);
      oval(-20,-24,4,6,'#d2ad89');oval(7,-25,3.5,5,'#dbb99a');
      oval(-2,-4,31,25,shade(-2,-4,31,25,'#efd0a5','#c59b6f','#a67c55'));
      c.fillStyle='#d3ad80';c.beginPath();c.moveTo(9,-12);c.quadraticCurveTo(42,-15,44,4);c.quadraticCurveTo(45,19,30,20);c.lineTo(5,17);c.quadraticCurveTo(-3,7,9,-12);c.fill();
      oval(36,0,4,2.5,'#7d604b');
      const blink=asleep||Math.sin(time*.36+phase)>.92;
      if(blink) line([[4,-7],[7,-5],[10,-7]],'#5e4c3c',1.8);
      else {oval(7,-7,2,2.3,'#4d4438');oval(7.5,-8, .6,.6,'#fff4d4');}
      line([[29,11],[33,12],[37,10]],'#88684e',1.3);
      oval(8,6,6,3,'rgba(222,154,126,.35)');
      if(pose==='sit'){
        polygon([[-21,-24],[-9,-58],[15,-26]],'#c76b63');
        line([[-22,-25],[17,-25]],'#fff1da',7);oval(-9,-58,7,7,'#fff1da');
      }
      c.restore();
      if(pose==='sit'){
        line([[-26,-13],[6,-9],[22,-17]],'#bb6259',10);
        polygon([[-17,-11],[-7,-10],[-4,18],[-16,15]],'#c76b63');
        line([[-16,11],[-5,13]],'#f1cfaa',2);
      }
      c.restore();
      if(pose==='bath'){
        oval(0,24,63,24,shade(0,24,63,24,'#d6bea0','#b39470','#8a765c'));
        oval(0,17,58,17,'#d8ece5');
        // Water masks the lower body; ripples and steam drift around the bath.
        oval(-5,16,40,8,'rgba(179,211,207,.65)');
        for(let i=0;i<3;i++){
          c.strokeStyle='rgba(255,255,247,.56)';c.lineWidth=1.4;c.beginPath();
          c.ellipse(-8+i*10,17+i*2,23+Math.sin(time*.6+i)*2,4,0,.2,2.8);c.stroke();
          const rise=(time*.10+i*.31)%1;
          line([[-30+i*22+Math.sin(time*.3+i)*3,-23-rise*24],[-33+i*22,-33-rise*24],[-29+i*22,-44-rise*24]],'rgba(255,250,239,.30)',3);
        }
        oval(22,-46,9,8,'#e7ad5e');oval(23,-54,4,2,'#8da36d',-.3);
      }
      if(asleep){
        for(let i=0;i<2;i++){
          const puff=(time*.09+i*.5)%1;
          oval(62+puff*14,-11-puff*16,1.5+puff*2,1.5+puff*2,`rgba(255,250,232,${.4*(1-puff)})`);
        }
      }
    });
  }
  function draw(context,scene,w,h,t){
    if(!context||!species[scene]) return;
    c=context;time=t;
    const s=Math.max(.65,Math.min(1.12,w/1250));
    if(scene==='christmas'){
      capybara(w*.17,h*.80,s*.95,'sleep',0);
      capybara(w*.40,h*.57,s*.82,'bath',2);
      capybara(w*.61,h*.84,s*.92,'sit',4);
      capybara(w*.88,h*.76,s*.78,'sleep',6);
    }else if(scene==='forest'){
      const phase=time*.035;
      deer(w*(.23+Math.sin(phase)*.07),h*.83,s*.68,Math.cos(phase)>=0?1:-1,false);
      deer(w*(.43+Math.sin(phase+2)*.035),h*.86,s*.92,Math.cos(phase+2)>=0?1:-1,true);
      for(let i=0;i<2;i++) bird(flight(w,9+i*2,.3+i*.36),h*(.28+i*.1)+Math.sin(time*.6+i)*8,s*.7,1,'forest-bird',i);
    }else if(scene==='ocean'){
      for(let i=0;i<2;i++) jellyfish(w*(.16+i*.67)+Math.sin(time*.16+i)*15,h*(.43+i*.12)+Math.sin(time*.32+i)*14,s*(.75+i*.1),i);
      whaleShark(flight(w,8,.56,220),h*.32+Math.sin(time*.12)*18,s*1.2,1);
      for(let i=0;i<2;i++) clownfish(flight(w,12,.28+i*.2,70),h*(.62+i*.065)+Math.sin(time*.8+i)*9,s*.8,1);
      turtle(flight(w,-5,.27,100),h*.79+Math.sin(time*.2)*10,s*.92,-1);
    }else if(scene==='tides'){
      const crabX=w*(.27+Math.sin(time*.05)*.045);
      crab(crabX,h*(.90-.54*crabX/w+.055),s*.8);
      for(let i=0;i<2;i++) bird(flight(w,9,.3+i*.4),h*(.21+i*.1)+Math.sin(time*.35+i)*8,s*.8,1,'seagull',i);
      const birdX=w*(.48+Math.sin(time*.025)*.025);
      wader(birdX,h*(.90-.54*birdX/w+.015),s*.82,1);
      const fishX=w*(.16+Math.sin(time*.045)*.035);
      mudskipper(fishX,h*(.90-.54*fishX/w+.055)-Math.max(0,Math.sin(time*.4))**8*5,s*.8,1);
    }else{
      beetle(w*(.12+Math.sin(time*.025)*.025),h*.77+Math.sin(time*.05)*6,s*.85,.4);
      bird(flight(w,9,.55),h*.28+Math.sin(time*.4)*10,s*.85,1,'magpie');
      for(let i=0;i<3;i++) bee(w*(.25+i*.27)+Math.sin(time*.4+i)*18,h*(.57+(i%2)*.16)+Math.cos(time*.65+i)*10,s*.68,i);
    }
  }
  window.CSES_SCENE_ANIMALS=Object.freeze({draw,species});
})();
