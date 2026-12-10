const $=s=>document.querySelector(s),on=(id,f)=>$('#'+id).onclick=f,e=exhibits[+location.hash.slice(1)]||exhibits[0],d=$('dialog'),c=$('#content')
$('#title').textContent=e.title;$('#fallback').src=e.book;$('#hall').style.backgroundImage='url('+e.room+')';$('.screen').style.backgroundImage='url('+e.poster+')';$('.num').textContent=String(exhibits.indexOf(e)+1).padStart(2,'0')
function show(html){d.classList.remove('reading');c.innerHTML=html;if(!d.open)d.showModal()}
on('close',()=>d.close());d.onclose=()=>{if(!d.open){d.classList.remove('reading');c.replaceChildren()}};d.onclick=a=>{if(a.target===d)d.close()}
on('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
if(!document.fullscreenEnabled)$('#full').hidden=true
on('info',()=>show('<h2>전시 안내</h2><p>책을 눌러 시편 필사 예시와 Q&A를 열어 보세요.</p><p>재생 버튼을 누르면 성경 필사 동영상이 열립니다.</p><p>동영상은 예시 안내 영상입니다.</p>'))
const label = '시편 131–132편 성경필사 작성 예시'
const pages = [
  {number:1,src:'leaf-psalms-1.jpg',label},
  {number:2,src:'leaf-psalms-2.jpg',label},
  {number:3,src:'handwriting-qa.webp',label:'성경필사 Q&A'}
]
function library(){
  show('<h2>성경필사 자료</h2><div class="docs"></div>')
  for(const item of [pages[0],pages[2]]){
    const button = document.createElement('button')
    button.innerHTML = '<img alt="" src="'+item.src+'"><span>'+item.label+'</span>'
    button.onclick = ()=>openDoc(item.number)
    $('.docs').append(button)
  }
}
on('list',library);on('read',()=>openDoc())
on('qr',()=>show('<h2>모바일로 보기</h2><img src="qr.png?v=render-ynmuseum" alt="전시실 QR 코드"><p>휴대폰 카메라로 QR 코드를 스캔하세요.</p>'))
const song = $('#song')
const volume = $('#volume')
const playMusic = $('#musicPlay')
const stopMusic = $('#musicStop')
let context, gain
function setVolume(){
  const value = Number(volume.value)/100
  if(gain) gain.gain.setTargetAtTime(value,context.currentTime,0.015)
  else song.volume = value
  volume.setAttribute('aria-valuetext',volume.value+'%')
}
volume.oninput = setVolume
setVolume()
stopMusic.disabled = true
let autoPending = true
let resumeSong = false
let attempt = 0
function updatePlayer(){
  const audible = !song.paused && (!context || context.state === 'running')
  playMusic.disabled = audible
  stopMusic.disabled = !audible && !autoPending
  if(audible){
    autoPending = false
    $('#track').textContent = '참된교회'
  }
}
async function startMusic(gesture = false){
  const id = ++attempt
  try {
    const AudioEngine = window.AudioContext || window.webkitAudioContext
    if(!context && AudioEngine && Math.abs(song.volume-volume.value/100)>.01){
      context = new AudioEngine()
      gain = context.createGain()
      gain.gain.value = Number(volume.value)/100
      context.createMediaElementSource(song).connect(gain).connect(context.destination)
      context.onstatechange = updatePlayer
    }
    if(context && context.state !== 'running' && !gesture){
      $('#track').textContent = '터치해 재생'
      return
    }
    const ready = context && context.state !== 'running' ? context.resume() : undefined
    await Promise.all([song.play(),ready])
    if(id===attempt) updatePlayer()
  } catch(error){
    if(id!==attempt || error.name==='AbortError') return
    $('#track').textContent = error.name==='NotAllowedError' ? '눌러서 재생' : '재생 오류'
    updatePlayer()
  }
}
playMusic.onclick = ()=>startMusic(true)
stopMusic.onclick = ()=>{
  attempt++
  autoPending = false
  resumeSong = false
  song.pause()
  song.currentTime = 0
  $('#track').textContent = '참된교회'
  updatePlayer()
}
song.onplaying = updatePlayer
song.onpause = updatePlayer
d.addEventListener('close',()=>{
  if(resumeSong && !d.open){
    resumeSong = false
    autoPending = true
    startMusic(true)
  }
})
on('watch',()=>{
  resumeSong = autoPending || !song.paused
  autoPending = false
  attempt++
  song.pause()
  show('<video playsinline controls autoplay poster="'+e.poster+'" src="'+e.video+'"></video>')
})
function unlockMusic(event){
  if(!autoPending || event.target.closest?.('#watch, #musicPlay, #musicStop, video')) return
  if(event.type==='keydown' && (event.repeat || event.metaKey || event.ctrlKey || event.altKey)) return
  if(event.type==='pointerdown' && event.pointerType!=='mouse') return
  startMusic(true)
}
for(const type of ['pointerdown','touchend','pointerup','click','keydown']){
  document.addEventListener(type,unlockMusic,{capture:true,passive:true})
}
startMusic()
const mobileReader = matchMedia('(max-width: 899px), (pointer: coarse) and (hover: none)')
function readVertical(page, direct = false){
  const start = page-1
  show('<section class="vertical-reader"><header><button class="catalog">← 책으로</button><span>성경필사</span></header><div class="paper-stack"></div></section>')
  d.classList.add('reading')
  const back = $('.catalog')
  if(direct){
    back.textContent = '← 메인으로'
    back.onclick = ()=>d.close()
  } else {
    back.onclick = ()=>openDoc(page)
  }
  const stack = $('.paper-stack')
  pages.forEach(({src,number,label},index)=>{
    const sheet = document.createElement('figure')
    const image = new Image()
    image.alt = label+' '+number+'쪽'
    image.width = number===3 ? 1024 : 1100
    image.height = number===3 ? 1536 : 1700
    image.src = src
    const caption = document.createElement('figcaption')
    caption.textContent = label+' · '+(index+1)+' / '+pages.length
    sheet.append(caption,image)
    stack.append(sheet)
  })
  const target = stack.children[Math.max(start,0)]
  const align = ()=>{stack.scrollTop = target.offsetTop}
  align()
  if(start>0){
    const cancel = ()=>{active=false}
    let active=true
    for(const type of ['touchstart','pointerdown','wheel','keydown']){
      stack.addEventListener(type,cancel,{once:true})
    }
    for(const image of stack.querySelectorAll('img')){
      image.addEventListener('load',()=>{if(active && stack.isConnected) align()},{once:true})
    }
  }
}
function openDoc(page=1){
  if(mobileReader.matches) return readVertical(page, true)
  const qa = page===3
  show('<div class="bookbar"><button class="back">← 자료 목록</button><button class="turn"></button></div><div class="spread"><div class="sheet"></div></div>')
  $('.back').onclick = library
  const turn = $('.turn')
  turn.textContent = qa ? '← 필사 예시' : 'Q&A →'
  turn.onclick = ()=>openDoc(qa ? 1 : 3)
  const sheet = $('.sheet')
  for(const {src,number,label} of qa ? pages.slice(2) : pages.slice(0,2)){
    const button = document.createElement('button')
    button.className = 'leaf'
    button.onclick = ()=>readVertical(number)
    const image = new Image()
    image.src = src
    image.alt = label+' '+number+'쪽'
    const caption = document.createElement('span')
    caption.textContent = (qa ? 'Q&A' : number+'쪽')+' · 크게 보기'
    button.append(image,caption)
    sheet.append(button)
  }
  let start
  sheet.ontouchstart = event=>{start=event.touches.length===1 ? event.touches[0] : null}
  sheet.addEventListener('touchend',event=>{
    if(!start) return
    const end=event.changedTouches[0], dx=end.clientX-start.clientX
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(end.clientY-start.clientY) && (qa ? dx>0 : dx<0)){
      event.preventDefault()
      turn.click()
    }
  },{passive:false})
}
document.addEventListener('keydown',event=>{
  if(!d.open || event.repeat || event.altKey || event.metaKey) return
  const sheet = $('.sheet')
  if(sheet && event.key===(sheet.children.length===1 ? 'ArrowLeft' : 'ArrowRight')) $('.turn').click()
})
function scene3d(){
const B=BABYLON;if(!B.Engine.isSupported())return
let engine=new B.Engine($('#world'),true,{alpha:true}),s=new B.Scene(engine),cam=new B.FreeCamera('eye',new B.Vector3(0,0,-1000),s)
s.clearColor=new B.Color4(0,0,0,0);cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA
let mesh=B.MeshBuilder.CreateGround('folio',{width:1,height:1,subdivisions:60,updatable:true},s),verts=mesh.getVerticesData('position')
for(let k=0;k<verts.length;k+=3)verts[k+1]=.003*Math.sin(Math.abs(verts[k])*6.28)
mesh.updateVerticesData('position',verts);mesh.rotation.x=-Math.PI/2
let m=mesh.material=new B.StandardMaterial('vellum',s);m.disableLighting=true;m.emissiveColor=B.Color3.White();m.backFaceCulling=false
let tex=m.diffuseTexture=new B.Texture(e.book,s,false,true,3,()=>{$('#fallback').style.opacity='0'});tex.hasAlpha=true;m.useAlphaFromDiffuseTexture=true
let base=0,x=0
function resize(){
  const w = innerWidth, h = $('main').clientHeight
  const density = Math.max(1.25, window.devicePixelRatio || 1)
  const scale = Math.max(1, Math.min(density, 2, Math.sqrt(6000000 / (w*h))))
  engine.setHardwareScalingLevel(1 / scale)
  engine.resize()
  cam.orthoLeft=-w/2;cam.orthoRight=w/2;cam.orthoTop=h/2;cam.orthoBottom=-h/2;let r=$('#read').getBoundingClientRect();mesh.scaling.set(r.width,r.width,r.height);base=h/2-$("#read").offsetTop}
resize();addEventListener('resize',resize);addEventListener('pointermove',a=>{x=a.clientX/innerWidth-.5;$('#hall').style.translate=-x*12+'px 0'})
engine.runRenderLoop(()=>{let t=performance.now()/1000;mesh.position.y=base+6*Math.sin(t*1.4);mesh.rotation.y=.055*x;mesh.rotation.x=-Math.PI/2;$('#read').style.animation='none';$('#read').style.translate='0 '+(-6*Math.sin(t*1.4))+'px';s.render()})
}

function lightDust(){
  const layer = $('#dust')
  const count = Math.min(95,Math.round(innerWidth/19)+18)
  for(let i=0;i<count;i++){
    const mote = document.createElement('i')
    const size = 0.7+Math.random()*1.6
    mote.style.left = Math.random()*100+'%'
    mote.style.top = Math.random()*100+'%'
    mote.style.width = mote.style.height = size+'px'
    mote.style.setProperty('--drift',Math.random()*84-42+'px')
    mote.style.animationDuration = 12+Math.random()*17+'s'
    mote.style.animationDelay = -Math.random()*30+'s'
    layer.append(mote)
  }
}
lightDust()
