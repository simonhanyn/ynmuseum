const $=s=>document.querySelector(s),on=(id,f)=>$('#'+id).onclick=f,e=exhibits[+location.hash.slice(1)]||exhibits[0],d=$('dialog'),c=$('#content')
$('#title').textContent=e.title;$('#fallback').src=e.book;$('#hall').style.backgroundImage='url('+e.room+')';$('.screen').style.backgroundImage='url('+e.poster+')';$('.num').textContent=String(exhibits.indexOf(e)+1).padStart(2,'0')
function show(html){c.innerHTML=html;d.showModal()}
on('close',()=>d.close());d.onclose=()=>c.replaceChildren();d.onclick=a=>{if(a.target===d)d.close()}
on('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
if(!document.fullscreenEnabled)$('#full').hidden=true
on('info',()=>show('<h2>전시 안내</h2><p>책을 눌러 매뉴얼, 필사 예시, 포스터를 열어 보세요.</p><p>재생 버튼을 누르면 성경 필사 동영상이 열립니다.</p><p>동영상은 예시 안내 영상입니다.</p>'))
const docs=[['manual','성경필사 요령 매뉴얼'],['poster','2027 성경필사 포스터'],['psalms','시편 131–132편 성경필사 작성 예시']]
function library(){show('<h2>성경필사 자료</h2><div class="docs"></div>');for(const [file,label] of docs){const button=document.createElement('button');button.innerHTML='<img alt="" src="'+(file==='psalms'?'leaf-psalms-1':file)+'.jpg"><span>'+label+'</span>';button.onclick=()=>openDoc(file+'.pdf');$('.docs').append(button)}}
on('list',library);on('read',()=>openDoc())
on('qr',()=>show('<h2>모바일로 보기</h2><img src="qr.png" alt="전시실 QR 코드"><p>휴대폰 카메라로 QR 코드를 스캔하세요.</p>'))
on('watch',()=>show('<video playsinline controls autoplay poster="'+e.poster+'" src="'+e.video+'"></video>'))
const leaves=[['manual',1,docs[0][1]],['manual',2,docs[0][1]],['poster',1,docs[1][1]],null,['psalms',1,docs[2][1]],['psalms',2,docs[2][1]]]
function openDoc(file='manual.pdf'){
const startPage=leaves.findIndex(leaf=>leaf?.[0]+'.pdf'===file)
const lastSpread=leaves.length-2
let n=Math.max(0,startPage-startPage%2),busy=false
show('<button class="back">← 자료 목록</button><div class="spread"></div><div class="controls"><button id="prev">← 이전</button><span id="count"></span><button id="next">다음 →</button></div>')
$('.back').onclick=library
let s=$('.spread'),prev=$('#prev'),next=$('#next')
function leaf(i){if(!leaves[i])return '<div class="leaf" aria-hidden="true"></div>';let [f,p,label]=leaves[i];return '<a class="leaf" href="'+f+'.pdf#page='+p+'" target="_blank" rel="noopener"><img src="leaf-'+f+'-'+p+'.jpg" alt="'+label+' '+p+'쪽"><span>'+label+' ↗</span></a>'}
function draw(){s.innerHTML=leaf(n)+leaf(n+1);prev.disabled=n===0;next.disabled=n===lastSpread;const page=leaves.slice(0,n).filter(Boolean).length+1;$('#count').textContent=(leaves[n+1]?page+'–'+(page+1):page)+' / '+leaves.filter(Boolean).length}
async function turn(dir){
if(busy||n+dir<0||n+dir>lastSpread)return
busy=true
let old=s.children[dir>0?1:0].cloneNode(true);n+=dir;draw()
let flap=document.createElement('div');flap.className='flap '+(dir>0?'forward':'reverse')
flap.append(old,s.children[dir>0?0:1].cloneNode(true));s.append(flap)
await flap.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+(-dir*90)+'deg)'}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:680,easing:'ease-in-out',fill:'forwards'}).finished
flap.remove();busy=false
}
prev.onclick=()=>turn(-2);next.onclick=()=>turn(2);draw()
let start;s.ontouchstart=x=>{start=x.touches[0].clientX};s.ontouchend=x=>{let dx=x.changedTouches[0].clientX-start;if(Math.abs(dx)>45){x.preventDefault();turn(dx<0?2:-2)}}
for(let [f,p] of leaves.filter(Boolean))new Image().src='leaf-'+f+'-'+p+'.jpg'
}
document.onkeydown=x=>{if(x.key==='ArrowRight')$('#next')?.click();if(x.key==='ArrowLeft')$('#prev')?.click()}
function scene3d(){
const B=BABYLON;if(!B.Engine.isSupported())return
let engine=new B.Engine($('#world'),true,{alpha:true}),s=new B.Scene(engine),cam=new B.FreeCamera('eye',new B.Vector3(0,0,-1000),s)
s.clearColor=new B.Color4(0,0,0,0);cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA
let mesh=B.MeshBuilder.CreateGround('folio',{width:1,height:1,subdivisions:60,updatable:true},s),verts=mesh.getVerticesData('position')
for(let k=0;k<verts.length;k+=3)verts[k+1]=.003*Math.sin(Math.abs(verts[k])*6.28)
mesh.updateVerticesData('position',verts);mesh.rotation.x=-Math.PI/2
let m=mesh.material=new B.StandardMaterial('vellum',s);m.disableLighting=true;m.emissiveColor=B.Color3.White();m.backFaceCulling=false
let tex=m.diffuseTexture=new B.Texture(e.book,s,false,true,3,()=>{$('#fallback').style.opacity='0'});tex.hasAlpha=true;m.useAlphaFromDiffuseTexture=true
let base=0,x=0;function resize(){engine.resize();let w=innerWidth,h=$('main').clientHeight;cam.orthoLeft=-w/2;cam.orthoRight=w/2;cam.orthoTop=h/2;cam.orthoBottom=-h/2;let r=$('#read').getBoundingClientRect();mesh.scaling.set(r.width,r.width,r.height);base=h/2-$("#read").offsetTop}
resize();addEventListener('resize',resize);addEventListener('pointermove',a=>{x=a.clientX/innerWidth-.5;$('#hall').style.translate=-x*12+'px 0'})
engine.runRenderLoop(()=>{let t=performance.now()/1000;mesh.position.y=base+6*Math.sin(t*1.4);mesh.rotation.y=.055*x;mesh.rotation.x=-Math.PI/2;$('#read').style.animation='none';$('#read').style.translate='0 '+(-6*Math.sin(t*1.4))+'px';s.render()})
}
