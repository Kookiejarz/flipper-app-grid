/* Flipper F7 viewer. The triangulated outer shell is derived from Flipper Devices'
   F7B9C6 STEP model (GPL-3.0). See the included model source and license. */
(() => {
'use strict';
const vert = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float material;
uniform mat3 rotation;
uniform vec4 pressed;
out vec3 viewN;
out vec3 viewPos;
out vec3 local;
flat out int surface;
void main(){
 vec3 p=position/560.;
 local=vec3(p.x+26.15,-p.y-13.55,p.z-10.);
 surface=int(material+.5);
 if(surface==1) p.z-=pressed.z*.42;
 if(surface==2 || surface==3){
   vec2 delta=local.xy-vec2(51.5,-17.5);
   p.z-=dot(delta,pressed.xy)*.051+.065*length(pressed.xy);
 }
 if(surface==4 || surface==5) p.z-=pressed.w*.41;
 viewN=rotation*normal;
 viewPos=rotation*p;
 gl_Position=vec4(viewPos.x/55.,viewPos.y/28.6,-viewPos.z/80.,1.-viewPos.z/350.);
}`;
const frag=`#version 300 es
precision highp float;
in vec3 viewN;
in vec3 viewPos;
in vec3 local;
flat in int surface;
uniform sampler2D decal;

uniform float light;
out vec4 pixel;
float rrect(vec2 p, vec2 bounds, float radius){
 vec2 q=abs(p)-bounds+radius;
 return min(max(q.x,q.y),0.)+length(max(q,0.))-radius;
}
float arrowEdge(vec2 xy){
 vec2 v=abs(xy);
 float axial=max(v.x,v.y),lateral=min(v.x,v.y);
 // Rounded triangular embossing at the measured apex and base of the rocker.
 vec2 d=vec2(5.82-axial, .5*(axial-8.18)+.866*lateral);
 return min(max(d.x,d.y),0.)+length(max(d,vec2(0.)))-.164;
}
float boxLight(vec3 r,vec3 dir,float radius){
 return smoothstep(1.-radius,1.-.2*radius,dot(r,normalize(dir)));
}
void main(){
 vec3 N=normalize(viewN);
 vec3 V=normalize(vec3(0.,0.,350.)-viewPos);
 vec3 R=reflect(-V,N);
 vec3 L=normalize(vec3(-.52,.84,.89));
 float key=clamp(dot(N,L)*.61+.43,0.,1.);
 float fill=clamp(dot(N,normalize(vec3(.88,.24,.55)))*.54+.46,0.,1.);
 float gloss=pow(max(0.,dot(N,normalize(L+V))),18.);
 float rim=pow(max(0.,1.-dot(N,V)),3.);
 float edge=boxLight(R,vec3(-.9,1.,.85),.2)*.8 + boxLight(R,vec3(.74,.6,1.),.15)*.6;
 float s=local.z;
 vec2 a=local.xy;
 float rd=length(a-vec2(51.5,-17.5));
 float rb=length(a-vec2(65.5,-10.212));
 float led=length(a-vec2(41.,-7.5));
 float ds=rrect(a-vec2(19.5,-17.5),vec2(18.56,10.96),2.58);
 float roll=clamp((a.x-25.)*.014,-1.,1.);
 float depth=clamp((s+13.)*.07,0.,1.);
 // A broad key and a warm bounce on the moulded ABS.
 float rolloff=clamp(.5+.0083*(a.x-24.)+.009*(a.y+14.),0.,1.);
 float edgeLight=pow(max(0., dot(N,normalize(vec3(-.18,-.35,.93)+V))),110.);
 float ndf=pow(max(0.,dot(N,normalize(vec3(-.66,.79,1.32)+V))),64.);
 float warm=clamp(.65-.42*N.y+.11*rolloff,0.,1.);
 vec3 color=vec3(.9);
 // Derivatives must be evaluated before the per-material branch.
 vec2 uv=(a-vec2(6.2,-1.16))/vec2(39.9,6.4);
 vec2 gx=dFdx(uv), gy=dFdy(uv);
 if(surface==0 || surface==9){
   float shade=.444+.394*key+.143*fill+.036*gloss+.049*edge-.05*rolloff;
   shade+=.068*ndf+.045*edgeLight+.085*rim;
   shade*=.835+.165*depth;
   if(s>-.5){
     shade*=1.-.20*(1.-smoothstep(.02,.52,ds));
     shade*=1.-.16*(1.-smoothstep(10.62,11.32,rd));
     shade*=1.-.16*(1.-smoothstep(3.35,3.96,rb));
     shade+=.017*smoothstep(-.55,-.05,ds)*(1.-smoothstep(.10,.65,ds));
   }
   if(s< -13.)shade*=.93;
   shade*=.98+.02*smoothstep(.03,.18,abs(s+14.3));
   // A slight red cast where the orange rocker reflects onto the white case.
   float bounce=max(1.-smoothstep(10.3,12.75,rd),1.-smoothstep(3.1,4.94,rb));
   color=mix(vec3(.994,.987,.962),vec3(1.,.967,.886),warm)*shade;
   color+=vec3(-.025,.012,.065)*(1.-key);
   color+=vec3(.056,-.012,-.041)*bounce;
   if(a.x>40. && a.x<70. && a.y< -5.7){
     float lip=smoothstep(1.55,1.72,s)*(1.-smoothstep(1.97,2.097,s));
     lip*=smoothstep(10.85,11.23,rd)*smoothstep(3.46,3.9,rb);
     color=mix(color,vec3(.914,.891,.834),.52*lip);
   }
   if(s>1. && led<2.2){
     float aura=exp(-led*led*.94);
     color+=vec3(-.335,.19,-.018)*aura*(.55+light);
   }
   // Pad printing on the slanted lower face.
   if(a.x>5. && a.x<47. && a.y> -1.14 && a.y<5.20 && s>-2.1){
     // Filter the printed edges, including the padded top and bottom, over
     // the projected pixel footprint instead of clipping the inclined decal.
     vec2 dx=gx*.36,dy=gy*.36;
     float ink=.25*(textureGrad(decal,uv+dx+dy,gx,gy).r+textureGrad(decal,uv+dx-dy,gx,gy).r+
                     textureGrad(decal,uv-dx+dy,gx,gy).r+textureGrad(decal,uv-dx-dy,gx,gy).r);
     if(all(greaterThan(uv,vec2(.006,.053))) && all(lessThan(uv,vec2(.994,.947))))
       color=mix(color,vec3(1.0,.276,.042)*(.75+.225*key+.055*fill)+.035*gloss,ink);
   }
   if(s< -3. && a.x< -15. && a.y< -10. && a.y> -25. && s> -15.0)color*=.19;
   if(a.x>70. && s< -8. && s> -17. && a.y>1. && a.y<6.)color*=.58;
   if(a.y< -27. && s< -4. && s> -12.)color*=.87;
 } else if(surface<=5){
   // Actual raised arrow faces and engraved Back mark are the same resin.
   float shade=.347+.644*key+.082*fill-.035*rolloff;
   vec3 resin=vec3(1.0,.329,.038);
   float highlight=pow(max(0.,dot(N,normalize(vec3(-.66,.85,.94)+V))),35.);
   float lightbox=boxLight(R,vec3(-.4,.62,1.),.096);
   color=resin*shade;
   color*=vec3(1.,.91+.102*key,.92+.08*fill);
   color+=vec3(.082,.099,.085)*highlight+vec3(.098,.074,.045)*gloss;
   color+=vec3(.199,.184,.128)*lightbox+edge*vec3(.25,.238,.20);
   color+=vec3(.18,.10,.036)*rim;
   color*=.63+.37*smoothstep(.79,1.94,s);
   if(surface==1){
     color*=.955+.085*smoothstep(1.9,2.60,s);
     color+=vec3(.028,.014,.008)*(1.-smoothstep(.5,2.9,rd));
   }
   if(surface==2 || surface==3){
     color*=.809+.191*smoothstep(3.44,4.27,rd);
     color*=1.-.086*smoothstep(9.72,10.33,rd);
     color+=.047*(1.-smoothstep(0.,.18,abs(rd-9.995)));
   }
   if(surface==2||surface==3){
     vec2 q=a-vec2(51.5,-17.5);
     float dist=arrowEdge(q);
     float aa=clamp(fwidth(dist)*.72,.054,.19);
     vec2 side=vec2(.157,.114);
     float top=1.-smoothstep(-aa,aa,dist);
     float low=1.-smoothstep(-aa,aa,arrowEdge(q-side));
     float bevel=1.-smoothstep(-aa,aa,arrowEdge(q+side));
     color*=1.-.13*(1.-smoothstep(0.,.27,abs(dist)));
     color-=vec3(.24,.105,.025)*max(0.,low-top);
     color+=vec3(.29,.36,.205)*max(0.,bevel-low)*top;
     color+=vec3(.017,.024,.013)*top;
     color+=vec3(-.026,-.013,-.011)*max(0.,low-bevel)*top;
   }
   if(surface==5)color*=vec3(.877,.811,.744);
 } else if(surface==7){
   float sh=.016+.044*key+.021*gloss+.015*(1.-roll)+.14*edge;
   sh+=.058*(1.-smoothstep(-5.,11.,a.x+1.2*a.y));
   sh+=.19*rim;
   color=vec3(sh*.88,sh*.91,sh);
   color+=.097*(1.-smoothstep(0.,.09,abs(ds+.24)));
   color*=1.-.45*smoothstep(-.19,-.085,ds);
 } else if(surface==8){
   vec3 ledColor=mix(vec3(.39,1.,.84),vec3(.56,.95,.60),smoothstep(.15,.66,led));
   color=mix(ledColor,vec3(.837,.926,.802),smoothstep(.53,.9,led));
   color+=vec3(.04,.15,.17)*light+.115*edge;
 } else if(surface==10){
   color=vec3(.19,.175,.16)*(.8*key+.2)+.31*edge;
 } else if(rd<11.04||rb<3.78){
   color=rd<3.8?vec3(.396,.114,.02):vec3(.624,.397,.251);
 } else color=vec3(.143,.097,.070)*(.49+.57*key);
 pixel=vec4(color,1.);
}`;
function wordmark(){
 // Vector strokes on the lower bevel. A single shear keeps all diagonals continuous.
 const c=document.createElement('canvas');c.width=3072;c.height=480;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);
 ctx.transform(48,0,-26.4,48,244,48);
 ctx.fillStyle='#fff';
 const letters={
   F:'M0 8V0H8V1.35H1.4V3.32H7V4.67H1.4V8Z',
   L:'M0 0H1.4V6.65H7.7V8H0Z',
   I:'M0 0H1.4V8H0Z',
   P:'M0 8V0H7.3L8 .72V4.31L7.3 5.02H1.4V8ZM1.4 1.35V3.67H6.6V1.35Z',
   E:'M0 0H7.9V1.35H1.4V3.32H6.9V4.67H1.4V6.65H7.9V8H0Z',
   R:'M0 8V0H7.3L8 .72V4.31L7.3 5.02H5.24L8.47 8H6.42L3.21 5.02H1.4V8ZM1.4 1.35V3.67H6.6V1.35Z'
 };
 const offsets=[0,9.5,18.72,21.63,31.2,40.68,50.08];
 [...'FLIPPER'].forEach((ch,i)=>{
   ctx.save();ctx.translate(offsets[i],0);
   ctx.fill(new Path2D(letters[ch]),'evenodd');ctx.restore();
 });
 return c;
}
async function geometry(){
 const inline=document.getElementById('model-data')?.textContent.trim();
 let src;
 if(inline) src=new Blob([Uint8Array.from(atob(inline),v=>v.charCodeAt(0))]).stream();
 else src=(await fetch('assets/f7.mesh.gz')).body;
 let body=new Uint8Array(await new Response(src).arrayBuffer());
 if(body[0]===31 && body[1]===139){
   body=new Uint8Array(await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 }
 const [vc,ic]=new Uint32Array(body.buffer,0,2);
 if(vc>250000||ic>1000000||body.length!==8+vc*14+ic*2)throw Error('Invalid device mesh');
 const xyz=new Int16Array(vc*3),extra=new Uint8Array(vc*8),indices=new Uint32Array(ic);
 for(let col=0;col<3;col++){
   let val=0,o=8+col*vc*2;
   for(let i=0;i<vc;i++){val+=(body[o+i]|(body[o+vc+i]<<8));xyz[i*3+col]=val}
 }
 for(let i=0;i<vc;i++)for(let j=0;j<8;j++)extra[8*i+j]=body[8+(6+j)*vc+i];
 let val=0,o=8+14*vc;
 for(let i=0;i<ic;i++){val+=((body[o+i]|(body[o+ic+i]<<8))<<16)>>16;indices[i]=val}
 return {xyz,extra,indices}
}
const pose=[-.112,.056,.079];
function matrix([x,y,z]){
 const sx=Math.sin(x),sy=Math.sin(y),sz=Math.sin(z),cx=Math.cos(x),cy=Math.cos(y),cz=Math.cos(z);
 return [cz*cy,sz*cy,-sy,cz*sy*sx-sz*cx,sz*sy*sx+cz*cx,cy*sx,cz*sy*cx+sz*sx,sz*sy*cx-cz*sx,cy*cx];
}
function mount(el){
 const panel=el.querySelector('.face'), canvas=el.querySelector('canvas');
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let target=[...pose],angles=[...pose],key=[0,0,0,0],down=[0,0,0,0],gl,glDraw,busy=0,t0=0,glow=0;
 let W=el.clientWidth||880;
 const transform=([x,y,z])=>{
   const s=W/110;
   panel.style.transform='perspective('+(s*350)+'px) rotateZ('+(-z)+'rad) rotateY('+y+'rad) rotateX('+(-x)+'rad) translateZ('+(s*12.12)+'px)';
 };
 transform(pose);
 // Render once at high resolution at rest, and cap the cost of pointer motion.
 let moving=false, settleTimer;
 function fitCanvas(){
   const ratio=(window.devicePixelRatio||1)*(window.visualViewport?.scale||1);
   const inspecting=ratio>2.15||(window.visualViewport?.scale||1)>1.02;
   const fast=moving&&!inspecting;
   const cap=fast?1920:(inspecting?4096:3600);
   const scale=fast?Math.max(1.6,ratio):Math.max(2.65,ratio*1.56);
   const width=Math.min(cap,Math.round(W*scale));
   if(width===canvas.width&&canvas.height===Math.round(width*.52))return;
   canvas.width=width;canvas.height=Math.round(width*.52);
   gl.viewport(0,0,canvas.width,canvas.height);
 }
 function resize(){
   W=el.clientWidth;
   if(!W)return;
   transform(angles);
   if(!glDraw)return;
   fitCanvas();
   glDraw();
 }
 new ResizeObserver(resize).observe(el);
 window.addEventListener('resize',resize,{passive:true});
 let zoomTimer;
 window.visualViewport?.addEventListener('resize',()=>{
   clearTimeout(zoomTimer);zoomTimer=setTimeout(resize,90);
 },{passive:true});
 function motionFrame(){
   if(!glDraw||motion.matches)return;
   moving=true;
   clearTimeout(settleTimer);
   settleTimer=setTimeout(()=>{moving=false;resize()},450);
 }
 function tick(t){
   busy=0;
   const d=motion.matches?1000:Math.min(48,Math.max(8,t-t0));t0=t;
   let rest=true;
   for(const [from,to,k] of [[angles,target,.013],[key,down,.031]]){
     for(let i=0;i<from.length;i++){
       from[i]+=(to[i]-from[i])*(1-Math.exp(-d*k));
       if(Math.abs(from[i]-to[i])>.00024)rest=false;
       else from[i]=to[i];
     }
   }
   glow*=Math.exp(-d*.012);
   if(glow<.008)glow=0;
   if(glDraw){fitCanvas();transform(angles);glDraw()}
   if(!rest||glow)request();
 }
 function request(){if(!busy && glDraw)busy=requestAnimationFrame(tick)}
 function fallback(){glDraw=null;el.classList.remove('ready');transform(pose)}
 async function init(){
   gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
   if(!gl) return;
   gl.disable(gl.DITHER);
   const pr=gl.createProgram();
   for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
     const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(pr,sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   }
   gl.linkProgram(pr);gl.useProgram(pr);
   if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
   const mesh=await geometry();
   function array(data){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)}
   array(mesh.xyz);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
   array(mesh.extra);gl.vertexAttribPointer(1,3,gl.SHORT,true,8,0);gl.vertexAttribPointer(2,1,gl.SHORT,false,8,6);
   for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,wordmark());
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
   const rot=gl.getUniformLocation(pr,'rotation'),press=gl.getUniformLocation(pr,'pressed'),led=gl.getUniformLocation(pr,'light');
   glDraw=()=>{
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.uniformMatrix3fv(rot,false,matrix(angles));
     gl.uniform4fv(press,key);gl.uniform1f(led,glow);
     gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_INT,0);
   };
   resize();
   el.classList.add('ready');
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 canvas.addEventListener('webglcontextrestored',()=>init().catch(fallback));
 init().catch(e=>{console.warn('Device poster active',e);fallback()});
 return {
  tilt(x,y){if(x||y)motionFrame();target=motion.matches?[...pose]:[pose[0]+y*.127,pose[1]+x*.136,pose[2]+x*.022];request()},
  press(id){if(id)motionFrame();down=({l:[-1,0,0,0],r:[1,0,0,0],u:[0,-1,0,0],d:[0,1,0,0],ok:[0,0,1,0],back:[0,0,0,1]})[id]||[0,0,0,0];if(id)glow=1;request()},
  flash(){glow=1;request()},
 };
}
window.flipperModel=mount;
})();
