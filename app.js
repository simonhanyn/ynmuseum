const $=s=>document.querySelector(s),on=(id,f)=>$('#'+id).onclick=f,e=exhibits[+location.hash.slice(1)]||exhibits[0],d=$('dialog'),c=$('#content')
$('#title').textContent=e.title;$('#fallback').src=e.book;$('#hall').style.backgroundImage='url('+e.room+')';$('.screen').style.backgroundImage='url('+e.poster+')';$('.num').textContent=String(exhibits.indexOf(e)+1).padStart(2,'0')
function show(html){d.classList.remove('reading');c.innerHTML=html;if(!d.open)d.showModal()}
on('close',()=>d.close());d.onclose=()=>{if(!d.open){d.classList.remove('reading');c.replaceChildren()}};d.onclick=a=>{if(a.target===d)d.close()}
on('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
if(!document.fullscreenEnabled)$('#full').hidden=true
on('info',()=>show('<h2>전시 안내</h2><p>책을 눌러 매뉴얼, 필사 예시, 포스터를 열어 보세요.</p><p>재생 버튼을 누르면 성경 필사 동영상이 열립니다.</p><p>동영상은 예시 안내 영상입니다.</p>'))
const docs=[['poster','2027 성경필사 포스터'],['manual','성경필사 요령 매뉴얼'],['psalms','시편 131–132편 성경필사 작성 예시']]
function library(){show('<h2>성경필사 자료</h2><div class="docs"></div>');for(const [file,label] of docs){const button=document.createElement('button');button.innerHTML='<img alt="" src="'+(file==='psalms'?'leaf-psalms-1':file)+'.jpg"><span>'+label+'</span>';button.onclick=()=>openDoc(file);$('.docs').append(button)}}
on('list',library);on('read',()=>openDoc())
on('qr',()=>show('<h2>모바일로 보기</h2><img src="qr.png?v=render-ynmuseum" alt="전시실 QR 코드"><p>휴대폰 카메라로 QR 코드를 스캔하세요.</p>'))
on('watch',()=>show('<video playsinline controls autoplay poster="'+e.poster+'" src="'+e.video+'"></video>'))
const kakao = /KAKAOTALK/i.test(navigator.userAgent)
function readVertical(file='poster', page=1){
  const pages = docs.flatMap(([name,label]) =>
    (name==='poster' ? [1] : [1,2]).map(number=>({name,label,number})))
  const start = pages.findIndex(item=>item.name===file && item.number===page)
  show('<section class="vertical-reader"><header><button class="catalog">자료 목록</button><span>성경필사</span></header><div class="paper-stack"></div></section>')
  d.classList.add('reading')
  $('.catalog').onclick = library
  const stack = $('.paper-stack')
  pages.forEach(({name,label,number},index)=>{
    const sheet = document.createElement('figure')
    const image = new Image()
    image.alt = label+' '+number+'쪽'
    image.src = 'leaf-'+name+'-'+number+'.jpg'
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
if(kakao || new URLSearchParams(location.search).get('view')==='read') readVertical()
function openDoc(file='poster'){
  if(kakao || matchMedia('(max-width: 800px), (pointer: coarse) and (orientation: portrait)').matches){
    readVertical(file)
    return
  }
  const spreads = docs.map(([name,label])=>{
    const sheet = document.createElement('div')
    sheet.className = 'sheet'
    const pages = name === 'poster' ? [1] : [1,2]
    for(const page of pages){
      const link = document.createElement('a')
      link.className = 'leaf'
      link.href = '?view=read'
      link.onclick = event=>{
        event.preventDefault()
        readVertical(name,page)
      }
      const image = new Image()
      image.alt = label+' '+page+'쪽'
      image.src = 'leaf-'+name+'-'+page+'.jpg'
      const caption = document.createElement('span')
      caption.textContent = label+' · 크게 보기'
      link.append(image,caption)
      sheet.append(link)
    }
    return sheet
  })
  show('<button class="back">← 자료 목록</button><div class="spread"></div><div class="controls"><button id="prev">← 이전</button><span id="count" aria-live="polite"></span><button id="next">다음 →</button></div>')
  $('.back').onclick = library
  const stage = $('.spread'), prev = $('#prev'), next = $('#next'), count = $('#count')
  let current = Math.max(0,docs.findIndex(([name])=>name===file))
  let busy = false
  function draw(){
    stage.replaceChildren(spreads[current])
    prev.disabled = current === 0
    next.disabled = current === spreads.length-1
    count.textContent = ['1','2–3','4–5'][current]+' / 5'
  }
  async function turn(direction){
    const target = current+direction
    if(busy || !spreads[target]) return
    busy = true
    stage.inert = true
    const from = spreads[current], to = spreads[target]
    try {
      if(!stage.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      await Promise.race([
        Promise.allSettled([...to.querySelectorAll('img')].map(img=>img.decode())),
        new Promise(resolve=>setTimeout(resolve,450))
      ])
      if(!stage.isConnected) return
      const easing = 'cubic-bezier(.35,.05,.2,1)'
      if(current===0 || target===0){
        stage.append(to)
        await to.animate([
          {opacity:0,transform:'translateX('+direction*3+'%)'},
          {opacity:1,transform:'translateX(0)'}
        ],{duration:330,easing}).finished
      } else {
        const side = direction>0 ? 1 : 0
        const flap = document.createElement('div')
        flap.className = direction>0 ? 'flap' : 'flap reverse'
        flap.append(from.children[side].cloneNode(true),to.children[1-side].cloneNode(true))
        stage.prepend(to)
        from.children[side].style.visibility = 'hidden'
        stage.append(flap)
        await flap.animate([
          {transform:'rotateY(0deg)'},
          {transform:'rotateY('+(-180*direction)+'deg)'}
        ],{duration:520,easing,fill:'forwards'}).finished
      }
    } catch(error){
      if(error.name!=='AbortError') console.warn(error)
    } finally {
      for(const leaf of from.children) leaf.style.visibility = ''
      current = target
      draw()
      stage.inert = false
      busy = false
    }
  }
  prev.onclick = ()=>turn(-1)
  next.onclick = ()=>turn(1)
  let start
  stage.ontouchstart = event=>{start=event.touches.length===1 ? event.touches[0] : null}
  stage.ontouchcancel = ()=>{start=null}
  stage.addEventListener('touchend',event=>{
    if(!start) return
    const end = event.changedTouches[0]
    const dx=end.clientX-start.clientX, dy=end.clientY-start.clientY
    start=null
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.3){
      if(event.cancelable) event.preventDefault()
      turn(dx<0 ? 1 : -1)
    }
  },{passive:false})
  draw()
}
document.onkeydown = event=>{
  if(!d.open || event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
  if(event.key==='ArrowRight') $('#next')?.click()
  if(event.key==='ArrowLeft') $('#prev')?.click()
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
let base=0,x=0;function resize(){engine.resize();let w=innerWidth,h=$('main').clientHeight;cam.orthoLeft=-w/2;cam.orthoRight=w/2;cam.orthoTop=h/2;cam.orthoBottom=-h/2;let r=$('#read').getBoundingClientRect();mesh.scaling.set(r.width,r.width,r.height);base=h/2-$("#read").offsetTop}
resize();addEventListener('resize',resize);addEventListener('pointermove',a=>{x=a.clientX/innerWidth-.5;$('#hall').style.translate=-x*12+'px 0'})
engine.runRenderLoop(()=>{let t=performance.now()/1000;mesh.position.y=base+6*Math.sin(t*1.4);mesh.rotation.y=.055*x;mesh.rotation.x=-Math.PI/2;$('#read').style.animation='none';$('#read').style.translate='0 '+(-6*Math.sin(t*1.4))+'px';s.render()})
}
