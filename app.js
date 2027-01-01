const $=s=>document.querySelector(s),on=(id,f)=>$('#'+id).onclick=f,e=exhibits[+location.hash.slice(1)]||exhibits[0],d=$('dialog'),c=$('#content')
$('#title').textContent=e.title;$('#fallback').src=e.book;$('#hall').style.backgroundImage='url('+e.room+')';$('.screen').style.backgroundImage='url('+e.poster+')';$('.num').textContent=String(exhibits.indexOf(e)+1).padStart(2,'0')
function show(html){d.classList.remove('reading');c.innerHTML=html;if(!d.open)d.showModal()}
on('close',()=>d.close());d.onclose=()=>{if(!d.open){d.classList.remove('reading');c.replaceChildren()}};d.onclick=a=>{if(a.target===d)d.close()}
on('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
if(!document.fullscreenEnabled)$('#full').hidden=true
on('info',()=>show('<h2>전시 안내</h2><p>책을 눌러 시편 필사 예시와 Q&A를 열어 보세요.</p><p>재생 버튼을 누르면 성경 필사 동영상이 열립니다.</p>'))
const label = '시편 131–132편 성경필사 작성 예시'
const pages = [
  {number:1,src:'manual-dec17-1.jpg',label},
  {number:2,src:'manual-dec17-2.jpg',label},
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
  const pdf=document.createElement('a')
  pdf.href='manual-dec17.pdf'
  pdf.textContent='PDF 열기'
  c.append(pdf)
}
on('list',library);on('read',()=>openDoc())
on('qr',()=>show('<h2>모바일로 보기</h2><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAuQAAALkAQAAAABv3x3IAAADtElEQVR4nO3dS9KbMBBG0a9TmcMOsv9lZQfSCjoDJPQCJ9j/wwq3By4wcMqlSVfLUmOuz4v44xNxCR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHf2bdOtjlcxWSYpmR/edPvblvx0dHR0dHf399MWrkCS5B8nsl3tJs+4h3Zxy6PjYN/x2dHR0dHT0N9B/duepLl1CPs1HkiSvjqJVp91jOWYeGXR0dHR09OvR59Uhom05VFJJny47f6KKmUcGHR0dHR39w/U0D7xK6U/WxV2KZuOc7xP6i4GOjo6Ojv5uel+vdrnStLikuG4XbKhcw+FjOWYeGXR0dHR09Bf1WC/rLV+XdUupXi0fjx772t+Ojo6Ojo7+Bro9nsw9+hvVFdd83C9UaoM+hujo6OjoN9NV75EJ6Q/VtJNGUl2W5iq1uzkp4eiWmUcGHR0dHR39epyvB07pNJq6v1FtOyqLgpegkzXCM48MOjo6Ojr6E9HVqymawrO+OaSrJwVq5808Mujo6Ojo6NfjsF717SOXqqVK1bY8WGWhsKmUtNSr6Ojo6Oh316u8avtcrm1ZMmfOYWlTXPes63laWEebbWYeGXR0dHR09CdiaAjswxRwN8lbr2VSvdKJeWB0dHR09Lvrh/2BS+PCulNwjtIaOBe3rmaCOOy3zjwy6Ojo6OjoL+n11pllL1DD3scwtzCUlN4Ol275bWfdgv+TkUFHR0dHR//HaP5fbSKdxlV18/1md023lmmMmUcGHR0dHR39elR5tZnaDXkV0uLN1O64jKmsWxpj5pFBR0dHR0d/SU8vLXd3999H3X73dUvRLM0Nq50qfqB/QqCjo6Ojo7+bfliv1qelclU7VVwq12Y/TlO5zjwy6Ojo6OjoT0S9z6Z0TwoPrh41Yjry2GeDjo6Ojn47vcmDY6SblrPdrd1RSDeTV9HR0dHR76n3fSHqOClf66OlbRNRUip5FR0dHR399nqTFtN30aykz7SWadlfc672FXEP9Q8PdHR0dHT0d9MP+y3VL4bL7zDvuiylKH2Z8hZX1i2ho6Ojo99YP3//qqS6F3/dY7+0idguhLzFtdvsOvXIoKOjo6OjX4+/5FWvjrZsujb1apVDu9bAkuYeGXR0dHR09OvR59WhmdJWh4ZcuVavkvOq1WF5YyvzwOjo6OjoN9abvBqH/vneXi2zv15917yEtYmZRwYdHR0dHf162GnP/A+IOPPIoKOjo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo7fxBwe8UOoQNhLDAAAAAElFTkSuQmCC" alt="전시실 QR 코드"><p>휴대폰 카메라로 QR 코드를 스캔하세요.</p>'))
const song = $('#song')
const toggleMusic = $('#toggleMusic')
const volume = $('#volume')
let audioContext, gain
let watching = false
let pausedByUser = false
let musicBlocked = false
let needsTilt = false
let requestingTilt = false
const tiltButton = $('#tilt')
const mobileReader = matchMedia('(max-width: 899px), (pointer: coarse) and (hover: none)')
mobileReader.addEventListener?.('change',updateStart)
function updateStart(){
  const needMusic = !mobileReader.matches && musicBlocked && !pausedByUser && !watching
  tiltButton.hidden = !needsTilt && !needMusic
  tiltButton.textContent = needsTilt ? (needMusic ? '음악·기울기 시작' : '기울기 허용') : '음악 시작'
  tiltButton.setAttribute('aria-label',tiltButton.textContent)
}
function updateMusicButton(){
  const playing = !song.paused && (!audioContext || audioContext.state==='running')
  if(playing || pausedByUser) musicBlocked = false
  updateStart()
  const action = playing ? '음악 일시정지' : '음악 재생'
  toggleMusic.setAttribute('aria-label', action)
  toggleMusic.title = action
  toggleMusic.classList.toggle('playing', playing)
}
const maxMusicLevel = mobileReader.matches ? 0.1 : 1
function musicLevel(){
  return maxMusicLevel * Number(volume.value) / 100
}
function changeVolume(){
  const level = musicLevel()
  if(gain) gain.gain.setTargetAtTime(level,audioContext.currentTime,0.015)
  else song.volume = level
  volume.setAttribute('aria-valuetext',volume.value+'%')
}
volume.oninput = ()=>{
  changeVolume()
  if(!pausedByUser) playBackground(true)
}
if(mobileReader.matches) volume.value = '50'
changeVolume()
toggleMusic.onclick = ()=>{
  if(toggleMusic.classList.contains('playing')){
    pausedByUser = true
    song.pause()
  } else {
    pausedByUser = false
    playBackground(true)
  }
  updateMusicButton()
}
song.onplaying = song.onpause = updateMusicButton
updateMusicButton()
async function playBackground(gesture = false){
  if(pausedByUser || watching || (!song.paused && (!audioContext || audioContext.state==='running'))) return
  try {
    if(Math.abs(song.volume-musicLevel())>.01 && !audioContext){
      const AudioEngine = window.AudioContext || window.webkitAudioContext
      if(AudioEngine){
        audioContext = new AudioEngine()
        audioContext.onstatechange = updateMusicButton
        gain = audioContext.createGain()
        gain.gain.value = musicLevel()
        audioContext.createMediaElementSource(song).connect(gain).connect(audioContext.destination)
      }
    }
    if(!gesture && audioContext?.state==='suspended'){
      musicBlocked = true
      updateStart()
      return
    }
    const ready = audioContext?.state==='suspended' ? audioContext.resume() : undefined
    await Promise.all([song.play(),ready])
    updateMusicButton()
  } catch(error){
    if(error.name==='NotAllowedError'){
      musicBlocked = true
      updateStart()
    } else if(error.name!=='AbortError') console.warn(error)
  }
}
let resumeAfterVideo = false
let filmUrl
async function loadFilm(player, status){
  const controller = new AbortController()
  d.addEventListener('close',()=>controller.abort(),{once:true})
  try {
    if(!filmUrl){
      let completed = 0
      const parts = await Promise.all(Array.from({length:e.video.parts},async (_,i)=>{
        const response = await fetch(e.video.prefix+String(i).padStart(2,'0')+'.bin',{signal:controller.signal})
        if(!response.ok) throw Error(response.status)
        const part = await response.blob()
        status.textContent = '영상 불러오는 중 '+Math.round(++completed/e.video.parts*100)+'%'
        return part
      }))
      const film = new Blob(parts,{type:'video/mp4'})
      if(film.size!==e.video.bytes) throw Error('Incomplete video')
      filmUrl = URL.createObjectURL(film)
    }
    if(!player.isConnected) return
    status.remove()
    player.src = filmUrl
    player.play().catch(()=>{ player.controls = true })
  } catch(error){
    if(controller.signal.aborted) return
    controller.abort()
    status.textContent = '영상을 닫고 다시 열어 주세요.'
  }
}
on('watch',()=>{
  resumeAfterVideo = !song.paused && !pausedByUser
  watching = true
  song.pause()
  show('<video playsinline controls poster="'+e.poster+'"></video><p role="status">영상 불러오는 중…</p>')
  loadFilm(c.querySelector('video'),c.querySelector('[role="status"]'))
})
d.addEventListener('close',()=>{
  if(watching && !d.open){
    watching = false
    if(resumeAfterVideo) playBackground(true)
  }
})
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.querySelector('main')
let origin, frame, x=0, y=0, goalX=0, goalY=0
function moveScene(){
  frame = 0
  x += (goalX-x)*0.095
  y += (goalY-y)*0.095
  root.style.setProperty('--px', x.toFixed(3)+'px')
  root.style.setProperty('--py', y.toFixed(3)+'px')
  if(Math.abs(goalX-x)+Math.abs(goalY-y)>.025) frame=requestAnimationFrame(moveScene)
}
function aim(dx,dy){
  const clamp = value=>Math.max(-1,Math.min(1,value))
  goalX = motion.matches ? 0 : clamp(dx)*Math.min(8,innerWidth*.01)
  goalY = motion.matches ? 0 : clamp(dy)*Math.min(5,innerHeight*.01)
  if(!frame) frame=requestAnimationFrame(moveScene)
}
function centerScene(){
  origin=null
  aim(0,0)
}
window.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse' && !d.open) aim(2*event.clientX/innerWidth-1,2*event.clientY/innerHeight-1)
})
document.documentElement.addEventListener('pointerleave',event=>{
  if(event.pointerType==='mouse') centerScene()
})
window.addEventListener('blur',centerScene)
window.addEventListener('orientationchange',centerScene)
motion.addEventListener?.('change',centerScene)
function tiltScene({beta,gamma}){
  if(d.open || motion.matches || !Number.isFinite(beta) || !Number.isFinite(gamma)) return
  if(!origin) origin={beta,gamma}
  const angle=(screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180
  const dx=(gamma-origin.gamma)/10, dy=(beta-origin.beta)/10
  aim(dx*Math.cos(angle)+dy*Math.sin(angle),dy*Math.cos(angle)-dx*Math.sin(angle))
}
const orientationAPI = window.DeviceOrientationEvent
const touchDevice = navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches
async function askTilt(gesture){
  if(requestingTilt || !needsTilt) return
  requestingTilt = true
  try{
    const result = await orientationAPI.requestPermission()
    needsTilt = result !== 'granted'
    if(result==='denied' && gesture) {
      needsTilt = false
      show('<h2>기울기 권한</h2><p>브라우저에서 동작 및 방향 센서 접근을 허용한 후 새로 열어 주세요.</p>')
    }
  } catch(error){
    needsTilt = true
  } finally {
    requestingTilt = false
    updateStart()
  }
}
if(orientationAPI && touchDevice && !motion.matches){
  window.addEventListener('deviceorientation',event=>{
    if(!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return
    if(needsTilt){
      needsTilt = false
      updateStart()
    }
    tiltScene(event)
  })
  needsTilt = typeof orientationAPI.requestPermission==='function'
  if(needsTilt) askTilt(false)
}
function activate(event){
  if(event.target.closest?.('#watch,video,#toggleMusic,#volume') || watching) return
  if(!pausedByUser && (song.paused || musicBlocked)) playBackground(true)
  if(needsTilt && (event.target.closest?.('#tilt') || !event.target.closest?.('button, a, input, dialog'))) askTilt(true)
}
document.addEventListener('click',activate,true)
document.addEventListener('keydown',event=>{
  if(!event.repeat && event.key==='Enter' && event.target===document.body) activate(event)
})
song.autoplay = true
playBackground()
updateStart()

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
let base=0
function resize(){
  const w = innerWidth, h = $('main').clientHeight
  const density = Math.max(1.25, window.devicePixelRatio || 1)
  const scale = Math.max(1, Math.min(density, 2, Math.sqrt(6000000 / (w*h))))
  engine.setHardwareScalingLevel(1 / scale)
  engine.resize()
  cam.orthoLeft=-w/2;cam.orthoRight=w/2;cam.orthoTop=h/2;cam.orthoBottom=-h/2;let r=$('#read').getBoundingClientRect();mesh.scaling.set(r.width,r.width,r.height);base=h/2-$("#read").offsetTop}
resize();addEventListener('resize',resize)
engine.runRenderLoop(()=>{let t=performance.now()/1000;mesh.position.y=base+6*Math.sin(t*1.4);mesh.rotation.y=.003*x;mesh.rotation.x=-Math.PI/2;$('#read').style.animation='none';$('#read').style.translate='0 '+(-6*Math.sin(t*1.4))+'px';s.render()})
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
