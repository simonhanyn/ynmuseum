const $=s=>document.querySelector(s),on=(id,f)=>$('#'+id).onclick=f,e=exhibits[+location.hash.slice(1)]||exhibits[0],d=$('dialog'),c=$('#content')
$('#title').textContent=e.title;$('#fallback').src=e.book;$('#hall').style.backgroundImage='url('+e.room+')';$('.screen').style.backgroundImage='url('+e.poster+')';$('.num').textContent=String(exhibits.indexOf(e)+1).padStart(2,'0')
function show(html){d.classList.remove('reading');c.innerHTML=html;if(!d.open)d.showModal()}
on('close',()=>d.close());d.onclose=()=>{if(!d.open){d.classList.remove('reading');c.replaceChildren()}};d.onclick=a=>{if(a.target===d)d.close()}
on('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
if(!document.fullscreenEnabled)$('#full').hidden=true
on('info',()=>show('<h2>Exhibit guide</h2><p>Open the book to read the ESV handwriting example for Psalms 131–132.</p><p>Select the video kiosk to watch the Bible handwriting video.</p>'))
const label = 'Psalms 131–132 · ESV Handwriting Example'
const pages = [
  {number:1,src:'manual-dec17-1.jpg',label},
  {number:2,src:'manual-dec17-2.jpg',label},
]
function library(){
  show('<h2>Handwriting resources</h2><div class="docs"></div>')
  for(const item of [pages[0]]){
    const button = document.createElement('button')
    button.innerHTML = '<img alt="" src="'+item.src+'"><span>'+item.label+'</span>'
    button.onclick = ()=>openDoc(item.number)
    $('.docs').append(button)
  }
  const pdf=document.createElement('a')
  pdf.href='manual-dec17.pdf'
  pdf.textContent='Open PDF'
  c.append(pdf)
}
on('list',library);on('read',()=>openDoc())
on('qr',()=>show('<h2>View on mobile</h2><img src="qr-en.png" alt="English exhibition QR code"><p>Scan the QR code with your phone camera.</p>'))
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
  tiltButton.textContent = needsTilt ? (needMusic ? 'Enable music & tilt' : 'Allow tilt') : 'Start music'
  tiltButton.setAttribute('aria-label',tiltButton.textContent)
}
function updateMusicButton(){
  const playing = !song.paused && (!audioContext || audioContext.state==='running')
  if(playing || pausedByUser) musicBlocked = false
  updateStart()
  const action = playing ? 'Pause music' : 'Play music'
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
        status.textContent = 'Loading video '+Math.round(++completed/e.video.parts*100)+'%'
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
    status.textContent = 'Close and reopen the video to retry.'
  }
}
on('watch',()=>{
  resumeAfterVideo = !song.paused && !pausedByUser
  watching = true
  song.pause()
  show('<video playsinline controls poster="'+e.poster+'"></video><p role="status">Loading video…</p>')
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
      show('<h2>Motion access</h2><p>Allow motion and orientation access in your browser, then reopen the exhibition.</p>')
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
  show('<section class="vertical-reader"><header><button class="catalog">← Book</button><span>Bible Handwriting</span></header><div class="paper-stack"></div></section>')
  d.classList.add('reading')
  const back = $('.catalog')
  if(direct){
    back.textContent = '← Exhibit'
    back.onclick = ()=>d.close()
  } else {
    back.onclick = ()=>openDoc(page)
  }
  const stack = $('.paper-stack')
  pages.forEach(({src,number,label},index)=>{
    const sheet = document.createElement('figure')
    const image = new Image()
    image.alt = label+' · Page '+number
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
  show('<div class="bookbar"><button class="back">← Library</button></div><div class="spread"><div class="sheet"></div></div>')
  $('.back').onclick = library
  const sheet = $('.sheet')
  for(const {src,number,label} of pages){
    const button = document.createElement('button')
    button.className = 'leaf'
    button.onclick = ()=>readVertical(number)
    const image = new Image()
    image.src = src
    image.alt = label+' · Page '+number
    const caption = document.createElement('span')
    caption.textContent = 'Page '+number+' · Enlarge'
    button.append(image,caption)
    sheet.append(button)
  }
}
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
