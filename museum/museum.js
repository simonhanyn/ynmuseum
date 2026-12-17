const canvas = document.querySelector('canvas')
const buttons = document.querySelectorAll('nav button')
const labels = [
  ['PHOTO GALLERY','사진관','전시 준비 중'],
  ['YOUNG NAK · TORONTO','디지털 역사관','창립 50주년 기념 전시'],
  ['FILM GALLERY','영상관','전시 준비 중']
]
const muralWidth = 550
const pierWidth = 76
const bay = muralWidth + pierWidth
const focal = 310
const clamp = (x,min,max)=>Math.max(min,Math.min(max,x))
const rooms = [-1,0,1]
let position=0, destination=0, pointer, scale, render, frame, lastTime
const image = new Image()
const signs = rooms.map(room=>{
  const original = document.querySelector('section')
  const sign = room===-1 ? original : original.cloneNode(true)
  sign.removeAttribute('aria-live')
  sign.style.opacity=room===0?'1':'0'
  labels[room+1].forEach((text,i)=>sign.children[i].textContent=text)
  if(sign!==original) document.body.append(sign)
  return sign
})

// Each outline is in the 550 x 310 reference view. Every part has a
// single depth, so translating the camera cannot shear its printed stonework.
function architecture(mural){
  const parts=[]
  function part(name,z,x,y,w,h,path,paint){
    const surface=document.createElement('canvas')
    surface.width=Math.ceil(w*mural.width/muralWidth)
    surface.height=Math.ceil(h*mural.height/310)
    const ctx=surface.getContext('2d')
    ctx.scale(surface.width/w,surface.height/h)
    ctx.translate(-x,-y)
    if(path)ctx.clip(new Path2D(path))
    if(paint)paint(ctx)
    else ctx.drawImage(mural,0,0,muralWidth,310)
    parts.push({name,z,x,y,w,h,surface})
  }

  // Extend the dark wall behind the opening so a moving arch reveals
  // masonry rather than a second copy of the arch.
  part('rear-wall',373,0,0,550,244,null,ctx=>{
    ctx.drawImage(mural,405,425,850,245,0,0,550,244)
    ctx.clip(new Path2D('M117 240 L117 125 C148 -24 400 -24 429 125 L429 240 Z'))
    ctx.drawImage(mural,0,0,550,310)
    ctx.drawImage(mural,405,650,850,38,117,227,312,13)
  })
  part('paving',316,-12,236,574,74,null,ctx=>{
    ctx.drawImage(mural,0,840,mural.width,94,-12,236,574,74)
    ctx.drawImage(mural,0,236*mural.height/310,mural.width,74*mural.height/310,0,236,550,74)
    // Cover the hidden section of floor under the independent plinth.
    ctx.drawImage(mural,0,276*mural.height/310,mural.width,32*mural.height/310,142,236,271,39)
  })
  part('arch',310,54,0,444,132,
    'M54 0 H498 V132 H431 C408 -27 145 -27 117 132 H54 Z')
  part('left-support',310,54,119,70,125,
    'M54 119 H114 L124 126 L117 142 V229 H121 V244 H54 Z')
  part('right-support',310,424,119,73,125,
    'M497 119 H433 L424 126 L431 142 V229 H427 V244 H497 Z')
  part('left-pottery',309,0,0,74,264,
    'M0 0 H72 L65 60 L74 66 V76 L65 87 V234 L71 245 V259 L0 264 Z')
  part('right-pottery',309,481,0,69,264,
    'M550 0 H497 L490 60 L481 66 V76 L490 87 V234 L484 245 V259 L550 264 Z')
  part('plinth',298,143,227,269,48,
    'M144 263 L145 237 C145 226 409 222 410 237 L411 263 Q292 286 144 263 Z')
  return parts
}

