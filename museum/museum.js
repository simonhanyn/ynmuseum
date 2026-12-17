const canvas = document.querySelector('canvas')
const buttons = document.querySelectorAll('nav button')
const rooms = [
  ['YOUNG NAK · TORONTO','디지털 역사관','창립 50주년 기념 전시'],
  ['FILM GALLERY','영상관','전시 준비 중'],
  ['1977 — 2027','토론토영락교회','영원한 기쁨이 있는 교회'],
  ['PHOTO GALLERY','사진관','전시 준비 중']
]
const quarter = Math.PI / 2
let yaw = 0, target = 0, pitch = 0, elevation = 0, active = 0
let pointer
function turn(room){
  target = (room + 4*Math.round((yaw/quarter-room)/4))*quarter
  elevation = 0
}
buttons.forEach(button=>button.onclick=()=>turn(Number(button.dataset.room)))
canvas.onpointerdown = e=>{
  canvas.setPointerCapture(e.pointerId)
  pointer = {id:e.pointerId,x:e.clientX,y:e.clientY}
  target = yaw
}
canvas.onpointermove = e=>{
  if(pointer?.id!==e.pointerId)return
  target -= (e.clientX-pointer.x)*2.3/innerWidth
  elevation = Math.max(-.24,Math.min(.24,elevation+(pointer.y-e.clientY)/innerHeight))
  pointer.x=e.clientX
  pointer.y=e.clientY
}
canvas.onlostpointercapture = ()=>{pointer=null}
window.onkeydown = e=>{
  if(e.key==='ArrowRight')turn(Math.round(target/quarter)+1)
  if(e.key==='ArrowLeft')turn(Math.round(target/quarter)-1)
  if(e.key==='Home')turn(0)
}
function update(){
  yaw += (target-yaw)*.13
  pitch += (elevation-pitch)*.13
  const room = (Math.round(yaw/quarter)%4+4)%4
  const offset = yaw/quarter-Math.round(yaw/quarter)
  const title = document.querySelector('section')
  title.style.opacity = Math.max(0,1-Math.abs(offset)*4)
  title.style.translate = -offset*innerHeight*1.4+'px '+pitch*innerHeight*.9+'px'
  if(active===room)return
  active=room
  rooms[room].forEach((value,i)=>title.children[i].textContent=value)
  buttons.forEach(button=>button.setAttribute('aria-current',String(Number(button.dataset.room)===room)))
}
function build(B){
  const engine = new B.Engine(canvas,true)
  const scene = new B.Scene(engine)
  const camera = new B.FreeCamera('visitor',B.Vector3.Zero(),scene)
  camera.fov=.98
  camera.minZ=.1
  const sun = new B.HemisphericLight('amber',new B.Vector3(-.4,1,.2),scene)
  sun.intensity=.8
  sun.groundColor=new B.Color3(.45,.28,.13)
  function material(name,color){
    const m=new B.StandardMaterial(name,scene)
    m.diffuseColor=B.Color3.FromHexString(color)
    m.specularColor=new B.Color3(.17,.10,.04)
    return m
  }
  const wall=material('limestone','#ffffff')
  wall.diffuseTexture=new B.Texture('hall.jpg',scene)
  wall.disableLighting=true
  wall.emissiveColor=B.Color3.White()
  const stone=material('stone','#c29669')
  const brass=material('bronze','#b37732')
  const floor=material('floor','#785237')
  const source=new Image()
  source.onload=()=>{
    for(const mat of [stone,floor]){
      const t=new B.DynamicTexture(mat.name+' relief',512,scene,true)
      const ctx=t.getContext()
      ctx.drawImage(source,0,0,source.width*.082,source.height*.155,0,0,512,512)
      t.update()
      mat.diffuseTexture=t
      if(mat===floor)t.uScale=t.vScale=10
    }
  }
  source.src='hall.jpg'
  function block(parent,w,h,d,x,y,z,mat){
    const box=B.MeshBuilder.CreateBox('masonry',{width:w,height:h,depth:d},scene)
    box.parent=parent
    box.position.set(x,y,z)
    box.material=mat
    return box
  }
  block(null,25,.2,25,0,-6.84,0,floor)
  block(null,25,.2,25,0,6.84,0,stone)
  for(let i=0;i<4;i++){
    const bay=new B.TransformNode('gallery'+i,scene)
    bay.rotation.y=i*quarter
    const arch=B.MeshBuilder.CreatePlane('arch',{width:24.04,height:13.52},scene)
    arch.parent=bay
    arch.position.z=12
    arch.material=wall
    const lamp=new B.PointLight('lantern',new B.Vector3(0,-1,7),scene)
    lamp.parent=bay
    lamp.diffuse=new B.Color3(1,.65,.28)
    lamp.range=10
    lamp.intensity=1.5
    for(const x of [-8.6,8.6]){
      block(bay,1.08,13.5,1.08,x,0,9,stone)
      for(const y of [-5.8,4.5]){
        block(bay,1.45,.65,1.45,x,y,9,stone)
        block(bay,1.55,.11,1.55,x,y+.34,9,brass)
      }
    }
    if(i%2){
      const width=i===1?10:7.7
      block(bay,width,.13+5,.25,0,1,10.9,brass)
      block(bay,width-.18,4.95,.3,0,1,10.86,material('velvet','#281a12'))
    }
  }
  window.onresize=()=>engine.resize()
  engine.runRenderLoop(()=>{
    update()
    camera.rotation.set(pitch,yaw,0)
    camera.position.set(.48*Math.sin(yaw),0,.48*(Math.cos(yaw)-1))
    scene.render()
  })
}
if(window.BABYLON && BABYLON.Engine.isSupported())build(BABYLON)
else {
  document.querySelector('footer p').textContent='좌우로 드래그하여 전시 공간을 선택하세요'
  function fallback(){
    update()
    document.body.style.backgroundPosition=(50+20*Math.sin(yaw*4))+'% center'
    requestAnimationFrame(fallback)
  }
  fallback()
}
