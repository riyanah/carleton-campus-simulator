import * as T from 'three'
import {paint} from './poster.js'
import {sites,atlas,elevation,blocked,makeWorld,colleges,venues,entrances,library,tower,centre,station,venueNamed,findVenue,streetAt,buildingAt,box,tube,part,train,meta,tunnelLinks} from './world.js'
import {buildFloor,rise,transit,vertical,levelName} from './inside.js'
import {colors,student} from './player.js'
import {initAudio,setAudio,audioReady,sfx,setEngine,setJet} from './sounds.js'
import {games,benchPress,robotArm,findBook,filmNight,ravensChant,booksFound} from './games.js'
import {brand,traditions} from './campus.js'
import {nearestPortal,portalFor,tunnelBlocked,tunnelFloor,tunnelHeading} from './tunnels.js'

const $=id=>document.getElementById(id)
const paths={
  building:'M2 21h20M5 21V6l7-3 7 3v15M9 10h1m4 0h1m-6 4h1m4 0h1m-4 7v-4h2v4',
  eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  user:'M15 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 20a7 6 0 0 1 14 0Z',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  gear:'M9 4l1-2h4l1 2 2 1 2-.3 2 3.4-1.4 2v3.8l1.4 2-2 3.4-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.4 1.4-2v-3.8L3 8.1l2-3.4L7 5ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  bike:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l5-9 4 9H5m5-9h6l3 9M7 5h4m3-1h3',
  car:'M4 14l1.5-4.5A2 2 0 0 1 7.4 8h9.2a2 2 0 0 1 1.9 1.5L20 14m-16 0h16a1 1 0 0 1 1 1v3h-2.5m-13.5 0H3v-3a1 1 0 0 1 1-1Zm4.5 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0Zm12 0a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0Z',
  fork:'M8 21V4m0 2h11l-2.4 3.4L19 13H8',
  jump:'M12 19V3m-7 7 7-7 7 7M5 21h14',
  jet:'M7 4h4v10H7Zm6 0h4v10h-4ZM9 14l-1.5 5M15 14l1.5 5M9 4V2.5m6 1.5V2.5',
  muted:'M3 9h4l6-5v16l-6-5H3ZM17 10l5 5m-5 0 5-5',
  volume:'M3 9h4l6-5v16l-6-5H3Zm14-1q4 4 0 8m3-11q6 7 0 14',
  door:'M21 3h-9v18h9M2 12h11m-4-4-4 4 4 4',
  heart:'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
  layers:'M12 3l9 4.5-9 4.5-9-4.5Zm-9 6 9 4.5 9-4.5'
}
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
$('sound').innerHTML=icon('muted')
$('sound').onclick=async()=>{
  const next=!audioReady()
  await setAudio(next)
  $('sound').innerHTML=icon(audioReady()?'volume':'muted')
  $('sound').ariaLabel=audioReady()?'Mute sound':'Enable sound'
  if(audioReady()){sfx.ding();setEngine(driving?'car':riding?'bike':jetpack?'jet':null)}
}
for(let i=0;i<21;i++){
  const leaf=document.querySelector('.raven').cloneNode(true)
  leaf.style.cssText=`left:${Math.random()*117-18}%;width:${12+Math.random()*22}px;fill:${['#c8102e','#1a1a1a','#f4f1ea'][i%3]};animation-duration:${8+Math.random()*8}s;animation-delay:-${Math.random()*16}s`
  $('breeze').append(leaf)
}
const dialog=document.querySelector('dialog'),panel=$('panel'),world=$('world')
const playText='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4q0-3 3-1l13 8q2 1 0 2L8 21q-3 2-3-1Z"/></svg>Play'
const style=JSON.parse(localStorage.getItem(brand.storage+'-style')||'null')||Object.fromEntries(Object.entries(colors).map(([key,v])=>[key,v[0]]))
if(!colors.Body.includes(style.Body))style.Body=style.Body==='Petite'?'Slim':'Average'
style.Gender??='Neutral'
const visited=new Set(JSON.parse(localStorage.getItem(brand.storage+'-trail')||'[]'))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.07,800)
let renderer,updateWorld,playing=false,player=student(style),riding=false,holding=false,night=false,quality=1,driving=false,walkAmt=0,faceYaw=0,camLen=4.4,jetpack=false,jetHeld=false,thrust=0,bumpAt=0,shake=0
const unlocks=new Set(JSON.parse(localStorage.getItem(brand.storage+'-unlocks')||'[]'))
let yaw=0,pitch=.14,phase=0,jump=0,velocity=0,t=0,nearest=-1,dist=0,boost=0,lastStep=0,lastPlace='',zoneAt=-9
let toastTimer,arcadeTimer,resizeTimer
const p=new T.Vector3(),keys=new Set(),joy={x:0,y:0},fly={x:0,z:0}
function tag(text){
  const c=document.createElement('canvas');c.width=512;c.height=104
  const g=c.getContext('2d')
  g.fillStyle='#132b3dd9';g.beginPath();g.roundRect(8,12,496,80,40);g.fill()
  g.font='600 38px "Outfit Variable",sans-serif';g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#fffaf0';g.fillText(text,256,54,470)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true}))
  s.scale.set(2.9,.59,1);s.position.y=2.62
  return s
}
function beside(re,dist=6){
  const v=findVenue(re)
  if(!v)return null
  return {x:v.x+Math.sin(v.angle)*dist,z:v.z+Math.cos(v.angle)*dist,a:v.angle+Math.PI}
}
const castSpec=[
  beside(/^MacOdrum/)&&{...beside(/^MacOdrum/),name:'Raven Guide',prop:'lanyard',style:{Body:'Average',Gender:'Woman',Hoodie:'#c8102e',Hair:'#1c1717',Skin:'#d9a074'},line:'Raven Guide: "MacOdrum is straight through the tunnel if the wind is mean."'},
  beside(/^Carleton Station/)&&{...beside(/^Carleton Station/,8),name:'Line Two',prop:'none',style:{Body:'Slim',Gender:'Man',Hoodie:'#1a1a1a',Hair:'#211b1b',Skin:'#a56f45'},line:'Line Two: "Southbound is this platform. Dow\'s Lake is the next stop north, off the map."'},
  beside(/^Nicol/)&&{...beside(/^Nicol/),name:'Case Partner',prop:'glasses',style:{Body:'Average',Gender:'Neutral',Hoodie:'#f4f1ea',Hair:'#603525',Skin:'#b46d45'},line:'Case Partner: "Nicol\'s atrium in here is a sketch, not the real floor plan. The coffee is real in spirit."'},
  beside(/^Nideyin/)&&{...beside(/^Nideyin/,7),name:'Tunnel Regular',prop:'none',style:{Body:'Slim',Gender:'Woman',Hoodie:'#1a1a1a',Hair:'#171315',Skin:'#f1ba86'},line:'Tunnel Regular: "January rule: if it is above ground, you are lost."'},
  beside(/^Athletics Building/)&&{...beside(/^Athletics Building/),name:'Sixth Player',prop:'none',style:{Body:'Broad',Gender:'Man',Hoodie:'#c8102e',Hair:'#1a1616',Skin:'#8a5230'},line:'Sixth Player: "Ravens. That is the whole sentence."'}
].filter(Boolean)
const cast=castSpec.map((c,i)=>{
  const m=student(c.style),{body,arms,fork}=m.userData
  const y=elevation(c.x,c.z)
  m.position.set(c.x,y,c.z);m.rotation.y=c.a
  if(c.prop==='speaker'){
    box(body,'#22262f',0,2.04,0,.5,.27,.32)
    box(body,'#3c4450',0,2.03,-.17,.42,.17,.02)
    for(const s of [-1,1])part(body,new T.CylinderGeometry(.075,.075,.03,14),'#11151b',s*.12,2.03,-.18).rotation.x=Math.PI/2
    box(body,'#b8bec4',0,2.19,0,.36,.04,.2)
  }
  if(c.prop==='orb'){
    fork.clear()
    part(arms[1],new T.SphereGeometry(.11,16,12),'#55a8d9',0,-.68,-.04)
    const ring=part(arms[1],new T.TorusGeometry(.11,.028,8,18),'#3f9e70',0,-.68,-.04)
    ring.rotation.set(1.1,.4,0)
  }
  if(c.prop==='glasses'){
    for(const s of [-1,1])box(body,'#14171d',s*.1,1.61,-.225,.15,.09,.02)
    box(body,'#14171d',0,1.62,-.225,.07,.025,.02)
  }
  if(c.prop==='chain'){
    box(body,'#e3c668',0,1.2,-.205,.045,.14,.02)
    box(body,'#e3c668',0,1.27,-.205,.13,.04,.02)
    box(body,'#1a1616',0,1.44,-.21,.3,.1,.05)
  }
  if(c.prop==='lanyard')box(body,'#f2ede0',0,1.08,-.205,.13,.19,.02)
  m.add(tag(c.name))
  scene.add(m)
  return {...c,model:m,y,greet:0,seed:i*2.1}
})
const inside=new T.Scene()
inside.background=new T.Color('#d4e8ed')
inside.fog=new T.Fog('#e9dbc9',32,96)
const keyLight=new T.DirectionalLight('#fff2db',1.64)
keyLight.position.set(4,9,3)
inside.add(new T.HemisphereLight('#fff7ed','#d5b89b',1.82),keyLight)
let venue=null,floor=1,room=null,ride=null,focus=null,firstPerson=false,roof=false,under=false,sprint=null
const activeScene=()=>room?inside:scene
scene.add(player)
function message(text){
  clearTimeout(toastTimer);$('toast').textContent=text
  toastTimer=setTimeout(()=>$('toast').textContent='',3100)
}
function resize(){
  if(!playing)paint($('poster'))
  if(!renderer)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality===2?2:quality===1?1.35:.8))
  renderer.setSize(innerWidth,innerHeight,false)
  renderer.shadowMap.enabled=quality!==0
  camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?75:58;camera.updateProjectionMatrix()
}
window.onresize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,120)}
resize()
function init(){
  if(renderer)return
  renderer=new T.WebGLRenderer({canvas:world,antialias:!matchMedia('(pointer:coarse)').matches,alpha:true})
  renderer.shadowMap.type=T.PCFShadowMap
  world.onwebglcontextlost=()=>message('Graphics interrupted. Reload to continue.')
  resize()
}
function pause(){
  keys.clear();joy.x=joy.y=0;jetHeld=false;fly.x=fly.z=0;$('stick').firstElementChild.style.transform=''
}
function modal(html){
  pause();clearTimeout(arcadeTimer);panel.innerHTML=html
  if(!dialog.open)dialog.showModal()
}
$('close').onclick=()=>dialog.close()
dialog.onclose=()=>{clearTimeout(arcadeTimer);panel.innerHTML=''}
function badges(){
  return `<h3>Campus badges &middot; ${unlocks.size} / 5</h3>`+Object.entries(games).map(([key,g])=>`<div class="badge ${unlocks.has(key)?'earned':''}">${unlocks.has(key)?'&#9733;':'&#9734;'} ${g.title}${key==='book'?` (${booksFound().size}/5)`:''}<small>${g.venue}</small></div>`).join('')
}
function customize(){
  modal(`<h2>Your character</h2><canvas id="avatar" width="660" height="316"></canvas>`+
    Object.entries(colors).map(([key,palette])=>`${key}<div class="row">${palette.map(c=>`<button aria-label="${key} ${c}" data-key="${key}" data-color="${c}" ${c.startsWith('#')?`style="background:${c}"`:''} class="${c===style[key]?'selected':''}">${c.startsWith('#')?'':c}</button>`).join('')}</div>`).join('')+
    '<button class="primary" id="done">Done</button>'+badges())
  $('done').onclick=()=>dialog.close()
  const preview=new T.Scene(),cam=new T.PerspectiveCamera(34,660/316,.1,20)
  cam.position.set(1,1.42,-3.35);cam.lookAt(0,.94,0)
  preview.add(student(style),new T.HemisphereLight(0xffffff,0xffe4cc,2.6))
  const sun=new T.DirectionalLight(0xffe7cd,1.8);sun.position.set(-3,5,-3);preview.add(sun)
  try{
    init();renderer.setSize(660,316,false);renderer.render(preview,cam)
    $('avatar').getContext('2d').drawImage(world,0,0,660,316)
    resize()
    if(playing)renderer.render(activeScene(),camera)
  }catch{$('avatar').hidden=true}
  for(const b of panel.querySelectorAll('[data-key]'))b.onclick=()=>{
    style[b.dataset.key]=b.dataset.color;localStorage.setItem(brand.storage+'-style',JSON.stringify(style))
    player.removeFromParent();player=student(style);activeScene().add(player);customize()
  }
}
$('custom').onclick=customize
$('settings').onclick=()=>{
  modal(`<h2>Settings</h2>
    <label>Time of day<select id="day"><option>Afternoon</option><option>Golden hour</option></select></label>
    <label>Graphics<select id="quality"><option>Low</option><option>Medium</option><option>High</option></select></label>
    <p>Move with WASD or arrows. Drag to look. Shift runs, Space jumps, B toggles your bike, C drives the campus cart and F raises a raven. J straps on the jetpack — hold Space to fly. M opens the map, G lists buildings. Use E at a stop, a train, or a door. Tunnel routes follow OpenStreetMap centerlines.</p>
    <p>On touchscreens, move with the left stick, swipe to look and tap the action buttons. Tap the minimap to travel.</p>
    <button id="edit">Customize character</button>${playing?'<button id="home">Return to title</button>':''}<button id="save" class="primary">Done</button>
    <p><small>Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank">Mapzen Terrain Tiles</a>. Map: &copy; OpenStreetMap contributors. Ground photo: <a href="https://s2maps.eu/" target="_blank">Sentinel-2 cloudless by EOX</a> (CC BY 4.0). Building heights: City of Ottawa 2020 LiDAR (OGL). <a href="/carleton-data.json" download>Download map data (ODbL 1.0)</a>. Unofficial fan project, not affiliated with Carleton University.</small></p>`)
  $('quality').selectedIndex=quality;$('day').selectedIndex=+night
  $('day').onchange=e=>night=!!e.target.selectedIndex
  $('quality').onchange=e=>{quality=e.target.selectedIndex;resize()}
  $('edit').onclick=customize;$('save').onclick=()=>dialog.close()
  if(playing)$('home').onclick=()=>{
    clearInterior();playing=false;dialog.close();$('title').hidden=false;$('hud').hidden=true
    document.body.classList.remove('playing');$('place').textContent=brand.place;$('toast').textContent='';resize()
  }
}
function travel(index){
  clearInterior()
  const [,x,z,angle]=sites[index]
  setEngine(jetpack?'jet':null);if(driving){driving=false;$('car').classList.remove('on')}
  p.set(x,elevation(x,z),z);yaw=angle;pitch=.08;velocity=jump=0;player.rotation.y=-angle
  dialog.close();locate();message('')
}
function map(){
  if(room)return floorGuide()
  modal(`<h2>Campus map</h2><canvas id="atlas" width="800" height="460"></canvas>
    <p>Fast travel to a stop. Try each activity to collect all nine stamps.</p><div class="destinations">${sites.map(([name],i)=>`<button>${visited.has(i)?'&#10003; ':''}${i+1}. ${name}</button>`).join('')}</div>${badges()}`)
  const c=$('atlas').getContext('2d')
  const scale=Math.min(1,370/Math.max(370,Math.abs(p.x)),210/Math.max(210,Math.abs(p.z)))
  c.translate(400,230);c.scale(scale,scale)
  c.drawImage(atlas.canvas,-1280,-1280)
  c.textAlign='center';c.font='bold 17px sans-serif'
  sites.forEach(([name,x,z],i)=>{
    c.fillStyle=visited.has(i)?'#226746':'#a12431';c.beginPath();c.arc(x,z,14,0,7);c.fill();c.fillStyle='white';c.fillText(i+1,x,z+6)
  })
  c.font='bold 15px sans-serif';c.lineWidth=4
  sites.forEach(([name,x,z],i)=>{
    c.strokeStyle='#fff8e6';c.strokeText(name,x,z+33)
    c.fillStyle='#38211c';c.fillText(name,x,z+33)
  })
  c.strokeStyle='white';c.lineWidth=3;c.fillStyle='#1962ff';c.beginPath();c.arc(p.x+9,p.z+9,6,0,7);c.fill();c.stroke()
  c.font='bold 16px sans-serif';c.strokeStyle='#fff';c.lineWidth=4
  c.strokeText('You are here',p.x+9,p.z+28);c.fillStyle='#1962ff';c.fillText('You are here',p.x+9,p.z+28)
  panel.querySelectorAll('.destinations button').forEach((b,i)=>b.onclick=()=>travel(i))
}
$('mapOpen').onclick=$('progress').onclick=map
let lastCollege=''
function banner(name){
  const z=$('zone')
  z.querySelector('b').textContent=name
  z.classList.remove('show');void z.offsetWidth;z.classList.add('show')
}
function zone(name){
  if(name===lastPlace||t<zoneAt)return
  lastPlace=name;zoneAt=t+3.4;banner(name)
}
function locate(){
  if(under){
    const portal=nearestPortal(p.x,p.z,18)
    const place=portal?`Tunnels · ${portal.building}`:'Tunnels'
    $('place').textContent=place
    if(playing)zone(place)
    $('levels').innerHTML=icon('layers')+'Underground'
    $('interact').hidden=true
    return
  }
  if(venue){
    $('place').textContent=venue.name
    if(playing)zone(venue.name)
    $('levels').innerHTML=icon('layers')+(roof?'Rooftop':`${floor} / ${venue.floors} &nbsp;•&nbsp; ${levelName(venue,floor)}`)
    $('interact').hidden=true
    return
  }
  dist=Infinity
  sites.forEach(([,x,z],i)=>{
    const d=Math.hypot(x-p.x,z-p.z)
    if(d<dist){dist=d;nearest=i}
  })
  const college=colleges.find(([,x,z])=>Math.hypot(p.x-x,p.z-z)<57)?.[0]
  if(college!==lastCollege&&traditions[college])message(traditions[college])
  lastCollege=college
  const place=focus?.kind==='outside'?focus.data.name:dist<14?sites[nearest][0]:buildingAt(p.x,p.z)||streetAt(p.x,p.z)||college||(dist<42?sites[nearest][0]:brand.place)
  $('place').textContent=place
  if(playing&&focus?.kind!=='outside'&&!place.startsWith('Near '))zone(place)
  $('progress').textContent=`Campus trail  ${visited.size} / ${sites.length}${unlocks.size?`   •   Collectibles ${unlocks.size} / ${Object.keys(games).length}`:''}`
  $('interact').hidden=dist>13||!sites[nearest]
  $('interact').textContent=(sites[nearest]?.[4]||'')+(matchMedia('(pointer:coarse)').matches?'':'  [E]')
}
function radar(){
  const c=$('radar').getContext('2d')
  if(room)return drawPlan(c,false)
  c.drawImage(atlas.canvas,1180+p.x,1180+p.z,200,200,0,0,280,280)
  c.font='bold 17px sans-serif';c.textAlign='center'
  c.strokeStyle='#fffdf3';c.lineWidth=4;c.strokeText('N',140,22);c.fillStyle='#17364d';c.fillText('N',140,22)
  for(const v of entrances){
    c.fillStyle='#17364d';c.fillRect(136+(v.x-p.x)*1.4,136+(v.z-p.z)*1.4,8,8)
  }
  for(const [,x,z] of sites){
    c.fillStyle='#b42626';c.beginPath();c.arc(140+(x-p.x)*1.4,140+(z-p.z)*1.4,7,0,7);c.fill()
  }
  c.save();c.translate(140,140);c.rotate(yaw)
  c.beginPath();c.moveTo(0,-21);c.lineTo(15,15);c.lineTo(0,10);c.lineTo(-15,15);c.closePath()
  c.strokeStyle='white';c.lineWidth=5;c.stroke();c.fillStyle='#19334b';c.fill();c.restore()
}
function stamp(i){
  const fresh=!visited.has(i)
  visited.add(i);localStorage.setItem(brand.storage+'-trail',JSON.stringify([...visited]));locate()
  if(fresh&&visited.size===sites.length)message(`${sites.length}/${sites.length} · Campus trail complete.`)
}
function arcade(){
  const index=sites.findIndex(s=>s[6]==='arcade')
  modal('<h2>Nideyinàn</h2><p>Catch the ravens</p><p id="score">Catch 5 ravens in 10 seconds. Tap a raven to start.</p><div id="game" style="position:relative;height:260px;border-radius:18px;background:linear-gradient(155deg,#1a1a1a,#6e1220)"><button id="target" aria-label="Catch raven" style="width:60px;height:60px;padding:8px;position:absolute;top:32%;left:40%;margin:0">'+document.querySelector('.raven').outerHTML+'</button></div>')
  let count=0
  $('target').onclick=()=>{
    if(!count)arcadeTimer=setTimeout(()=>{$('score').textContent='Time is up! Tap to try again.';count=0},10000)
    $('score').textContent=`${++count} / 5 caught`
    if(count===5){dialog.close();message('Five ravens. The quad notices.');stamp(Math.max(0,index));return}
    $('target').style.left=75*Math.random()+'%';$('target').style.top=75*Math.random()+'%'
  }
}
function interact(){
  if(venue||under||train.riding||dist>13)return
  const action=sites[nearest]?.[6]
  if(action==='arcade')return arcade()
  if(action==='pennant'&&!holding)$('fork').click()
  if(action==='boost')boost=t+30
  message(sites[nearest][5]||sites[nearest][0])
  stamp(nearest)
}
$('interact').onclick=interact
const gameBuilders={bench:benchPress,robot:robotArm,book:findBook,film:filmNight,chant:ravensChant}
function playGame(key){
  const g=games[key]
  modal(`<h2>${g.title}</h2><p class="caption">${g.venue} · Campus collectible ${unlocks.has(key)?'· already unlocked':''}</p><p>${g.desc}</p>`)
  panel.append(gameBuilders[key](()=>{
    unlocks.add(key);localStorage.setItem(brand.storage+'-unlocks',JSON.stringify([...unlocks]))
    locate()
    const badge=document.createElement('p');badge.className='caption'
    badge.innerHTML=`★ ${g.title} unlocked — ${unlocks.size} of ${Object.keys(games).length} collectibles`
    panel.append(badge)
    message(`Unlocked: ${g.title}!`)
    if(unlocks.size===Object.keys(games).length)message('All collectibles unlocked.')
  },floor))
}
function clearInterior(){
  pause()
  room?.dispose();ride?.preview?.dispose()
  room=ride=venue=focus=null;roof=false;under=false;floor=1
  scene.add(player)
  for(const el of ['journey','levels','exit','entry'])$(el).hidden=true
  $('ride').hidden=$('car').hidden=$('jet').hidden=$('progress').hidden=false
  document.body.classList.remove('indoors')
  for(const e of entrances)if(e.door)e.door.rotation.y=0
}
function spawn(x,y,z,angle){
  pause();dialog.close()
  p.set(x,y,z);yaw=angle;player.rotation.y=faceYaw=-angle
  pitch=.07;velocity=jump=fly.x=fly.z=0
  focus=null;$('entry').hidden=true
  locate();radar()
}
function outside(v,faceDoor=false){
  clearInterior()
  const x=v.x+Math.sin(v.angle)*3.3,z=v.z+Math.cos(v.angle)*3.3
  spawn(x,elevation(x,z),z,faceDoor?-v.angle:Math.PI-v.angle)
}
function enterTunnel(name){
  const link=portalFor(name)||tunnelLinks.find(l=>l.building===name)
  if(!link)return message('No mapped tunnel reaches this building.')
  clearInterior()
  under=true
  if(riding)$('ride').click()
  if(driving){driving=false;$('car').classList.remove('on')}
  if(jetpack){jetpack=false;$('jet').classList.remove('on')}
  document.body.classList.add('indoors')
  $('hint').hidden=$('ride').hidden=$('car').hidden=$('jet').hidden=$('progress').hidden=true
  $('levels').hidden=true
  $('exit').hidden=false
  $('exit').innerHTML=icon('door')+'Leave tunnels'
  scene.add(player)
  sprint={from:name,t0:t}
  spawn(link.x,tunnelFloor(link.x,link.z,elevation),link.z,tunnelHeading(link.x,link.z))
  message(link.confidence==='osm'?`${link.tunnel} · OpenStreetMap centerline`:`Approximate · the centerline is ${link.distance} m from ${name}`)
  setEngine(null)
}
function leaveTunnel(){
  const portal=nearestPortal(p.x,p.z,14)
  const x=p.x,z=p.z
  const from=sprint
  under=false
  clearInterior()
  let sx=x,sz=z
  const v=portal&&venueNamed(portal.building)
  if(blocked(sx,sz,.4)&&v){sx=v.x+Math.sin(v.angle)*3.6;sz=v.z+Math.cos(v.angle)*3.6}
  spawn(sx,elevation(sx,sz),sz,yaw)
  if(from&&portal&&portal.building!==from.from){
    const dt=t-from.t0
    message(dt<90?`Tunnel sprint ${from.from} → ${portal.building} in ${Math.round(dt)}s.`:`Surfaced near ${portal.building}.`)
  }
  sprint=null
}
function enter(v,f=1){
  clearInterior()
  venue=v;floor=f;roof=f==='roof'
  if(riding)$('ride').click()
  if(driving){driving=false;$('car').classList.remove('on');$('car').hidden=true}
  if(jetpack){jetpack=false;$('jet').classList.remove('on')}
  document.body.classList.add('indoors')
  $('hint').hidden=$('ride').hidden=$('car').hidden=$('jet').hidden=$('progress').hidden=true
  $('levels').hidden=$('exit').hidden=false
  $('exit').innerHTML=icon('door')+(roof?'Leave rooftop':transit(v)?'Exit station':'Exit building')
  if(roof){
    const [x,z]=tower.roofPoint||[tower.x,tower.z]
    spawn(x,tower.roofHeight,z,0)
  }else{
    room=buildFloor(v,f);inside.add(room.root,player)
    spawn(0,0,room.D-4,0)
  }
  setEngine(null)
}
function drawPlan(c,full){
  const w=c.canvas.width,h=c.canvas.height
  c.fillStyle='#fff9ed';c.fillRect(0,0,w,h)
  const s=full?Math.min((w-44)/(2*room.W),(h-48)/(2*room.D)):7
  c.save();c.translate(w/2,h/2);c.scale(s,s)
  if(!full)c.translate(-p.x,-p.z)
  c.fillStyle='#e9ddc9';c.fillRect(-room.W,-room.D,room.W*2,room.D*2)
  for(const b of room.solids){
    c.fillStyle=b.low?'#c6ad91':'#334859'
    c.fillRect(b.x-b.w/2,b.z-b.d/2,Math.max(b.w,2/s),Math.max(b.d,2/s))
  }
  for(const a of room.actions){
    c.fillStyle=a.kind==='step'?'#e89921':'#af2635'
    c.beginPath();c.arc(a.x,a.z,full?.42:.68,0,7);c.fill()
  }
  if(full){
    c.textAlign='center';c.font=`600 ${17/s}px sans-serif`
    for(const l of room.labels){
      const width=Math.min(c.measureText(l.text).width+1,room.W-4)
      c.fillStyle='#fffaf1ed';c.fillRect(l.x-width/2,l.z-15/s,width,26/s)
      c.fillStyle='#17364d';c.fillText(l.text,l.x,l.z+4/s,width-.5)
    }
    c.fillStyle='#17364d'
    for(const a of room.actions.filter(a=>a.kind==='door'&&a.data.kind!=='room'))
      c.fillText(a.text,a.x,a.z+(a.z>0?1:-1.1),5.25)
  }
  c.translate(p.x,p.z);c.rotate(yaw);c.scale(1/s,1/s)
  c.beginPath();c.moveTo(0,-18);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath()
  c.strokeStyle='white';c.lineWidth=4;c.stroke();c.fillStyle='#1276cf';c.fill();c.restore()
}
function floorGuide(){
  const levels=Array.from({length:venue.floors},(_,i)=>i+1)
  if(tower&&venue===tower)levels.push('roof')
  const links=room?.actions.filter(a=>a.kind==='door'&&a.data.kind==='link')||[]
  modal(`<h2>${venue.name}</h2><p class="caption">${roof?'Roof walk · illustrative':transit(venue)?'O-Train Line 2 · illustrated station':venue===library?'MacOdrum study zones · illustrative':'Illustrative interior · not a floor plan'}</p>
    ${room?'<canvas id="plan" width="650" height="436"></canvas>':''}
    <h3>Elevator</h3><div class="levelGrid">${levels.map(n=>`<button ${n===floor?'class="here" disabled':''}>${n==='roof'?'Rooftop':`${n} · ${levelName(venue,n)}`}</button>`).join('')}</div>
    ${links.length?'<h3>Connecting halls</h3>':''}${links.map(a=>`<button class="linkDoor">${a.text}</button>`).join('')}
    <button id="returnOutside">Exit to campus</button>`)
  if(room)drawPlan($('plan').getContext('2d'),true)
  panel.querySelectorAll('.levelGrid button').forEach((b,i)=>b.onclick=()=>{sfx.ding();enter(venue,levels[i])})
  panel.querySelectorAll('.linkDoor').forEach((b,i)=>b.onclick=()=>enter(links[i].data.data))
  $('returnOutside').onclick=()=>outside(venue)
}
function directory(){
  const pinned=[library,tower,centre,station,findVenue(/^Nicol/),findVenue(/^Richcraft/),findVenue(/^Loeb/),findVenue(/^Azrieli Theatre/),findVenue(/^Mackenzie/),findVenue(/^Athletics Building$/)].filter(Boolean)
  const seen=new Set(pinned.map(v=>v.name))
  const rest=venues.filter(v=>!pinned.includes(v)&&!seen.has(v.name)&&seen.add(v.name)).sort((a,b)=>a.name.localeCompare(b.name))
  const list=[...pinned,...rest]
  modal(`<h2>Explore Carleton</h2><p class="caption">Enter a building or stand outside its door. Interiors are illustrative, not official floor plans.</p>
    <input id="query" placeholder="Search buildings and stations" aria-label="Search buildings" type="search"><div id="results"></div>`)
  function filter(){
    const matches=list.filter(v=>v.name.toLowerCase().includes($('query').value.trim().toLowerCase()))
    $('results').replaceChildren()
    if(!matches.length)$('results').textContent='No buildings match.'
    for(const v of matches){
      const row=document.createElement('div'),go=document.createElement('button'),door=document.createElement('button')
      go.textContent=v.name
      const sub=document.createElement('small')
      const away=Math.round(Math.hypot(v.x-p.x,v.z-p.z))
      sub.textContent=`${v.floors} ${v.floors===1?'level':'levels'}${v===tower?' + roof':''}${portalFor(v.name)?' · tunnel':''} · ${v.mapped?'Mapped entrance':'Estimated entrance'} · ${away}m away`
      go.append(sub);go.onclick=()=>enter(v)
      door.textContent='Outside';door.onclick=()=>outside(v,true)
      row.append(go,door);$('results').append(row)
    }
  }
  $('query').oninput=filter;filter()
}
$('directory').onclick=directory
$('exit').onclick=()=>under?leaveTunnel():outside(venue)
$('levels').onclick=floorGuide
$('view').onclick=()=>{$('view').classList.toggle('on',firstPerson=!firstPerson)}
function nearestAction(){
  if(ride)return
  focus=null
  let best=Infinity
  if(under){
    const portal=nearestPortal(p.x,p.z,3.6)
    if(portal)focus={kind:'tunnel-exit',text:`Enter ${portal.building}`,data:portal}
  }else if(roof){
    const [hx,hz]=tower?.roofPoint||[p.x,p.z]
    if(Math.hypot(p.x-hx,p.z-hz)<7)focus={kind:'lift',text:'Dunton elevator'}
  }else if(room){
    for(const a of room.actions){
      const d=Math.hypot(a.x-p.x,a.z-p.z)
      if(d<=a.radius&&d<best){focus=a;best=d}
    }
  }else{
    for(const v of entrances){
      const d=Math.hypot(v.x-p.x,v.z-p.z)
      if(d<5.5&&d<best){
        focus={kind:'outside',text:`Enter ${v.name}`,data:v};best=d
      }
    }
    for(const c of cast){
      const d=Math.hypot(c.x-p.x,c.z-p.z)
      if(d<3.6&&d<best){focus={kind:'meet',text:`Say hi to ${c.name}`,data:c};best=d}
    }
  }
  $('entry').hidden=!focus
  if(!focus)return
  const prefix=focus.kind==='door'?(focus.data.open?'Close · ':'Open · '):''
  $('entry').textContent=prefix+focus.text+(matchMedia('(pointer:coarse)').matches?'':'  [E]')
}
function useAction(){
  if(train.riding){train.riding=false;message('Stepped off Line 2.');return}
  if(ride)return
  nearestAction()
  if(!focus)return interact()
  const {kind,data}=focus
  if(kind==='tunnel')return enterTunnel(venue?.name||data?.building)
  if(kind==='tunnel-exit'){
    const name=data.building,v=venueNamed(name)
    const from=sprint
    sprint=null;under=false
    if(from&&name!==from.from){
      const dt=t-from.t0
      message(dt<90?`Tunnel sprint to ${name} in ${Math.round(dt)}s.`:`${name}, from the tunnels.`)
    }
    if(v)enter(v)
    else leaveTunnel()
    return
  }
  if(kind==='meet'){data.greet=t+2.2;sfx.hey();return message(data.line)}
  if(kind==='lift')return floorGuide()
  if(kind==='arcade')return arcade()
  if(kind==='game')return playGame(data)
  if(kind==='door'||kind==='outside'||kind==='step'||kind==='train')sfx[kind==='train'?'train':kind==='step'?'slide':'door']()
  if(kind==='door'&&data.kind==='room'){
    if(data.open&&Math.hypot(p.x-data.x,p.z-data.z)<.6)return message('Step away from the door first.')
    data.open=!data.open;nearestAction();return
  }
  pause();$('entry').hidden=true
  ride={kind,data,elapsed:0,start:p.clone(),duration:.52}
  if(kind==='door')data.open=true
  if(kind==='step'){
    const preview=buildFloor(venue,floor+data)
    preview.root.position.y=rise*data*vertical(venue)
    inside.add(preview.root);ride.preview=preview;ride.duration=4.3
    yaw=data===1?0:Math.PI;pitch=vertical(venue)*data>0?-.18:.42
  }
  if(kind==='train'){
    ride.duration=2.4
    $('journey').hidden=false;$('journey').textContent=`O-Train Line 2    •    Carleton`
  }
}
$('entry').onclick=useAction
function advanceRide(dt){
  const {kind,data,start,duration,preview}=ride
  const u=Math.min(1,(ride.elapsed+=dt)/duration)
  if(kind==='outside')data.door.rotation.y=-u*1.55
  if(kind==='step'){
    const progress=T.MathUtils.clamp((u-.1)/.8,0,1)
    const x=data*1.28,z=data*(4-8*progress)
    p.set(x,progress*data*vertical(venue)*rise,z)
    if(u<.1)p.lerp(start,1-u*10)
    if(u>.9)p.z-=data*(u-.9)*20
    preview.animate(t,dt)
  }
  if(u<1)return
  if(kind==='step'){
    room.dispose();room=preview;room.root.position.y=0
    floor+=data;p.y=0;ride=null;pitch=.08;locate();message(levelName(venue,floor))
  }else if(kind==='train'){
    $('journey').hidden=true;ride=null
    outside(station||venue)
    train.riding=true
    message('Line 2 is moving along the Ellwood track. E steps off.')
  }
  else if(kind==='outside')enter(data)
  else if(data.kind==='exit')outside(venue)
  else if(data.kind==='link')enter(data.data)
  else{data.open=false;ride=null;floorGuide()}
}
function collision(x,z,pad,cam){
  if(under)return tunnelBlocked(x,z,pad)
  if(room)return room.blocked(x,z,pad,cam)
  if(roof)return blocked(x,z,0,true)!==(tower?.name||'Dunton Tower')
  return blocked(x,z,pad,cam)
}
$('ride').onclick=()=>{
  $('ride').classList.toggle('on',riding=!riding)
  if(riding&&driving){driving=false;$('car').classList.remove('on')}
  if(riding&&jetpack){jetpack=false;$('jet').classList.remove('on')}
  setEngine(riding?'bike':driving?'car':jetpack?'jet':null)
}
$('car').onclick=()=>{
  if(room||roof||under)return message('The campus cart stays outdoors.')
  $('car').classList.toggle('on',driving=!driving)
  if(driving&&riding){riding=false;$('ride').classList.remove('on')}
  if(driving&&jetpack){jetpack=false;$('jet').classList.remove('on')}
  setEngine(driving?'car':riding?'bike':jetpack?'jet':null)
  if(driving){sfx.ding();message(brand.vehicleNote)}
}
$('fork').onclick=()=>{$('fork').classList.toggle('on',holding=!holding)}
$('jet').onclick=()=>{
  if(room||roof)return message('Jetpack only works outdoors.')
  $('jet').classList.toggle('on',jetpack=!jetpack)
  if(jetpack){
    if(riding){riding=false;$('ride').classList.remove('on')}
    if(driving){driving=false;$('car').classList.remove('on')}
    sfx.lift();message('Jetpack engaged — hold Space, aim with the mouse')
  }else fly.x=fly.z=0
  setEngine(jetpack?'jet':driving?'car':riding?'bike':null)
}
$('jump').onclick=()=>{if(jump===0)velocity=5.8}
$('jump').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);jetHeld=true}
$('jump').onpointerup=$('jump').onpointercancel=$('jump').onlostpointercapture=()=>jetHeld=false
window.addEventListener('pointerup',()=>jetHeld=false)
window.onkeydown=e=>{
  if(!playing||dialog.open||e.ctrlKey||e.altKey||e.metaKey)return
  e.preventDefault();keys.add(e.code)
  if(e.repeat)return
  if(e.code==='KeyE')return useAction()
  const id={Space:'jump',KeyB:'ride',KeyC:'car',KeyV:'view',KeyF:'fork',KeyJ:'jet',KeyM:'mapOpen',KeyG:'directory',Escape:'settings'}[e.code]
  if(id&&!$(id).hidden)$(id).click()
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=pause
let drag
world.onpointerdown=e=>{world.setPointerCapture(e.pointerId);drag=e.pointerId}
world.onlostpointercapture=()=>drag=null
world.onpointermove=e=>{
  if(e.pointerId!==drag)return
  yaw+=e.movementX*.005;pitch=T.MathUtils.clamp(pitch+e.movementY*.004,-1.22,1.18)
}
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
  if(!stick.hasPointerCapture(e.pointerId))return
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,n=Math.max(36,Math.hypot(x,y))
  joy.x=x/n;joy.y=y/n;stick.firstElementChild.style.transform=`translate(${joy.x*36}px,${joy.y*36}px)`
}
stick.onlostpointercapture=pause
function move(dt){
  const down=(a,b)=>Number(keys.has(a)||keys.has(b))
  let x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joy.x,z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+joy.y
  const mag=Math.hypot(x,z)
  if(mag<.18){x=z=0}
  const speed=driving?32/3.6:(riding?7:down('ShiftLeft','ShiftRight')?6:3.6)*(boost>t?1.6:1)
  const step=dt*speed*Math.min(1,mag)/Math.max(1,mag)
  const dx=step*(x*Math.cos(yaw)-z*Math.sin(yaw)),dz=step*(x*Math.sin(yaw)+z*Math.cos(yaw))
  const firing=jetpack&&!room&&!roof&&!under&&!train.riding&&(keys.has('Space')||jetHeld)
  thrust+=((firing?1:0)-thrust)*Math.min(1,dt*6)
  if(firing){
    fly.x+=dt*(Math.sin(yaw)*16+x*26)
    fly.z+=dt*(-Math.cos(yaw)*16+z*26)
    const f=Math.hypot(fly.x,fly.z)
    if(f>17){fly.x*=17/f;fly.z*=17/f}
  }else if(fly.x||fly.z){
    const k=Math.exp(-3.5*dt);fly.x*=k;fly.z*=k
    if(Math.hypot(fly.x,fly.z)<.4)fly.x=fly.z=0
  }
  const oldX=p.x,oldZ=p.z
  const pad=driving?.68:.36
  if(train.riding){p.x=train.x;p.z=train.z}
  else if(ride)advanceRide(dt)
  else if(jetpack&&jump>30){
    p.x=T.MathUtils.clamp(p.x+dx+fly.x*dt,meta.bounds.x0+8,meta.bounds.x1-8)
    p.z=T.MathUtils.clamp(p.z+dz+fly.z*dt,meta.bounds.z0+8,meta.bounds.z1-8)
  }else{
    const stuck=collision(p.x,p.z,0),fast=Math.hypot(fly.x,fly.z)
    if(!collision(p.x+dx+fly.x*dt,p.z,pad)||stuck)p.x+=dx+fly.x*dt
    else{fly.x=0;if(fast>7){sfx.bump(1);shake=Math.max(shake,.55)}}
    if(!collision(p.x,p.z+dz+fly.z*dt,pad)||stuck)p.z+=dz+fly.z*dt
    else{fly.z=0;if(fast>7){sfx.bump(1);shake=Math.max(shake,.55)}}
  }
  if(!ride&&!room&&!roof){
    for(const c of cast){
      const dx2=p.x-c.x,dz2=p.z-c.z,d2=Math.hypot(dx2,dz2)
      if(d2>.001&&d2<.85&&jump<1.5){
        p.x+=dx2/d2*(.85-d2);p.z+=dz2/d2*(.85-d2)
        if(t>bumpAt){bumpAt=t+.5;c.greet=t+1.4;sfx.bump(.5);shake=Math.max(shake,.3)}
      }
    }
  }
  const d=Math.hypot(p.x-oldX,p.z-oldZ)
  if(d>.0001){
    const target=Math.atan2(-(p.x-oldX),-(p.z-oldZ))
    faceYaw+=Math.atan2(Math.sin(target-faceYaw),Math.cos(target-faceYaw))*Math.min(1,dt*12)
    player.rotation.y=faceYaw
    phase+=d*(riding||driving||fly.x||fly.z?1.5:4)
  }
  velocity=T.MathUtils.clamp(velocity+dt*(firing?27:0)-dt*16,-12,firing?9.5:5.6)
  const landing=jump>0&&jump+dt*velocity<=0&&velocity<-4.5
  jump=T.MathUtils.clamp(jump+dt*velocity,0,jetpack?34:50)
  if(landing){sfx.thunk();shake=Math.max(shake,.5)}
  if(jetpack)setJet(thrust)
  if(!jump)velocity=0
  if(train.riding){p.y=elevation(p.x,p.z)+1.15;faceYaw=train.angle;player.rotation.y=faceYaw}
  else if(under)p.y=tunnelFloor(p.x,p.z,elevation)
  else if(!room)p.y=roof?tower.roofHeight:elevation(p.x,p.z)
  else if(!ride)p.y=0
  player.position.copy(p);player.position.y+=jump
  walkAmt+=((mag>.18?1:0)-walkAmt)*Math.min(1,dt*9)
  player.pose(phase,walkAmt,riding,holding,jump,driving,jetpack?thrust:undefined)
  const stepMark=Math.floor(phase/Math.PI)
  if(stepMark!==lastStep){
    lastStep=stepMark
    if(d>.0001&&!riding&&!driving&&audioReady())sfx.step()
  }
  const pov=firstPerson||ride?.kind==='step'
  const target=new T.Vector3(p.x,p.y+(pov?1.62:1.35)+jump*.7,p.z)
  const back=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  let len=.35
  if(!pov)while(len<(riding?6:room?3.5:4.4)&&!collision(p.x+back.x*len,p.z+back.z*len,.18,true))len+=.22
  if(pov)camLen=.35
  else camLen+=(len-camLen)*Math.min(1,dt*(len<camLen?16:5))
  const reach=Math.min(camLen,len)
  player.visible=reach>1.05
  if(!player.visible){
    camera.position.copy(target);camera.lookAt(target.sub(back))
  }else{
    camera.position.copy(target).addScaledVector(back,reach-.21)
    camera.position.y=T.MathUtils.clamp(camera.position.y,p.y+.36,room?4.45:Infinity)
    camera.lookAt(target.clone().addScaledVector(back,-18))
  }
  if(shake>0){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake*.6;shake*=Math.exp(-5*dt);if(shake<.01)shake=0}
  if(!room)for(const c of cast){
    const near=(p.x-c.x)**2+(p.z-c.z)**2<16900
    if(!(c.model.visible=near))continue
    const greeting=t<c.greet
    if(greeting)c.model.rotation.y=Math.atan2(c.x-p.x,c.z-p.z)
    c.model.position.y=c.y+(greeting?Math.abs(Math.sin((c.greet-t)*7))*.22:0)
    c.model.pose(t*2.3+c.seed,.08,false,greeting,0,false)
  }
}
let last=0,refresh=0
function tick(now){
  if(!playing)return
  const dt=T.MathUtils.clamp((now-last)/1000,0,.07);last=now
  if(!dialog.open){
    t+=dt;move(dt)
    if(room)room.animate(t,dt)
    else updateWorld(p,t,night,under)
    if(now>=refresh){nearestAction();locate();radar();refresh=now+110}
    renderer.render(activeScene(),camera)
  }
  requestAnimationFrame(tick)
}
$('play').innerHTML=playText;$('play').disabled=false
$('play').onclick=async()=>{
  $('play').disabled=true;$('play').textContent='Building campus...'
  await new Promise(resolve=>setTimeout(resolve,60))
  try{
    init()
    updateWorld??=await makeWorld(scene)
    playing=true;travel(0);tick(performance.now())
    $('title').hidden=true;$('hud').hidden=false;document.body.classList.add('playing')
    $('hint').hidden=false;setTimeout(()=>$('hint').hidden=true,7500)
  }catch(error){
    playing=false;console.error(error)
    $('error').textContent='Could not start 3D. Check WebGL 2 and reload. '+error.message
  }
  $('play').innerHTML=playText;$('play').disabled=false
}
if(import.meta.env.DEV)window.campus={travel,sites,blocked,p,camera,enter,venues,entrances,collision,spawn,useAction,cast,stats:()=>renderer.info.render,state:()=>({room,venue,floor,ride,focus,under,jetpack,jump,fly:{...fly},jetHeld,thrust,space:keys.has('Space'),velocity})}