// Each block has a separately textured front, two returns and projecting trim.
const blocks=[]
function pier(x){
  function course(top,bottom,width,z,tone){
    blocks.push({x,top,bottom,width,z,tone})
  }
  course(-5,315,pierWidth,310,.58)
  for(let i=0;i<8;i++)course(35+i*26,61+i*26,48,270, .74+.05*Math.cos(i*4))
  for(const [a,b,w,z,t] of [
    [-50,13,80,247,.65],[13,19,94,239,1.1],[19,29,82,245,.86],
    [29,34,72,249,.64],[34,38,69,251,1.15],[239,246,72,249,1.1],
    [246,259,78,246,.76],[259,264,88,241,1.05],[264,289,94,238,.72],
    [289,297,104,233,.87]
  ])course(a,b,w,z,t)
}
for(const index of [-1.5,-.5,.5,1.5])pier(index*bay)

function stoneTexture(){
  const tile=document.createElement('canvas')
  tile.width=320
  tile.height=128
  const ctx=tile.getContext('2d')
  ctx.drawImage(image,0,0,image.width*.09,image.height*.145,0,0,320,128)
  const glow=ctx.createLinearGradient(0,0,320,0)
  glow.addColorStop(0,'#ffad4477')
  glow.addColorStop(.2,'#ffb65320')
  glow.addColorStop(.8,'#210c0344')
  glow.addColorStop(1,'#f18f3255')
  ctx.fillStyle=glow
  ctx.fillRect(0,0,320,128)
  ctx.fillStyle='#ffcf8177'
  ctx.fillRect(0,0,320,4)
  ctx.fillStyle='#150903aa'
  ctx.fillRect(0,119,320,9)
  return tile
}

// Light the clay within each niche, retaining the source photograph's grain.
function illuminatePottery(){
  const surface=document.createElement('canvas')
  surface.width=image.width
  surface.height=image.height
  const ctx=surface.getContext('2d')
  ctx.drawImage(image,0,0)
  ctx.save()
  ctx.scale(image.width/muralWidth,image.height/310)
  for(const x of [19,532]){
    for(const y of [141,205]){
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(.78,1)
      const light=ctx.createRadialGradient(0,0,8,0,0,36)
      light.addColorStop(0,'#ffdeb7')
      light.addColorStop(1,'#ffdeb700')
      ctx.globalCompositeOperation='color-dodge'
      ctx.globalAlpha=.29
      ctx.fillStyle=light
      ctx.fillRect(-36,-36,72,72)
      ctx.restore()
    }
  }
  ctx.restore()
  return surface
}

function webGL(tile,parts){
  const B=BABYLON
  const engine=new B.Engine(canvas,true)
  const scene=new B.Scene(engine)
  scene.clearColor=new B.Color4(.085,.044,.02,1)
  const camera=new B.FreeCamera('dolly',B.Vector3.Zero(),scene)
  for(const {name,z,x,y,w,h,surface} of parts){
    const material=new B.StandardMaterial(name,scene)
    material.disableLighting=true
    material.emissiveColor=B.Color3.White()
    const map=new B.DynamicTexture(name,surface,scene,true)
    map.hasAlpha=true
    map.update()
    material.diffuseTexture=map
    material.transparencyMode=B.Material.MATERIAL_ALPHATEST
    for(const room of rooms){
      const plane=B.MeshBuilder.CreatePlane(room+'-'+name,{width:w*z/focal,height:h*z/focal},scene)
      plane.position.set(room*bay+(x+w/2-275)*z/focal,(155-y-h/2)*z/focal,z)
      plane.material=material
      plane.alphaIndex=parts.findIndex(part=>part.name===name)
    }
  }
  const texture=new B.DynamicTexture('ashlar',tile,scene,true)
  texture.update()
  const light=new B.HemisphericLight('skylight',new B.Vector3(-.4,1,-.55),scene)
  light.groundColor=new B.Color3(.49,.35,.24)
  light.intensity=1.35
  for(const [index,block] of blocks.entries()){
    const {width,z,x,top,bottom,tone}=block
    const box=B.MeshBuilder.CreateBox('pier-'+x+'-course-'+index,{width,height:bottom-top,depth:Math.max(.2,310-z)},scene)
    box.position.set(x,155-(top+bottom)/2,(310+z)/2)
    const material=new B.StandardMaterial('chisel',scene)
    material.diffuseTexture=texture
    material.diffuseColor=new B.Color3(tone,tone,tone)
    material.specularColor=B.Color3.Black()
    box.material=material
  }
  scene.executeWhenReady(()=>requestAnimationFrame(()=>scene.render()))
  return ()=>{
    engine.resize()
    camera.fov=2*Math.atan(innerHeight/(2*scale*focal))
    camera.position.x=position
    scene.render()
  }
}

