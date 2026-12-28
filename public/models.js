(()=>{'use strict';
window.SpideyAnatomyLayers={organs:true,arteries:true,veins:true,skeleton:true,muscles:true};window.SpideyHeartPulseRate=3.2;window.SpideyHeartStopped=false;
const sphere=(lat=22,lon=28)=>{
 const p=[],n=[],ix=[];
 for(let y=0;y<=lat;y++){const v=y/lat,phi=v*Math.PI;for(let x=0;x<=lon;x++){const u=x/lon,theta=u*Math.PI*2,s=Math.sin(phi),nx=-Math.cos(theta)*s,ny=Math.cos(phi),nz=Math.sin(theta)*s;p.push(nx,ny,nz);n.push(nx,ny,nz)}}
 for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*(lon+1)+x,b=a+lon+1;ix.push(a,b,a+1,b,b+1,a+1)}
 return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(ix)};
};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const ident=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const trans=(x,y,z)=>{const m=ident();m[12]=x;m[13]=y;m[14]=z;return m};
const scale=(x,y,z)=>{const m=ident();m[0]=x;m[5]=y;m[10]=z;return m};
const rx=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const ry=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const rz=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])};
const perspective=(fov,aspect,near,far)=>{const f=1/Math.tan(fov/2),nf=1/(near-far),m=new Float32Array(16);m[0]=f/aspect;m[5]=f;m[10]=(far+near)*nf;m[11]=-1;m[14]=2*far*near*nf;return m};
const VSH=`attribute vec3 aPosition;attribute vec3 aNormal;uniform mat4 uMvp;uniform mat4 uModel;varying vec3 vNormal;varying vec3 vWorld;void main(){vec4 w=uModel*vec4(aPosition,1.0);vWorld=w.xyz;vNormal=normalize(mat3(uModel)*aNormal);gl_Position=uMvp*vec4(aPosition,1.0);}`;
const FSH=`precision mediump float;uniform vec4 uColor;uniform vec3 uLight;varying vec3 vNormal;varying vec3 vWorld;void main(){vec3 n=normalize(vNormal);vec3 l=normalize(uLight-vWorld);float d=max(dot(n,l),0.0);vec3 v=normalize(vec3(0.0,0.0,7.0)-vWorld);float sp=pow(max(dot(reflect(-l,n),v),0.0),20.0);float rim=pow(1.0-max(dot(n,v),0.0),2.0);vec3 c=uColor.rgb*(0.34+0.65*d)+vec3(0.55)*sp+uColor.rgb*rim*0.5;gl_FragColor=vec4(c,uColor.a);}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function part(x,y,z,sx,sy,sz,color,rot=0){return {p:[x,y,z],s:[sx,sy,sz],c:color,r:rot}}
const cyan=[.23,.83,1,.78],blue=[.12,.42,.85,.75],bright=[.52,.94,1,.92],dark=[.08,.2,.39,.84],red=[1,.23,.42,.96],pink=[1,.46,.62,.92];
function rod(x1,y1,x2,y2,r,color,z=.34){const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);return part((x1+x2)/2,(y1+y2)/2,z,len/2,r,r,color,Math.atan2(dy,dx))}
function heartPart(x,y,z,sx,sy,sz,color){return {...part(x,y,z,sx,sy,sz,color),shape:'heart'}}
function bodyParts(time){
 const p=[],add=(...a)=>p.push(part(...a)),L=window.SpideyAnatomyLayers||{};
 if(L.skeleton!==false){
  const bone=[.73,.88,1,.8];p.push(rod(0,1.27,0,.36,.018,bone,-.02),rod(-.31,1.02,.31,1.02,.018,bone,.10));
  for(let i=0;i<5;i++){const y=.90-i*.095,half=.23-i*.012;p.push(rod(-half,y,0,y-.035,.014,bone,.08),rod(0,y-.035,half,y,.014,bone,.08))}
  p.push(rod(-.28,.12,.28,.12,.018,bone,.06),rod(-.18,-.03,0,-.32,.016,bone,.06),rod(.18,-.03,0,-.32,.016,bone,.06),rod(-.12,-.32,-.20,-1.15,.017,bone,.04),rod(.12,-.32,.20,-1.15,.017,bone,.04));
  for(const side of [-1,1]){
   p.push(rod(side*.37,.98,side*.53,.58,.022,bone,.06),rod(side*.53,.56,side*.66,.12,.018,bone,.06));
  }
 }
 if(L.organs!==false){
  const lung=[.26,.68,.84,.82],pink=[1,.34,.55,.95],tissue=[.87,.55,.25,.92];
  add(0,1.63,.04,.19,.21,.10,[.96,.55,.75,.95]); // 01 brain
  add(0,1.13,.08,.11,.07,.065,[.95,.68,.3,.95]); // 02 thyroid
  add(0,.94,.08,.052,.22,.052,[.76,.87,.96,.92]); // 03 trachea
  add(-.19,.59,.10,.145,.285,.085,lung);add(.19,.59,.10,.145,.285,.085,lung); // 04-05 lungs
  const stopped=!!window.SpideyHeartStopped,rate=Number(window.SpideyHeartPulseRate||3.2),pulse=stopped?1:1+Math.sin(time*rate)*.085;
  p.push(heartPart(-.055,.405,.13,.19*pulse,.22*pulse,.12*pulse,stopped?[.35,.12,.2,.96]:[1,.18,.36,.98])); // 06 heart
  add(-.145,.075,.08,.205,.145,.095,[.72,.39,.19,.96]); // 07 liver
  add(.145,.105,.08,.135,.17,.085,[.92,.48,.42,.95]); // 08 stomach
  add(.30,.10,.08,.075,.11,.07,[.72,.32,.55,.95]); // 09 spleen
  add(.02,-.04,.08,.20,.055,.05,tissue); // 10 pancreas
  add(-.22,-.17,.08,.072,.13,.065,pink);add(.22,-.17,.08,.072,.13,.065,pink); // 11-12 kidneys
  add(0,-.38,.09,.18,.18,.08,[.9,.62,.31,.9]); // 13 small intestine
  add(0,-.37,.07,.24,.22,.055,[.7,.86,.62,.88]); // 14 large intestine
  add(-.22,-.02,.08,.045,.08,.045,[.77,.84,.32,.95]); // 15 gallbladder
  add(-.20,-.54,.08,.04,.08,.045,[.84,.49,.52,.95]); // 16 appendix
  add(0,-.69,.08,.12,.095,.09,[.55,.83,.98,.95]); // 17 urinary bladder
  add(0,.74,.08,.045,.19,.045,[.8,.63,.95,.92]); // 18 esophagus
  for(let i=0;i<5;i++){const y=-.30-i*.045;p.push(rod(-.13,y,.13,y,.018,[.98,.75,.42,.85],.35))}
  p.push(rod(-.16,-.36,.16,-.36,.02,[.72,.95,.7,.86],.31));
 }
 if(L.arteries!==false){
  const c=[1,.24,.35,.9],lines=[[0,.86,0,-.98],[0,.83,-.28,.76],[-.28,.76,-.55,.35],[-.28,.76,-.18,.47],[0,.83,.28,.76],[.28,.76,.55,.35],[.28,.76,.18,.47],[0,.22,-.22,-.35],[-.22,-.35,-.20,-1.14],[0,.22,.22,-.35],[.22,-.35,.20,-1.14],[-.22,.42,-.32,.18],[.22,.42,.32,.18]];
  lines.forEach(v=>p.push(rod(...v,.012,c,.10)));
 }
 if(L.veins!==false){
  const c=[.25,.58,1,.9],lines=[[-.035,.87,-.035,-.98],[-.035,.78,-.34,.67],[-.34,.67,-.58,.25],[-.035,.78,.25,.65],[.25,.65,.58,.25],[-.035,.25,-.26,-.38],[-.26,-.38,-.24,-1.12],[-.035,.25,.23,-.38],[.23,-.38,.24,-1.12],[-.15,.5,-.4,.35],[.15,.5,.4,.35]];
  lines.forEach(v=>p.push(rod(...v,.010,c,.095)));
 }
 p.push(rod(-.035,.78,-.035,.58,.018,[1,.3,.4,.95],.10),rod(.045,.78,.045,.59,.016,[.3,.62,1,.95],.10));
 return p;
}
function heartParts(time){
 const stopped=!!window.SpideyHeartStopped,rate=Number(window.SpideyHeartPulseRate||3.2),pulse=stopped?1:1+Math.sin(time*rate)*.045,p=[];
 p.push(heartPart(0,.02,0,1.05*pulse,1.02*pulse,1.0*pulse,stopped?[.35,.12,.2,.98]:[1,.19,.37,.98]));
 p.push(rod(-.13,.70,-.13,1.24,.11,[.82,.14,.31,.98],.01),rod(-.13,1.24,.24,1.37,.105,[.86,.18,.36,.98],.01),rod(.24,1.37,.38,1.12,.095,[.92,.24,.41,.96],.01));
 p.push(rod(.13,.68,.13,1.17,.085,[.96,.43,.64,.98],-.015),rod(.13,1.17,.42,1.24,.075,[.96,.43,.64,.98],-.015));
 p.push(rod(.32,.27,.54,.44,.032,[1,.73,.78,.98],.27),rod(.28,.10,.54,-.04,.026,[1,.73,.78,.98],.27),rod(-.28,.12,-.52,.32,.025,[1,.73,.78,.98],.27));
 return p;
}
function heartSurface(){
 const seg=72,rings=18,p=[],n=[],idx=[];
 for(let side of [1,-1]){
  const base=p.length/3;
  for(let r=0;r<=rings;r++){const radius=r/rings;for(let k=0;k<=seg;k++){
   const a=k/seg*Math.PI*2,sx=16*Math.pow(Math.sin(a),3),sy=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a);
   const x=sx*.024*radius,y=sy*.027*radius,z=side*.205*Math.sqrt(Math.max(.002,1-radius*radius));
   p.push(x,y,z);const nn=Math.hypot(x,y,z)||1;n.push(x/nn,y/nn,z/nn);
  }}
  for(let r=0;r<rings;r++)for(let k=0;k<seg;k++){const a=base+r*(seg+1)+k,b=a+seg+1;if(side===1)idx.push(a,b,a+1,b,b+1,a+1);else idx.push(a,a+1,b,b,a+1,b+1)}
 }
 const front=(rings+1)*(seg+1);for(let k=0;k<seg;k++){const a=rings*(seg+1)+k,b=front+rings*(seg+1)+k;idx.push(a,b,a+1,b,b+1,a+1)}
 return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(idx)};
}
function humanShell(){
 const p=[],n=[],ix=[];
 const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function ellipsoid(cx,cy,cz,rx,ry,rz,lat=16,lon=24){
  const base=p.length/3;
  for(let y=0;y<=lat;y++){const phi=y/lat*Math.PI;
   for(let x=0;x<=lon;x++){
    const th=x/lon*Math.PI*2,s=Math.sin(phi),nx=-Math.cos(th)*s,ny=Math.cos(phi),nz=Math.sin(th)*s;
    p.push(cx+rx*nx,cy+ry*ny,cz+rz*nz);n.push(...norm([nx/rx,ny/ry,nz/rz]));
   }
  }
  for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=base+y*(lon+1)+x,b=a+lon+1;ix.push(a,b,a+1,b,b+1,a+1)}
 }
 function connect(a,b,segments){for(let j=0;j<segments;j++){const x=a+j,y=b+j;ix.push(x,y,x+1,y,y+1,x+1)}}
 function loft(rings,segments=36){
  const bases=[];
  for(const [y,cx,rx,rz] of rings){
   const base=p.length/3;
   for(let j=0;j<=segments;j++){
    const a=j/segments*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    p.push(cx+rx*c,y,rz*s);n.push(...norm([c/Math.max(.04,rx),.03,s/Math.max(.04,rz)]));
   }
   bases.push(base);
  }
  for(let i=0;i<bases.length-1;i++)connect(bases[i],bases[i+1],segments);
 }
 function tube(a,b,r0,r1,depth=.86,segments=18){
  const d=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
  let ref=[0,0,1];if(Math.abs(d[2])>.88)ref=[1,0,0];
  const u=norm(cross(d,ref)),v=norm(cross(d,u)),bases=[],steps=14;
  for(let i=0;i<=steps;i++){
   const t=i/steps,center=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],radius=r0+(r1-r0)*t;
   const base=p.length/3;
   for(let j=0;j<=segments;j++){
    const angle=j/segments*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle);
    p.push(center[0]+u[0]*c*radius+v[0]*s*radius*depth,center[1]+u[1]*c*radius+v[1]*s*radius*depth,center[2]+u[2]*c*radius+v[2]*s*radius*depth);
    n.push(...norm([u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s]));
   }
   bases.push(base);
  }
  for(let i=0;i<bases.length-1;i++)connect(bases[i],bases[i+1],segments);
 }
 // Head, neck, chest, rib cage, abdomen and pelvis form a connected silhouette.
 ellipsoid(0,1.61,0,.225,.29,.19,18,28);
 tube([0,1.38,0],[0,1.16,0],.105,.11,.9);
 loft([[1.19,0,.10,.105],[1.11,0,.27,.16],[.98,0,.355,.19],[.78,0,.34,.18],[.56,0,.29,.16],[.34,0,.245,.145],[.12,0,.255,.15],[-.08,0,.285,.16],[-.23,0,.23,.135]]);
 for(const side of [-1,1]){
  // Shoulder joints, arms and hands
  ellipsoid(side*.34,.98,0,.16,.16,.155);
  tube([side*.37,.98,0],[side*.53,.58,0],.135,.105,.92);
  ellipsoid(side*.53,.57,0,.108,.11,.105);
  tube([side*.53,.56,0],[side*.66,.12,.01],.105,.072,.9);
  ellipsoid(side*.67,.055,.015,.078,.10,.08);
  // Hips, thighs, knees, shins and feet
  ellipsoid(side*.15,-.17,0,.16,.18,.145);
  tube([side*.16,-.17,0],[side*.205,-.76,0],.155,.118,.92);
  ellipsoid(side*.205,-.77,0,.12,.12,.115);
  tube([side*.205,-.77,0],[side*.205,-1.33,0],.116,.078,.92);
  ellipsoid(side*.205,-1.34,.075,.105,.09,.205);
 }
 return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(ix)};
}
function mount(canvas,type){
 if(!canvas)return;
 let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})}catch(e){return}
 if(!gl){canvas.parentElement.classList.add('model-fallback');canvas.insertAdjacentHTML('beforeend','<span class="model-error">3D preview is unavailable on this device.</span>');return}
 let program,mesh,drag=false,lastX=0,lastY=0,yaw=type==='body'?.08:-.22,pitch=-.06,zoom=type==='body'?1:1.3;
 try{
  program=gl.createProgram();gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,VSH));gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,FSH));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  const ap=gl.getAttribLocation(program,'aPosition'),an=gl.getAttribLocation(program,'aNormal');
  function uploadMesh(data){const vb=gl.createBuffer(),nb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data.p,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,data.n,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.i,gl.STATIC_DRAW);return {vb,nb,ib,count:data.i.length}}
  const sphereGpu=uploadMesh(sphere()),heartGpu=uploadMesh(heartSurface()),humanGpu=uploadMesh(humanShell());
  function bindMesh(gpu){gl.bindBuffer(gl.ARRAY_BUFFER,gpu.vb);gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,gpu.nb);gl.enableVertexAttribArray(an);gl.vertexAttribPointer(an,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gpu.ib)}
  const um=gl.getUniformLocation(program,'uMvp'),uModel=gl.getUniformLocation(program,'uModel'),uc=gl.getUniformLocation(program,'uColor'),ul=gl.getUniformLocation(program,'uLight');
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const pointers=new Map();let pinchStart=0,zoomStart=zoom;
  const pointerDistance=()=>{const pts=[...pointers.values()];if(pts.length<2)return 0;return Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)};
  canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size===1){drag=true;lastX=e.clientX;lastY=e.clientY}else{drag=false;pinchStart=pointerDistance();zoomStart=zoom}});
  canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const d=pointerDistance();if(pinchStart>0)zoom=Math.max(.72,Math.min(2.1,zoomStart*d/pinchStart));return}if(!drag)return;const dx=e.clientX-prev.x,dy=e.clientY-prev.y;lastX=e.clientX;lastY=e.clientY;yaw+=dx*.009;pitch=Math.max(-.9,Math.min(.9,pitch+dy*.008))});
  const stop=e=>{pointers.delete(e.pointerId);drag=pointers.size===1;if(drag){const p=[...pointers.values()][0];lastX=p.x;lastY=p.y}else{pinchStart=0;zoomStart=zoom}};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.72,Math.min(2.1,zoom+(e.deltaY>0?-.08:.08)))},{passive:false});
  let t0=performance.now(),lastDraw=0;
  function draw(now){
   if(document.hidden){setTimeout(()=>requestAnimationFrame(draw),220);return}
   if(now-lastDraw<34){requestAnimationFrame(draw);return}
   lastDraw=now;
   const rect=canvas.getBoundingClientRect();
   if(rect.width<2||rect.height<2){setTimeout(()=>requestAnimationFrame(draw),160);return}
   const dpr=Math.min(1.25,window.devicePixelRatio||1),w=Math.max(1,Math.floor(rect.width*dpr)),h=Math.max(1,Math.floor(rect.height*dpr));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   gl.viewport(0,0,w,h);gl.clearColor(type==='heart'?.045:.015,type==='heart'?.014:.045,type==='heart'?.06:.09,.12);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(program);
   const proj=perspective(Math.PI/4,w/h,.1,100),view=trans(0,0,type==='body'?-6.1/zoom:-4.9/zoom);
   const global=mul(ry(yaw+(drag?0:Math.sin((now-t0)*.00025)*.05)),rx(pitch));
   gl.uniform3f(ul,-3,4,5);
   if(type==='body'){
    gl.depthMask(false);bindMesh(humanGpu);
    const shellModel=global,shellMvp=mul(proj,mul(view,shellModel));
    gl.uniformMatrix4fv(um,false,shellMvp);gl.uniformMatrix4fv(uModel,false,shellModel);
    gl.uniform4fv(uc,new Float32Array([.10,.48,.82,.24]));
    gl.drawElements(gl.TRIANGLES,humanGpu.count,gl.UNSIGNED_SHORT,0);gl.depthMask(true);
   }
   const parts=type==='body'?bodyParts((now-t0)/1000):heartParts((now-t0)/1000);
   for(const o of parts){
    const gpu=o.shape==='heart'?heartGpu:sphereGpu;bindMesh(gpu);
    let model=mul(global,trans(...o.p));if(o.r)model=mul(model,rz(o.r));model=mul(model,scale(...o.s));
    const mvp=mul(proj,mul(view,model));
    gl.uniformMatrix4fv(um,false,mvp);gl.uniformMatrix4fv(uModel,false,model);gl.uniform4fv(uc,new Float32Array(o.c));
    gl.drawElements(gl.TRIANGLES,gpu.count,gl.UNSIGNED_SHORT,0);
   }
   requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
 }catch(e){canvas.parentElement.classList.add('model-fallback');const msg=document.createElement('div');msg.className='model-error';msg.textContent='3D model could not start: '+e.message;canvas.parentElement.append(msg)}
}
function start(){mount(document.getElementById('bodyModelCanvasDashboard'),'body');mount(document.getElementById('bodyModelCanvas'),'body');mount(document.getElementById('heartModelCanvas'),'heart')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();