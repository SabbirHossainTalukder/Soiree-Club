(() => {
  'use strict';
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('petals');
  const ctx = canvas.getContext('2d');
  const scenes = [...hero.querySelectorAll('.scene')];
  const tracks = [...hero.querySelectorAll('.track')];
  const toggle = hero.querySelector('.play-toggle');
  const current = hero.querySelector('#scene-name');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, sqrt, pow, PI, min, max, floor, ceil} = Math;
  const bound = (value,lo,hi) => max(lo, min(hi,value));
  const duration = 15500;
  let index = 0, elapsed = 0, running = !reduced.matches, onScreen = true;
  let last = 0, time = 0, handle = 0, width = 0, height = 0, ratio = 1;
  let windX = 0, windY = 0, targetX = 0, targetY = 0;
  function switchScene(n) {
    index = (n + scenes.length) % scenes.length;
    elapsed = 0;
    scenes.forEach((img,i) => {
      img.classList.toggle('is-current',i===index);
      tracks[i].removeAttribute('aria-current');
    });
    tracks[index].setAttribute('aria-current','true');
    current.textContent = tracks[index].getAttribute('aria-label');
    updateProgress();
  }
  function updateProgress() {
    tracks[index].style.setProperty('--progress',running ? Math.max(.1,elapsed/duration).toFixed(3) : '1');
  }
  function schedule(){
    cancelAnimationFrame(handle);
    last = 0;
    if (running && onScreen && !document.hidden) handle = requestAnimationFrame(loop);
  }
  function play(state) {
    running = state;
    document.body.classList.toggle('paused',!running);
    toggle.setAttribute('aria-label', running ? 'Pause motion' : 'Play motion');
    toggle.title = toggle.getAttribute('aria-label');
    current.setAttribute('aria-live',running ? 'off' : 'polite');
    updateProgress();
    schedule();
  }
  toggle.addEventListener('click',() => play(!running));
  hero.querySelector('.previous').addEventListener('click',() => switchScene(index-1));
  hero.querySelector('.next').addEventListener('click',() => switchScene(index+1));
  tracks.forEach((t,i) => t.addEventListener('click',() => switchScene(i)));
  hero.addEventListener('keydown',e => {
    if (!e.target.closest('.scene-controls')) return;
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();switchScene(index+(e.key==='ArrowRight' ? 1 : -1));
    }
  });
  let touch = null;
  hero.addEventListener('touchstart',e => {
    touch = e.touches.length === 1 && !e.target.closest('button,a') ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener('touchend',e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.65) switchScene(index-Math.sign(dx));
    touch=null;
  },{passive:true});
  hero.addEventListener('pointermove',e => {
    if (!running || e.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect();
    targetX = (e.clientX-box.left)/box.width-.5;
    targetY = (e.clientY-box.top)/box.height-.5;
  },{passive:true});
  hero.addEventListener('pointerleave',() => { targetX=targetY=0; });
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',() => play(!reduced.matches));
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    onScreen=entry.isIntersecting; schedule();
  }).observe(hero);

  // One curved, two-sided 3D rose petal. A small depth buffer lets the edges
  // fold behind the centre as it turns, even when WebGL is unavailable.
  const surface = document.createElement('canvas'), size = 80, middle=size/2;
  surface.width=surface.height=size;
  const pixels = surface.getContext('2d');
  const frame = pixels?.createImageData(size,size);
  const zbuf = new Float32Array(size*size);
  const rows=16, cols=14, verts=[], projected=[], triangles=[];
  const shape = (u,v) => {
    const w = pow(max(.00001,sin(v*PI)),.59)*(.48+.44*v);
    const x = u*w;
    const y = 1.58*(v-.5)-.09*v*v*Math.exp(-u*u*24)+.05*sin(4*u)*v*v;
    const z = .42*u*u*w-.14*sin(PI*v)+.18*sin(4.8*v+.8*u)+.28*v**5+.03*sin(10*u+v)*v;
    return [x,y,z];
  };
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++) {
    const u=2*j/cols-1,v=i/rows;
    const [x,y,z]=shape(u,v);
    const a=shape(u+.002,v),b=shape(u,min(1,v+.002)),c=shape(u,max(0,v-.002));
    const ax=a[0]-x, ay=a[1]-y, az=a[2]-z;
    const bx=b[0]-c[0],by=b[1]-c[1],bz=b[2]-c[2];
    const nx=ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
    const l=Math.hypot(nx,ny,nz)||1;
    verts.push([x,y,z,nx/l,ny/l,nz/l, v, pow(Math.abs(u),6)*.5+pow(v,6)*.5]);
    projected.push(new Float32Array(6));
    if(i&&j) {
      const n=i*(cols+1)+j;
      triangles.push([n-cols-2,n-cols-1,n],[n-cols-2,n,n-1]);
    }
  }
  function triangle(a,b,c) {
    const dx1=b[0]-a[0],dy1=b[1]-a[1],dx2=c[0]-a[0],dy2=c[1]-a[1];
    const det=dx1*dy2-dx2*dy1;
    if(Math.abs(det)<.005) return;
    const l=max(0,ceil(min(a[0],b[0],c[0]))),r=min(size-1,floor(max(a[0],b[0],c[0])));
    const y0=max(0,ceil(min(a[1],b[1],c[1]))),y1=min(size-1,floor(max(a[1],b[1],c[1])));
    const data=frame.data;
    for(let y=y0;y<=y1;y++) for(let x=l;x<=r;x++) {
      const px=x-a[0],py=y-a[1];
      const u=(px*dy2-py*dx2)/det, v=(py*dx1-px*dy1)/det, w=1-u-v;
      if(min(u,v,w)<-.0001)continue;
      const dep=w*a[2]+u*b[2]+v*c[2], pt=y*size+x;
      if(zbuf[pt]>=dep)continue;
      zbuf[pt]=dep;
      for(let k=0;k<3;k++)data[pt*4+k]=w*a[3+k]+u*b[3+k]+v*c[3+k];
      data[pt*4+3]=255;
    }
  }
  function turnPetal(pitch,yaw,roll,tint) {
    const x=cos(pitch), s=sin(pitch), y=cos(yaw), h=sin(yaw), z=cos(roll), k=sin(roll);
    const m0=z*y,m1=z*h*s-k*x,m2=z*h*x+k*s;
    const m3=k*y,m4=k*h*s+z*x,m5=k*h*x-z*s;
    const m6=-h,m7=y*s,m8=y*x;
    frame.data.fill(0);zbuf.fill(-100);
    for(let i=0;i<verts.length;i++){
      const [a,b,c,nx,ny,nz,v,rim]=verts[i],p=projected[i];
      const dep=m6*a+m7*b+m8*c;
      const f=36/(1-dep/6);
      p[0]=middle+f*(m0*a+m1*b+m2*c);p[1]=middle+f*(m3*a+m4*b+m5*c);p[2]=dep;
      const u=m0*nx+m1*ny+m2*nz,j=m3*nx+m4*ny+m5*nz,q=m6*nx+m7*ny+m8*nz;
      const lit=Math.abs(.49*u-.72*j+.49*q);
      const highlight=pow(Math.abs(.3*u-.44*j+.84*q),12);
      const glow=lit*.53+.24+.14*v+.18*rim;
      p[3]=115+155*glow+highlight*45;
      p[4]=7+glow*(28+tint)+v*v*46+rim*42+highlight*55;
      p[5]=37+glow*51+v*v*42+rim*49+highlight*51;
    }
    for(const [a,b,c] of triangles) triangle(projected[a],projected[b],projected[c]);
    pixels.putImageData(frame,0,0);
  }
  // Air drag keeps descent gentle. Flutter changes each petal's lateral
  // drift and the light it catches. The centre of the group stays clear.
  const petals = [
    [.428,.86,31,26,1.2,0], [.68,.018,23,34,3.4,22],
    [.946,.54,22,24,2.3,15], [.026,.27,21,23,4.2,23],
    [.34,.16,38,40,2.1,44], [.065,.74,28,52,3.7,10],
    [.975,.94,24,64,2,4]
  ];
  const motes=Array.from({length:30},(_,i)=>[.5+.5*sin(i*68.4),.5+.5*cos(i*37.17),.6+1.35*(i%7)/7,i]);
  function paint() {
    if(!ctx || !pixels || !width) return;
    const mobile=width<=760;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#ffdb8a';
    for(const [x,y,size,i] of motes) {
      if(mobile && i%2) continue;
      const cy=((y-time*.012+10000)%1)*height;
      const cx=x*width+sin(time*.5+i)*9+windX*12;
      if (cx>width*.45 && cx<width*.92 && cy<height*.62)continue;
      ctx.globalAlpha=.35+.22*sin(i+time*.83);
      ctx.beginPath();ctx.arc(cx,cy,size,0,PI*2);ctx.fill();
    }
    for(const [x,y,period,scale,phase,tint] of petals) {
      if (mobile && (x<.36 && x>.05 || x>.6 && x<.75 || scale>58)) continue;
      const sway=time*(.7+.04*phase)+phase;
      const depth=1+.16*sin(sway*.41)+scale*.001;
      const step=(y+time/period)%1;
      const cy=height*(1.16*step-.08)+8*sin(sway*2)+windY*32*depth;
      const cx=width*x + sin(sway*.57)*width*.023 + cos(sway)*11 + windX*48*depth;
      const diameter=scale*depth*bound(width/1280,.68,1.3);
      let opacity=.85;
      if (cy<height*.64 && cy>height*.15 && cx>width*.47 && cx<width*.93) opacity=.15;
      if(mobile && (cx<width*.84 && cy>height*.4 || cy<height*.32 && cx<width*.89))opacity=.16;
      if(cx<-diameter||cy<-diameter||cy>height+diameter||cx>width+diameter)continue;
      turnPetal(.86*sin(sway*1.26)+phase, .85*cos(sway*.9)+phase*.86, .54*sway+sin(sway)*.67,tint);
      ctx.globalAlpha=opacity;
      if(scale>47) ctx.filter='blur('+ (scale>56?2.6:1.1)*ratio +'px)';
      ctx.drawImage(surface,cx-diameter*.5,cy-diameter*.5,diameter,diameter);
      ctx.filter='none';
    }
    ctx.globalAlpha=1;
  }
  function resize(){
    width = hero.clientWidth; height=hero.clientHeight;
    ratio = min(1.55,devicePixelRatio||1,1900/width);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    paint();
  }
  function loop(now){
    if (!running || !onScreen || document.hidden) return;
    handle=requestAnimationFrame(loop);
    if (last && now-last<32) return;
    const delta = last ? min(75,now-last) : 0;
    last=now; elapsed+=delta; time+=delta/1000;
    windX+=(targetX-windX)*.055;windY+=(targetY-windY)*.055;
    if(elapsed>=duration) switchScene(index+1);
    updateProgress();paint();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  else addEventListener('resize',resize);
  resize();
  play(running);
})();
