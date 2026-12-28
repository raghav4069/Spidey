(()=>{'use strict';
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
function bodyParts(time){
 const p=[],add=(...a)=>p.push(part(...a));
 add(0,1.53,0,.32,.42,.29,bright);
 add(0,1.12,0,.16,.22,.16,cyan);
 add(0,.61,0,.56,.72,.31,blue);
 add(0,.73,.2,.48,.31,.14,cyan);
 add(0,.22,.04,.38,.42,.24,dark);
 add(0,-.24,0,.42,.28,.26,blue);
 add(-.59,.89,0,.27,.27,.26,bright);add(.59,.89,0,.27,.27,.26,bright);
 add(-.76,.48,0,.18,.43,.18,cyan,-.12);add(.76,.48,0,.18,.43,.18,cyan,.12);
 add(-.89,-.03,0,.16,.4,.16,blue,.08);add(.89,-.03,0,.16,.4,.16,blue,-.08);
 add(-.92,-.38,.02,.17,.18,.17,bright);add(.92,-.38,.02,.17,.18,.17,bright);
 add(-.24,-.67,0,.22,.5,.22,blue,-.03);add(.24,-.67,0,.22,.5,.22,blue,.03);
 add(-.27,-1.3,0,.18,.48,.18,cyan);add(.27,-1.3,0,.18,.48,.18,cyan);
 add(-.28,-1.78,.08,.2,.14,.31,dark);add(.28,-1.78,.08,.2,.14,.31,dark);
 const pulse=1+Math.sin(time*3.2)*.075;
 add(0,.76,.365,.14*pulse,.17*pulse,.07,red);
 add(0,.76,.43,.055,.075,.035,pink);
 return p;
}
function heartParts(time){
 const pulse=1+Math.sin(time*4.1)*.045,p=[];
 p.push(part(0,.02,0,.43*pulse,.55*pulse,.31*pulse,red));
 p.push(part(-.22,.25,.015,.29,.32,.29,pink,-.12));
 p.push(part(.22,.25,.015,.29,.32,.29,red,.12));
 p.push(part(0,-.31,.02,.27,.39,.25,red,-.1));
 p.push(part(-.03,.68,0,.12,.36,.12,[1,.42,.55,.96],-.08));
 p.push(part(.26,.52,.01,.105,.28,.105,pink,.4));
 p.push(part(-.27,.51,.01,.105,.26,.105,[.96,.27,.47,.96],-.45));
 p.push(part(.0,.82,.01,.075,.19,.075,[1,.62,.68,.9],.1));
 p.push(part(-.13,-.03,.31,.035,.22,.035,[1,.67,.73,.9],-.55));
 p.push(part(.13,-.12,.3,.033,.18,.033,[1,.67,.73,.9],.65));
 return p;
}
function mount(canvas,type){
 if(!canvas)return;
 let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})}catch(e){return}
 if(!gl){canvas.parentElement.classList.add('model-fallback');canvas.insertAdjacentHTML('beforeend','<span class="model-error">3D preview is unavailable on this device.</span>');return}
 let program,mesh,drag=false,lastX=0,lastY=0,yaw=type==='body'?.08:-.22,pitch=-.06,zoom=type==='body'?1:1.3;
 try{
  program=gl.createProgram();gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,VSH));gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,FSH));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  mesh=sphere();const vb=gl.createBuffer(),nb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,mesh.p,gl.STATIC_DRAW);
  const ap=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,mesh.n,gl.STATIC_DRAW);
  const an=gl.getAttribLocation(program,'aNormal');gl.enableVertexAttribArray(an);gl.vertexAttribPointer(an,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.i,gl.STATIC_DRAW);
  const um=gl.getUniformLocation(program,'uMvp'),uModel=gl.getUniformLocation(program,'uModel'),uc=gl.getUniformLocation(program,'uColor'),ul=gl.getUniformLocation(program,'uLight');
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const pointers=new Map();let pinchStart=0,zoomStart=zoom;
  const pointerDistance=()=>{const pts=[...pointers.values()];if(pts.length<2)return 0;return Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)};
  canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size===1){drag=true;lastX=e.clientX;lastY=e.clientY}else{drag=false;pinchStart=pointerDistance();zoomStart=zoom}});
  canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const d=pointerDistance();if(pinchStart>0)zoom=Math.max(.72,Math.min(2.1,zoomStart*d/pinchStart));return}if(!drag)return;const dx=e.clientX-prev.x,dy=e.clientY-prev.y;lastX=e.clientX;lastY=e.clientY;yaw+=dx*.009;pitch=Math.max(-.9,Math.min(.9,pitch+dy*.008))});
  const stop=e=>{pointers.delete(e.pointerId);drag=pointers.size===1;if(drag){const p=[...pointers.values()][0];lastX=p.x;lastY=p.y}else{pinchStart=0;zoomStart=zoom}};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.72,Math.min(2.1,zoom+(e.deltaY>0?-.08:.08)))},{passive:false});
  let t0=performance.now();
  function draw(now){
   const rect=canvas.getBoundingClientRect(),dpr=Math.min(1.7,window.devicePixelRatio||1),w=Math.max(1,Math.floor(rect.width*dpr)),h=Math.max(1,Math.floor(rect.height*dpr));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   gl.viewport(0,0,w,h);gl.clearColor(type==='heart'?.045:.015,type==='heart'?.014:.045,type==='heart'?.06:.09,.12);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(program);
   const proj=perspective(Math.PI/4,w/h,.1,100),view=trans(0,0,type==='body'?-6.1/zoom:-4.9/zoom);
   const global=mul(ry(yaw+(drag?0:Math.sin((now-t0)*.00025)*.05)),rx(pitch));
   gl.uniform3f(ul,-3,4,5);
   const parts=type==='body'?bodyParts((now-t0)/1000):heartParts((now-t0)/1000);
   for(const o of parts){
    let model=mul(global,trans(...o.p));if(o.r)model=mul(model,rz(o.r));model=mul(model,scale(...o.s));
    const mvp=mul(proj,mul(view,model));
    gl.uniformMatrix4fv(um,false,mvp);gl.uniformMatrix4fv(uModel,false,model);gl.uniform4fv(uc,new Float32Array(o.c));
    gl.drawElements(gl.TRIANGLES,mesh.i.length,gl.UNSIGNED_SHORT,0);
   }
   requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
 }catch(e){canvas.parentElement.classList.add('model-fallback');const msg=document.createElement('div');msg.className='model-error';msg.textContent='3D model could not start: '+e.message;canvas.parentElement.append(msg)}
}
function start(){mount(document.getElementById('bodyModelCanvas'),'body');mount(document.getElementById('heartModelCanvas'),'heart')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();