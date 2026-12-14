"use strict";
(() => {
  const overlay=document.getElementById('entrance');
  const canvas=document.getElementById('entrance-canvas'),ctx=canvas.getContext('2d');
  const key='qingniao_intro_played',motion=matchMedia('(prefers-reduced-motion: reduce)');
  let seen=true;
  try{seen=sessionStorage.getItem(key)==='true'||sessionStorage.getItem('mystic-swiss-entrance-v1')==='seen';sessionStorage.setItem(key,'true');}catch{seen=true;}
  if(seen||motion.matches||!ctx||(location.hash&&location.hash!=='#home')){overlay.hidden=true;return;}
  overlay.hidden=false;document.body.classList.add('loading-entrance');
  let frame=0,done=false;const started=performance.now(),mobile=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const duration=mobile?1180:1720,scatterDuration=mobile?260:390;
  const count=mobile?380:720;
  const w=window.innerWidth,h=window.innerHeight,dpr=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.scale(dpr,dpr);
  const ink='#214985',accent='#1B4793';
  const radius=Math.min(w*.37,h*.34,300),samples=[];let seed=81921;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  // Whole interlaced orbits evolve together, following the supplied motion reference.
  // Fixed micro-grain moves with the orbit instead of flashing randomly each frame.
  for(let i=0;i<count;i++){
    const grains=[];for(let j=0;j<(mobile?3:5);j++){const angle=random()*Math.PI*2,r=Math.pow(random(),1.8)*2.9;grains.push({x:Math.cos(angle)*r,y:Math.sin(angle)*r,size:.35+random()*.95,alpha:.18+random()*.35});}
    samples.push({theta:i/count*Math.PI*2,grains,vx:(random()-.5)*130,vy:(random()-.5)*130});
  }
  function finish(){if(done)return;done=true;cancelAnimationFrame(frame);clearTimeout(watchdog);overlay.hidden=true;overlay.setAttribute('aria-busy','false');document.body.classList.remove('loading-entrance');document.dispatchEvent(new Event('entranceend'));if(!document.hidden)document.getElementById('main').focus({preventScroll:true});document.removeEventListener('visibilitychange',onVisibility);motion.removeEventListener('change',onMotion);}
  overlay.addEventListener('pointerdown',finish,{once:true});
  overlay.addEventListener('click',finish,{once:true});
  document.addEventListener('keydown',finish,{once:true});
  function onVisibility(){if(document.hidden)finish();}
  function onMotion(){if(motion.matches)finish();}
  const watchdog=setTimeout(finish,duration+50);
  document.addEventListener('visibilitychange',onVisibility);motion.addEventListener('change',onMotion);window.addEventListener('pagehide',finish,{once:true});
  let last=0;
  function draw(now){
    if(mobile && now-last<32){frame=requestAnimationFrame(draw);return;}
    last=now;
    if(done)return;const elapsed=now-started,phase=elapsed*.0042,scatter=Math.max(0,Math.min(1,(elapsed-duration+scatterDuration)/scatterDuration)),appear=Math.min(1,elapsed/180);
    ctx.clearRect(0,0,w,h);ctx.fillStyle=ink;
    // Three phase-shifted 1:1 Lissajous orbits, like the interlaced rings in the reference.
    // Their relative phase changes continuously, with faint adjacent phase trails.
    function orbitPoint(theta,localPhase,orbit){
      const delta=.7+Math.sin(localPhase*.65)*.65+orbit*Math.PI/3;
      const rotation=orbit*Math.PI/3+Math.sin(localPhase*.4)*.28;
      const px=radius*.90*Math.sin(theta),py=radius*.95*Math.sin(theta+delta);
      return {x:w/2+px*Math.cos(rotation)-py*Math.sin(rotation),y:h/2+px*Math.sin(rotation)+py*Math.cos(rotation)};
    }
    for(let orbit=0;orbit<3;orbit++)for(let trail=2;trail>=0;trail--){
      const localPhase=phase-trail*.075,weight=[1,.25,.09][trail]*appear*(1-scatter);
      for(const sample of samples){const point=orbitPoint(sample.theta,localPhase,orbit);
        for(let j=0;j<sample.grains.length;j++){if(trail>0&&j>0)continue;const g=sample.grains[j];ctx.globalAlpha=g.alpha*weight;ctx.fillRect(point.x+g.x+sample.vx*scatter,point.y+g.y+sample.vy*scatter,g.size+scatter*.3,g.size+scatter*.3);}
      }
    }
    if(scatter===0){const point=orbitPoint(elapsed*.009,phase,0);ctx.globalAlpha=.8*appear;ctx.fillStyle=accent;ctx.beginPath();ctx.arc(point.x,point.y,1.8,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;if(elapsed>=duration){finish();return;}frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
})();
