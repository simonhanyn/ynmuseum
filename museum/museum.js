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

// Project the original photograph from the centre of each bay.
// Vary relief continuously so the image stays closed between surfaces.
function depth(x,y){
  const dx=Math.abs(x-275)
  const arch=Math.hypot(dx/158,(Math.min(y,149)-149)/138)
  const recess=clamp((1-arch)*5,0,1)*clamp((244-y)/24,0,1)
  const platform=clamp((139-dx)/22,0,1)*clamp((y-226)/13,0,1)
  const floor=clamp((y-242)/68,0,1)
  return focal+63*recess-32*platform*(1-floor)-73*floor*clamp((275-dx)/70,0,1)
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

function webGL(tile,mural){
  const B=BABYLON
  const engine=new B.Engine(canvas,true)
  const scene=new B.Scene(engine)
  scene.clearColor=new B.Color4(.085,.044,.02,1)
  const camera=new B.FreeCamera('dolly',B.Vector3.Zero(),scene)
  const wall=new B.StandardMaterial('projected sandstone',scene)
  wall.disableLighting=true
  wall.emissiveColor=B.Color3.White()
  wall.backFaceCulling=false
  wall.diffuseTexture=new B.DynamicTexture('gallery relief',mural,scene,true)
  wall.diffuseTexture.update()
  const data=new B.VertexData()
  const positions=[],indices=[],uvs=[]
  const cols=110
  for(let row=0;row<=62;row++){
    for(let col=0;col<=cols;col++){
      const x=col*5,y=row*5,z=depth(x,y)
      positions.push((x-275)*z/focal,(155-y)*z/focal,z)
      uvs.push(x/muralWidth,1-y/310)
      if(row && col){
        const i=row*(cols+1)+col
        indices.push(i-cols-2,i-1,i,i-cols-2,i,i-cols-1)
      }
    }
  }
  Object.assign(data,{positions,indices,uvs})
  const mesh=new B.Mesh('vault',scene)
  data.applyToMesh(mesh)
  mesh.material=wall
  for(const side of [-1,1])mesh.createInstance('gallery').position.x=side*bay
  const texture=new B.DynamicTexture('ashlar',tile,scene,true)
  texture.update()
  const light=new B.HemisphericLight('skylight',new B.Vector3(-.4,1,-.55),scene)
  light.groundColor=new B.Color3(.49,.35,.24)
  light.intensity=1.35
  for(const block of blocks){
    const {width,z,x,top,bottom,tone}=block
    const box=B.MeshBuilder.CreateBox('limestone course',{width,height:bottom-top,depth:Math.max(.2,310-z)},scene)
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
function software(tile,mural){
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
    for(const room of rooms){
      const offset=room*bay-position
      if(Math.abs(offset)>innerWidth/scale/2+350)continue
      // Draw both pottery shelves at full resolution without strip seams.
      for(const x of [0,500]){
        ctx.drawImage(mural,x*image.width/muralWidth,0,50*image.width/muralWidth,240*image.height/310,offset+x-275,-155,50.25,240.25)
      }
      for(let y=0;y<310;y+=5){
        const project=x=>x-275+offset*focal/depth(x,y+2.5)
        const inset=y<240?50:0
        let a=project(inset)
        for(let x=inset;x<muralWidth-inset;x+=10){
          const b=project(x+10)
          if(b>a)ctx.drawImage(mural,x*image.width/muralWidth,y*image.height/310,10*image.width/muralWidth,5*image.height/310,a,y-155,b-a+.4,5.4)
          a=b
        }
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
  const mural=illuminatePottery()
  render=window.BABYLON&&BABYLON.Engine.isSupported()?webGL(tile,mural):software(tile,mural)
  resize()
}
image.src='hall.jpg'