// Same fixed-axis projection on devices without WebGL.
function software(tile,parts){
  const ctx=canvas.getContext('2d')
  return ()=>{
    const ratio=Math.min(devicePixelRatio,1.5)
    if(canvas.width!==Math.round(innerWidth*ratio)||canvas.height!==Math.round(innerHeight*ratio)){
      canvas.width=Math.round(innerWidth*ratio)
      canvas.height=Math.round(innerHeight*ratio)
    }
    ctx.setTransform(scale*ratio,0,0,scale*ratio,canvas.width/2,canvas.height/2)
    ctx.fillStyle='#190d06'
    ctx.fillRect(-1500,-200,3000,400)
    for(const {surface,x,y,w,h,z} of parts){
      for(const room of rooms){
        const left=x-275+(room*bay-position)*focal/z
        if(left>innerWidth/scale/2 || left+w < -innerWidth/scale/2)continue
        ctx.drawImage(surface,left,y-155,w,h)
      }
    }
    for(const {x,width,top,bottom,z,tone} of blocks){
      const left=x-position-width/2,right=left+width,k=focal/z
      const side=left>0?left:right
      if(left>0||right<0){
        const start=Math.min(side,k*side)
        ctx.drawImage(tile,start,top-155,Math.abs(side*(k-1)),bottom-top)
        ctx.fillStyle='#180b0499'
        ctx.fillRect(start,top-155,Math.abs(side*(k-1)),bottom-top)
      }
      ctx.filter='brightness('+tone+')'
      ctx.drawImage(tile,left*k,(top-155)*k,width*k,(bottom-top)*k+.3)
      ctx.filter='none'
    }
  }
}

function animate(time){
  const delta=Math.min(65,time-lastTime||16)
  lastTime=time
  position+=(destination-position)*(1-Math.exp(-delta/(pointer?48:155)))
  if(Math.abs(destination-position)<.08)position=destination
  render()
  signs.forEach((sign,i)=>{
    const dx=((i-1)*bay-position)*scale*focal/373
    sign.style.translate=dx+'px 0'
    sign.style.opacity=clamp(1.4-Math.abs(dx)/(innerWidth*.44),0,1)
    sign.setAttribute('aria-hidden',String(i-1!==Math.round(position/bay)))
  })
  buttons.forEach(button=>button.setAttribute('aria-current',String(+button.dataset.room===Math.round(position/bay))))
  frame=position===destination?null:requestAnimationFrame(animate)
}
function draw(){
  if(render&&!frame)frame=requestAnimationFrame(animate)
}
function resize(){
  scale=Math.max(innerHeight/300,innerWidth/680)
  draw()
}
function move(x){
  destination=clamp(x,-bay,bay)
  draw()
}
buttons.forEach(button=>button.onclick=()=>move(+button.dataset.room*bay))
canvas.onpointerdown=e=>{
  if(pointer)return
  canvas.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,x:e.clientX,start:position}
  move(position)
}
canvas.onpointermove=e=>{
  if(pointer?.id===e.pointerId)move(pointer.start+(pointer.x-e.clientX)/Math.min(scale,innerWidth/620))
}
canvas.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null}
window.onkeydown=e=>{
  if(e.key==='ArrowRight')move((Math.floor(destination/bay)+1)*bay)
  if(e.key==='ArrowLeft')move((Math.ceil(destination/bay)-1)*bay)
  if(e.key==='Home')move(0)
}
window.onresize=resize
image.onload=()=>{
  const tile=stoneTexture()
  const parts=architecture(illuminatePottery())
  render=window.BABYLON&&BABYLON.Engine.isSupported()?webGL(tile,parts):software(tile,parts)
  resize()
}
image.src='hall.jpg'
