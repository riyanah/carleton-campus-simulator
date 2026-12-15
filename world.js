import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import data from './map.json'
import {finishFor,floorsFor,heightFor,makeTrail,principalRe,shortName,surfaceFor} from './campus.js'
import {prepareTunnels,showTunnels} from './tunnels.js'

export const meta=data.meta
export const tunnelLinks=data.tunnelLinks||[]
const {buildings,trees,ground}=data
const COLS=meta.dem.cols
export const venues=data.directory.map(([id,kind,floors,x,z,angle,dims,mapped])=>{
  const [title,,outline]=buildings[id]
  const name=title||`${kind==='apartments'?'Apartments':'Campus building'} ${id+1}`
  return {id,kind,floors:floorsFor(name,floors),x,z,angle,dims,mapped,name,outline}
})
export const venueNamed=name=>venues.find(v=>v.name===name)
export const findVenue=re=>venues.find(v=>re.test(v.name))
export const library=venueNamed('MacOdrum Library')
export const centre=findVenue(/^Nideyinàn/)
export const tower=venueNamed('Dunton Tower')
export const station=venueNamed('Carleton Station')
export const entrances=venues
export const sites=makeTrail(venues,meta.lookout)
export const colleges=buildings.filter(([name])=>/House$|Commons|Nideyinàn/.test(name||'')).map(([name,,p])=>[
  name,p.reduce((s,[x])=>s+x,0)/p.length,p.reduce((s,[,z])=>s+z,0)/p.length
])
let seed=110
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const pick=a=>a[Math.floor(rnd()*a.length)]
let dem=data.dem.slice()
for(let k=0;k<3;k++){
  const next=dem.map((h,i)=>{
    const col=i%COLS,row=Math.floor(i/COLS)
    const at=(c,r)=>c<0||r<0||c>=COLS||r>=meta.dem.rows?h:dem[r*COLS+c]
    return (h*4+at(col+1,row)+at(col-1,row)+at(col,row+1)+at(col,row-1))/8
  })
  dem=next
}
export function elevation(x,z){
  const {x0,z0,step,cols,rows,base}=meta.dem
  const u=T.MathUtils.clamp((x-x0)/step,0,cols-1.001)
  const v=T.MathUtils.clamp((z-z0)/step,0,rows-1.001)
  const a=Math.floor(u),b=Math.floor(v),i=a+cols*b,L=T.MathUtils.lerp
  return L(L(dem[i],dem[i+1],u-a),L(dem[i+cols],dem[i+cols+1],u-a),v-b)-base
}
function canvas(w,h=w){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function texture(ctx){
  const t=new T.CanvasTexture(ctx.canvas)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}
const barriers=new Map()
function barrier(points,name,holes=[]){
  const X=points.map(p=>p[0]),Z=points.map(p=>p[1])
  const b={rings:[points,...holes],name,x0:Math.min(...X),x1:Math.max(...X),z0:Math.min(...Z),z1:Math.max(...Z)}
  for(let i=Math.floor((b.x0-2)/40);i<=Math.floor((b.x1+2)/40);i++)
    for(let j=Math.floor((b.z0-2)/40);j<=Math.floor((b.z1+2)/40);j++){
      const key=i*100+j
      if(!barriers.has(key))barriers.set(key,[])
      barriers.get(key).push(b)
    }
}
export function blocked(x,z,pad=.36,cam=false){
  if(x<meta.bounds.x0||x>meta.bounds.x1||z<meta.bounds.z0||z>meta.bounds.z1)return 'Campus edge'
  for(const b of barriers.get(Math.floor(x/40)*100+Math.floor(z/40))||[]){
    if(x<b.x0-pad||x>b.x1+pad||z<b.z0-pad||z>b.z1+pad||cam&&b.name==='Water')continue
    let inside=false
    for(const p of b.rings)for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [a,h]=p[i],[u,v]=p[j],dx=u-a,dz=v-h
      if((h>z)!==(v>z)&&x<a+dx*(z-h)/dz)inside=!inside
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-h)*dz)/(dx*dx+dz*dz||1)))
      if((a+t*dx-x)**2+(h+t*dz-z)**2<pad*pad)return b.name
    }
    if(inside)return b.name
  }
}
const autumn=['#8e2a22','#c4512c','#e0a04a','#2f4a32','#1c1c1c','#a33b24','#6d7a3a']
export const atlas=canvas(2560)
const streets=ground.filter(([t,,,,,,name])=>t==='road'&&name)
export function streetAt(x,z){
  let best=Infinity,name=''
  for(const [ ,width,p,,,,street] of streets)for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[u,v]=p[i],dx=u-a,dz=v-b
    const t=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    const d=(x-a-t*dx)**2+(z-b-t*dz)**2
    if(d<best&&d<(width/2+2)**2){best=d;name=street}
  }
  return name
}
export function buildingAt(x,z,range=26){
  let best=range*range,name='',inside
  for(const [n,,p] of buildings){
    if(!n)continue
    let hit=false
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [a,b]=p[i],[u,v]=p[j],dx=u-a,dz=v-b
      if((b>z)!==(v>z)&&x<a+dx*(z-b)/dz)hit=!hit
      const t=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1),d=(a+t*dx-x)**2+(b+t*dz-z)**2
      if(d<best){best=d;name=n}
    }
    if(hit)inside=n
  }
  return inside||name&&`Near ${name}`
}
function landscape(scene,ortho){
  const c=canvas(4096),colors={grass:'#6d8a45',woods:'#3d5a38',paved:'#b7b3ab',pitch:'#3f7a48',path:'#d9d4c8',road:'#4a4e53',rail:'#3a342f',water:'#2c6d90'}
  if(ortho){c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(ortho,0,0,4096,4096);c.restore()}
  c.scale(1.6,1.6);c.translate(1280,1280)
  if(!ortho){c.fillStyle='#7f944c';c.fillRect(-1280,-1280,2560,2560)}
  const path=p=>{c.beginPath();for(const [x,z] of p)c.lineTo(x,z)}
  c.lineJoin='round';c.lineCap='round'
  path([[-25,50],[35,32],[51,86],[-4,106]]);c.fillStyle='#d9c8b5';c.fill()
  for(const v of entrances){
    if(!principalRe.test(v.name))continue
    c.save();c.translate(v.x,v.z);c.rotate(-v.angle)
    c.fillStyle='#c7c2b7'
    if(v.name==='Carleton Station'&&v.dims[1]>50){
      c.beginPath();c.ellipse(0,0,31,19,0,0,7);c.fill()
    }else{
      c.fillRect(-6,-1,12,7);c.fillRect(-2,5,4,7)
    }
    c.restore()
  }
  for(const kind of Object.keys(colors)){
    if(kind==='road')for(const [t,w,p] of ground){
      if(t==='road'){path(p);c.strokeStyle=ortho?'#c4bfb566':'#c4bfb5';c.lineWidth=w+.95;c.stroke()}
    }
    for(const [t,w,p,road,lanes,one,,surface] of ground){
      if(t!==kind)continue
      if(ortho&&(t==='grass'||t==='woods'||t==='paved'||t==='water'))continue
      path(p);c.fillStyle=c.strokeStyle=colors[t]
      if(!w)c.fill()
      else{
        if(road==='cycleway')c.strokeStyle='#3d6d62'
        if(t==='rail')c.strokeStyle='#2c2926'
        if(surface==='asphalt'&&t==='path')c.strokeStyle='#a09c96'
        c.lineWidth=w;c.stroke()
        if(road==='steps'||(t==='road'&&lanes>1)){
          c.save();c.lineCap='butt'
          if(road==='steps'){c.strokeStyle='#9c948a';c.setLineDash([.38,.45]);c.stroke()}
          else{
            c.lineWidth=.31
            for(let lane=1;lane<lanes;lane++){
              const centre=!one&&lane===Math.ceil(lanes/2)
              c.strokeStyle=centre?'#e9bd62':'#e5e3d8'
              c.setLineDash(centre?[]:[3,5])
              const offset=w*(lane/lanes-.5)
              path(p.map(([x,z],i)=>{
                const [a,b]=p[Math.max(0,i-1)],[u,v]=p[Math.min(p.length-1,i+1)]
                const k=offset/(Math.hypot(u-a,v-b)||1)
                return [x-(v-b)*k,z+(u-a)*k]
              }))
              c.stroke()
            }
          }
          c.restore()
        }
      }
      if(t==='water')barrier(p,'Water')
      if(t==='woods'){
        const X=p.map(a=>a[0]),Z=p.map(a=>a[1]),x0=Math.min(...X),z0=Math.min(...Z)
        for(let x=x0;x<Math.max(...X);x+=8)for(let z=z0;z<Math.max(...Z);z+=8)
          if(c.isPointInPath((x+1280)*1.6,(z+1280)*1.6))trees.push([x+rnd()*6,z+rnd()*6])
      }
    }
  }
  for(const [kind,x,z,angle,w] of data.fixtures){
    if(kind!=='crossing')continue
    c.save();c.translate(x,z);c.rotate(angle);c.fillStyle='#f6f3e7'
    for(let i=.25;i<w-.5;i+=1)c.fillRect(-1.65,i-w/2,3.3,.52)
    c.restore()
  }
  atlas.drawImage(c.canvas,0,0,2560,2560)
  atlas.translate(1280,1280)
  for(const [name,,p,,,,holes] of buildings){
    barrier(p,name||'Building',holes)
    for(const ctx of [atlas,c]){
      ctx.save();if(ctx===c)ctx.translate(4,5)
      ctx.beginPath()
      for(const ring of [p,...holes]){
        ctx.moveTo(...ring[0]);for(const [x,z] of ring)ctx.lineTo(x,z);ctx.closePath()
      }
      ctx.fillStyle=ctx===atlas?'#ac6854':(ortho?'#1a121080':'#44263a48');ctx.fill('evenodd');ctx.restore()
    }
  }
  atlas.textAlign='center';atlas.textBaseline='middle'
  const labelled=new Set()
  for(const [name,,p] of buildings){
    if(!name||labelled.has(name))continue
    const X=p.map(a=>a[0]),Z=p.map(a=>a[1]),w=Math.max(...X)-Math.min(...X),d=Math.max(...Z)-Math.min(...Z)
    if(Math.min(w,d)<16&&Math.max(w,d)<34)continue
    labelled.add(name)
    const short=shortName(name)
    atlas.font='600 8.6px sans-serif'
    const cx=(Math.min(...X)+Math.max(...X))/2,cz=(Math.min(...Z)+Math.max(...Z))/2
    atlas.strokeStyle='#f4ecd8';atlas.lineWidth=2.6;atlas.strokeText(short,cx,cz)
    atlas.fillStyle='#2d2016';atlas.fillText(short,cx,cz)
  }
  atlas.font='600 8.2px sans-serif'
  const seenStreets=new Set()
  for(const [t,w,p,,,,name] of ground){
    if(!name||(t!=='road'&&t!=='path'))continue
    if(seenStreets.has(name))continue
    let longest=0,mid=null,angle=0
    for(let i=1;i<p.length;i++){
      const [a,b]=p[i-1],[u,v]=p[i],l=Math.hypot(u-a,v-b)
      if(l>longest){longest=l;mid=[(a+u)/2,(b+v)/2];angle=Math.atan2(v-b,u-a)}
    }
    if(!mid||longest<55)continue
    seenStreets.add(name)
    atlas.save();atlas.translate(...mid)
    if(Math.abs(angle)>Math.PI/2)angle+=Math.PI
    atlas.rotate(angle)
    atlas.strokeStyle='#3f3b32';atlas.lineWidth=2.4;atlas.strokeText(name,0,-w/2-3.6)
    atlas.fillStyle='#f7efdb';atlas.fillText(name,0,-w/2-3.6)
    atlas.restore()
  }
  for(let i=trees.length-1;i>=0;i--){
    const [x,z]=trees[i]
    if(blocked(x,z,1)||sites.some(([,u,v])=>Math.hypot(x-u,z-v)<6)){
      trees.splice(i,1);continue
    }
    c.fillStyle='#46263a45';c.beginPath();c.ellipse(x+2,z+3,4,2.7,.8,0,7);c.fill()
    for(let i=0;i<36;i++){c.fillStyle=pick(autumn);c.fillRect(x+rnd()*10-5,z+rnd()*10-5,.45,.26)}
  }
  for(let i=0;i<80000;i++){
    c.fillStyle=rnd()<.5?'#60263312':'#fffad41c';c.fillRect(rnd()*1650-900,rnd()*1250-600,1+rnd()*4,1.5)
  }
  const grain=canvas(256)
  grain.fillStyle='#fafafa';grain.fillRect(0,0,256,256)
  for(let i=0;i<25000;i++){
    grain.fillStyle=i%2?'#66666655':'#ffffff99'
    grain.fillRect(rnd()*256,rnd()*256,1.5,1.5)
  }
  const aoMap=new T.CanvasTexture(grain.canvas)
  aoMap.wrapS=aoMap.wrapT=T.RepeatWrapping;aoMap.repeat.set(32,32);aoMap.channel=1
  const mat=new T.MeshLambertMaterial({map:texture(c),aoMap})
  const {x0,x1,z0,z1}=meta.bounds
  for(let x=Math.floor(x0/256)*256;x<x1;x+=256)for(let z=Math.floor(z0/256)*256;z<z1;z+=256){
    const plane=new T.PlaneGeometry(256,256,32,32).rotateX(-Math.PI/2).translate(x,0,z)
    const {position:pos,uv}=plane.attributes
    plane.setAttribute('uv1',uv.clone())
    for(let i=0;i<pos.count;i++){
      pos.setY(i,elevation(pos.getX(i),pos.getZ(i)))
      uv.setXY(i,.5+pos.getX(i)/2560,.5-pos.getZ(i)/2560)
    }
    plane.computeVertexNormals()
    const land=new T.Mesh(plane,mat)
    land.receiveShadow=true;scene.add(land)
  }
}
function detailing(scene){
  const chunks=new Map(),dummy=new T.Object3D(),color=new T.Color()
  function add(x,y,z,w,h,d,angle,tint){
    const key=`${Math.floor(x/130)}:${Math.floor(z/130)}`
    if(!chunks.has(key))chunks.set(key,[])
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=angle;dummy.updateMatrix()
    chunks.get(key).push([dummy.matrix.clone(),tint])
  }
  for(const [kind,x,z] of data.fixtures){
    if(kind==='crossing'||blocked(x,z,0))continue
    const y=elevation(x,z),metal='#3c4850'
    const draw=(a,b,c,w,h,d,tint)=>add(x+a,y+b,z+c,w,h,d,0,tint)
    if(kind==='street_lamp'||kind==='bus_stop'){
      const bus=kind==='bus_stop',h=bus?2.8:5.6
      draw(0,h/2,0,.11,h,.11,metal)
      draw(0,.25,0,.24,.55,.24,metal)
      draw(0,h,0,bus?.46:.72,bus?.75:.16,.36,bus?'#b51b31':metal)
      draw(0,h-.18,0,bus?.48:.58,.19,.37,'#fff6d7')
    }else if(kind==='bench'){
      for(const s of [-1,1])draw(s*.68,.22,0,.11,.44,.53,metal)
      for(let i=0;i<4;i++)draw(0,.47,i*.14-.2,1.85,.08,.12,'#985c39')
      draw(0,.76,-.27,1.85,.34,.08,'#ad7047')
    }else if(kind==='bicycle_parking'){
      for(let i=-1;i<=1;i++){
        for(const s of [-1,1])draw(i*.62,.39,s*.36,.055,.78,.055,metal)
        draw(i*.62,.78,0,.055,.055,.78,metal)
      }
    }else{
      draw(0,.47,0,.56,.94,.56,metal)
      draw(0,.94,0,.6,.13,.6,kind==='recycling'?'#297697':'#232a30')
    }
  }
  return {add,finish(){
    const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
    for(const items of chunks.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c))})
      mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
    }
  }}
}
function facade(type){
  const c=type===4?canvas(1024,512):canvas(256,128)
  const fill=(s,...a)=>{c.fillStyle=s;c.fillRect(...a)}
  fill(['#c3a07e','#914d39','#b7b3a9','#55798a','#72a0b4','#9a7359','#dbb675','#3e464c','#cab89b','#8b442c','#aa9f91','#9a948b'][type],0,0,256,128)
  if([0,1,6].includes(type))for(let y=0;y<128;y+=4){
    fill('#fff3db40',0,y,256,.7)
    for(let x=y%8?0:6;x<256;x+=12)fill('#fff3db40',x,y,.65,4)
  }
  if(type===10||type===11){
    fill(type===10?'#2a3239':'#726f69',0,22,256,82)
    for(let x=0;x<256;x+=16)fill('#ffffff2a',x,22,1,82)
  }else if(type===4){
    for(let y=0;y<512;y+=64)for(let x=(y/64%2)*32-128;x<1024;x+=64){
      for(const d of [0,64]){
        c.beginPath();c.moveTo(x+32+d/2,y+d);c.lineTo(x+d/2,y+64-d);c.lineTo(x+64+d/2,y+64-d);c.closePath()
        const g=c.createLinearGradient(x,y,x+22,y+64)
        g.addColorStop(0,pick(['#aac7d7','#618896','#dbe6eb','#648eab','#91bacc','#354e68']))
        g.addColorStop(1,pick(['#708e9e','#294761','#c5d1db','#46708c','#91aec0']))
        c.fillStyle=g;c.fill();c.strokeStyle='#dbe4ec';c.stroke()
      }
    }
  }else{
    const glass=[3,5,7].includes(type)
    for(let i=0;i<4;i++){
      const x=i*64,w=glass?62:type===8?64:44,h=glass?123:type===8?62:75,y=glass?1:22
      fill('#3b3840',x,y,w,h)
      const g=c.createLinearGradient(0,y,0,y+h)
      g.addColorStop(0,'#87aabd');g.addColorStop(.72,'#425d72');g.addColorStop(1,'#29374a')
      fill(g,x+2,y+5,w-4,h-8)
      fill('#dbe4db99',x+w*.5,y,2,h);fill('#bfc2b9',x,y+h*.72,w,2)
      if(type===8)fill('#635544',x,19,5,70)
      if(type===9)fill('#713d2d',x,0,14,128)
      if(type===7)fill('#bac3c5',x,0,3,128)
    }
    fill('#f1dbbc',0,0,256,5);fill('#44293470',0,5,256,4)
    if(type===6)fill('#fff1d3',0,106,256,5)
  }
  const map=texture(c);map.wrapS=map.wrapT=T.RepeatWrapping
  if(type===4)map.repeat.set(.25,.25)
  return new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
}
function tintGeo(geo,hex){
  const col=new T.Color(hex||'#ffffff')
  const n=geo.getAttribute('position').count,arr=new Float32Array(n*3)
  for(let i=0;i<n;i++){arr[i*3]=col.r;arr[i*3+1]=col.g;arr[i*3+2]=col.b}
  geo.setAttribute('color',new T.Float32BufferAttribute(arr,3))
}
function wallTint(hex){
  if(!hex)return '#ffffff'
  return '#'+new T.Color(hex).lerp(new T.Color('#f4efe6'),.4).getHexString()
}
function architecture(scene){
  const detail=detailing(scene)
  const mats=Array.from({length:12},(_,i)=>facade(i)),batches=new Map()
  const bases=buildings.map(([,,p])=>p.reduce((s,[x,z])=>s+elevation(x,z),0)/p.length)
  function volume(p,y,h,low,type,floors,holes=[],trim=false,wall='#ffffff',roofHex='#7a7670'){
    const [x,z]=p[0],key=`${Math.floor(x/250)}:${Math.floor(z/250)}`
    if(!batches.has(key))batches.set(key,Array.from({length:13},()=>[]))
    const batch=batches.get(key)
    const points=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
    const shape=new T.Shape(points(p))
    shape.holes=holes.map(r=>new T.Path(points(r)))
    const roof=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,y+h,0)
    tintGeo(roof,roofHex)
    batch[12].push(roof)
    const v=[],uv=[]
    for(const ring of [p,...holes])for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[u,w]=ring[(i+1)%ring.length],len=Math.hypot(a-u,b-w)
      const bays=Math.max(1,Math.round(len/(type===7?3.45:type===4?2.8:2.25))),width=bays/4
      const bottom=low*floors/h
      v.push(a,y+low,b,u,y+low,w,a,y+h,b,u,y+low,w,u,y+h,w,a,y+h,b)
      uv.push(0,bottom,width,bottom,0,floors,width,bottom,width,floors,0,floors)
      if(!trim||len<.5)continue
      const angle=-Math.atan2(w-b,u-a)
      const band=(level,height,depth,c)=>detail.add((a+u)/2,y+level,(b+w)/2,len+.06,height,depth,angle,c)
      band(h,.34,.52,type===4?'#dce6ea':'#b8b4a9')
      if(type===7||type===8||type===6||type===10){
        for(let j=1;j<=floors;j++)band(j*h/floors-.36,type===7?.93:.48,type===7?.98:.7,type===8?'#c7b392':'#b5b2a9')
      }
      if(type===4)band(4.05,.65,.85,'#3c4b58')
      if(type===5||type===7||type===6||type===3){
        for(let j=0;j<bays;j++){
          const t=j/bays,cedar=type===5,grid=type===7
          detail.add(a+t*(u-a),y+h*(cedar?.71:.5),b+t*(w-b),cedar?.19:grid?.48:type===6?.29:.085,h*(cedar?.5:1),cedar?1.45:grid?.92:.32,angle,cedar?'#cb8e4b':grid?'#c3bdb1':type===6?'#c9bba6':'#72828c')
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
    tintGeo(geo,wall)
    batch[type].push(geo)
  }
  const heights=buildings.map(([name,height])=>heightFor(name,height))
  buildings.forEach(([name,,p,kind,material,floors,holes],i)=>{
    const type=finishFor(name,kind,material),h=heights[i]
    floors=floorsFor(name,floors)
    if(name==='Dunton Tower'&&tower)tower.roofHeight=bases[i]+h
    const surf=surfaceFor(name),wall=wallTint(surf.colour),roof=surf.roof||'#6a6d70'
    if(type===4){
      volume(p,bases[i],4,-6,3,1,holes,false,wall,roof)
      volume(p,bases[i],h,4,4,5,holes,true,wall,roof)
    }else volume(p,bases[i],h,-6,type,floors,holes,!!name,wall,roof)
  })
  for(const [p,h,low,material,canopy,id] of data.parts){
    const [name,, ,kind]=buildings[id]||[]
    if(!canopy&&name==='Dunton Tower'&&h<=(heights[id]||0))continue
    const y=bases[id]??elevation(...p[0])
    const bottom=canopy?low:Math.max(low||-5,heights[id]||-5)
    const surf=surfaceFor(name||''),wall=wallTint(surf.colour),roof=surf.roof||'#6a6d70'
    volume(p,y,h,bottom,canopy?11:finishFor(name||'',kind,material),Math.max(1,Math.round(h/3.6)),[],false,wall,roof)
    if(canopy)for(const [x,z] of p)detail.add(x,y+low/2,z,.18,low,.18,0,'#525d60')
  }
  detail.finish()
  mats.push(new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide}))
  for(const batch of batches.values())batch.forEach((arr,i)=>{
    if(!arr.length)return
    const mesh=new T.Mesh(mergeGeometries(arr),mats[i]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)
  })
}
function forest(scene){
  const dummy=new T.Object3D(),color=new T.Color()
  const chunks=new Map()
  for(const [x,z] of trees){
    const id=`${Math.floor(x/145)}:${Math.floor(z/145)}`
    if(!chunks.has(id))chunks.set(id,[])
    chunks.get(id).push([x,z])
  }
  const bark=new T.CylinderGeometry(.12,.32,1,6),crown=new T.DodecahedronGeometry(1)
  const wood=new T.MeshLambertMaterial({color:'#624032'}),leaf=new T.MeshLambertMaterial({flatShading:true})
  for(const pts of chunks.values()){
    const stems=new T.InstancedMesh(bark,wood,pts.length),tops=new T.InstancedMesh(crown,leaf,pts.length*6)
    pts.forEach(([x,z],i)=>{
      const y=elevation(x,z),s=.65+rnd()*.76
      dummy.position.set(x,y+2*s-.3,z);dummy.scale.set(s,s*5,s);dummy.rotation.set(0,0,0);dummy.updateMatrix();stems.setMatrixAt(i,dummy.matrix)
      const base=pick(autumn)
      for(let j=0;j<6;j++){
        const a=j*1.26,top=j===5
        dummy.position.set(x+(top?0:Math.cos(a)*1.65*s),y+s*(top?8:5+rnd()*1.4),z+(top?0:Math.sin(a)*1.65*s))
        dummy.rotation.set(rnd(),a,rnd());dummy.scale.set(2.3*s,2.8*s,2.2*s);dummy.updateMatrix()
        tops.setMatrixAt(i*6+j,dummy.matrix);tops.setColorAt(i*6+j,color.set(base).offsetHSL(rnd()*.038,0,top?.1:rnd()*.09-.06))
      }
    })
    tops.castShadow=stems.castShadow=true;scene.add(tops,stems)
  }
}
export function part(parent,geo,color,x,y,z){
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m
}
export const box=(p,c,x,y,z,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),c,x,y,z)
export const tube=(p,c,x,y,z,r,h,n=24)=>part(p,new T.CylinderGeometry(r,r,h,n),c,x,y,z)
function label(parent,text,x,y,z,w,h,angle,color='#ab202a'){
  const c=canvas(1024,160)
  c.fillStyle=color;c.fillRect(0,0,1024,160)
  c.fillStyle='white';c.font='600 82px sans-serif';c.textAlign='center';c.fillText(text,512,110,950)
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide}))
  m.position.set(x,y,z);m.rotation.y=angle;parent.add(m)
}
function bridges(scene){
  const decks=[]
  for(const item of ground){
    if(item[0]!=='road'||item[8]!=='yes')continue
    const pts=item[2],width=item[1]||8
    for(let i=1;i<pts.length;i++){
      const [a,b]=pts[i-1],[u,v]=pts[i],len=Math.hypot(u-a,v-b)
      if(len<1.5||len>80)continue
      const y=Math.max(elevation(a,b),elevation(u,v))+.42
      const g=new T.BoxGeometry(len,.32,Math.min(width+1.2,16))
      g.rotateY(Math.atan2(u-a,v-b))
      g.translate((a+u)/2,y,(b+v)/2)
      decks.push(g)
    }
  }
  if(!decks.length)return
  const mesh=new T.Mesh(mergeGeometries(decks),new T.MeshLambertMaterial({color:'#5a5f64'}))
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
}
export const train={x:0,z:0,angle:0,riding:false,path:[],i:0,dir:1,mesh:null}
function buildTrain(scene){
  const segs=(data.rails||[]).filter(r=>!r[2]).map(r=>r[1])
  if(segs.length<1)return
  const anchor=station||{x:0,z:0}
  const distSeg=pts=>{
    let best=Infinity
    for(let i=1;i<pts.length;i++){
      const [a,b]=pts[i-1],[u,v]=pts[i],dx=u-a,dz=v-b
      const t=Math.max(0,Math.min(1,((anchor.x-a)*dx+(anchor.z-b)*dz)/(dx*dx+dz*dz||1)))
      best=Math.min(best,Math.hypot(anchor.x-(a+t*dx),anchor.z-(b+t*dz)))
    }
    return best
  }
  let si=0,best=Infinity
  segs.forEach((s,i)=>{const d=distSeg(s);if(d<best){best=d;si=i}})
  const used=new Set([si])
  let path=segs[si].slice()
  const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<12
  let grew=true
  while(grew){
    grew=false
    for(let i=0;i<segs.length;i++){
      if(used.has(i))continue
      const s=segs[i],head=path[0],tail=path[path.length-1]
      if(near(tail,s[0])){path.push(...s.slice(1));used.add(i);grew=true}
      else if(near(tail,s[s.length-1])){path.push(...[...s].reverse().slice(1));used.add(i);grew=true}
      else if(near(head,s[s.length-1])){path.unshift(...s.slice(0,-1));used.add(i);grew=true}
      else if(near(head,s[0])){path.unshift(...[...s].reverse().slice(0,-1));used.add(i);grew=true}
    }
  }
  const samples=[]
  const push=(x,z)=>{
    const last=samples[samples.length-1]
    if(!last||Math.hypot(x-last[0],z-last[1])>3.2)samples.push([x,z])
  }
  push(...path[0])
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[u,v]=path[i],len=Math.hypot(u-a,v-b)||1
    for(let d=4;d<=len;d+=4)push(a+(u-a)*d/len,b+(v-b)*d/len)
  }
  if(samples.length<2)return
  train.path=samples
  let bi=0,bd=Infinity
  samples.forEach(([x,z],i)=>{const d=Math.hypot(x-anchor.x,z-anchor.z);if(d<bd){bd=d;bi=i}})
  train.i=bi;train.x=samples[bi][0];train.z=samples[bi][1]
  const mesh=new T.Group()
  const car=(ox,len)=>{
    box(mesh,'#161616',ox,1.35,0,len,2.25,2.45)
    box(mesh,'#c8102e',ox,2.2,0,len,.22,2.5)
    box(mesh,'#d5e4ec',ox,1.65,1.26,len*.7,.62,.05)
    box(mesh,'#d5e4ec',ox,1.65,-1.26,len*.7,.62,.05)
  }
  car(-4.3,7.2);car(4.5,7.4)
  mesh.userData.train=true
  scene.add(mesh)
  train.mesh=mesh
}
function landmarks(scene){
  const group=(x,z,a=0)=>{
    const g=new T.Group();g.position.set(x,elevation(x,z),z);g.rotation.y=a;scene.add(g);return g
  }
  for(const v of entrances){
    const g=group(v.x,v.z,v.angle)
    const principal=principalRe.test(v.name)&&v.name!=='Carleton Station'
    const text=shortName(v.name)
    if(principal){
      const trim=/Nicol|Richcraft|Azrieli/.test(v.name)?'#c8102e':'#3e4248'
      box(g,trim,0,3.7,1.35,8.6,.28,3.45)
      box(g,'#f6f3ee',0,3.54,1.35,8.3,.08,3.3)
      for(const s of [-1,1]){
        box(g,trim,s*3.73,1.6,2.6,.19,4,.19)
        box(g,'#243038',s*2.25,1.52,.12,2.15,3.54,.22)
        for(let i=1;i<=3;i++)box(g,'#d5d1c8',s*1.1*i,1.6,.26,.08,3.52,.08)
      }
    }
    box(g,'#1c242c',0,1.26,.06,2.32,2.72,.22)
    box(g,'#f4f0e8',0,2.74,.44,2.8,.13,1.1)
    label(g,text,0,principal?3.72:3.15,principal?3.1:.36,Math.min(7.4,Math.max(3,text.length*.15)),.55,0,'#c8102e')
    const door=new T.Group()
    door.position.set(-1.04,0,.21);g.add(door)
    box(door,'#6d8c98',1.04,1.26,0,2.08,2.5,.08)
    box(door,'#ead7aa',1.9,1.12,.08,.055,.6,.09)
    v.door=door;v.group=g
  }
  if(tower?.outline&&tower.roofHeight){
    const outline=tower.outline,y=tower.roofHeight
    let cx=0,cz=0
    for(const [x,z] of outline){cx+=x;cz+=z}
    cx/=outline.length;cz/=outline.length
    tower.roofPoint=[cx,cz]
    for(let i=0;i<outline.length;i++){
      const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
      const len=Math.hypot(u-x,v-z),ang=-Math.atan2(v-z,u-x)
      box(scene,'#c8102e',(x+u)/2,y+.62,(z+v)/2,len,.55,.28).rotation.y=ang
      box(scene,'#ded8d0',(x+u)/2,y+.18,(z+v)/2,len,.22,.55).rotation.y=ang
    }
    tube(scene,'#1a1a1a',cx,y+6,cz,.1,12,8)
    box(scene,'#c8102e',cx,y+11.4,cz,.7,.28,.7)
    const hut=group(cx+5,cz+3,.2);hut.position.y=y
    box(hut,'#d4cec4',0,1.25,0,3.6,2.5,2.8)
    box(hut,'#1a1a1a',0,1.1,1.45,1.2,2,.1)
    label(hut,'DT',0,2.35,1.55,1.4,.4,0,'#c8102e')
  }
  if(station){
    const xs=station.outline.map(p=>p[0]),zs=station.outline.map(p=>p[1])
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2
    const span=Math.max(16,Math.min(52,Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))))
    const g=group(cx,cz,station.angle)
    box(g,'#161616',0,3.4,0,span,.15,8)
    box(g,'#c8102e',0,3.2,0,span,.08,8.2)
    for(const s of [-1,0,1])box(g,'#2b2b2b',s*span*.28,1.6,-3.4,.2,3.2,.2)
    label(g,'O-TRAIN  2',0,4.05,4.2,9,.75,0,'#c8102e')
    label(g,'CARLETON',0,2.55,4.3,6.2,.5,0,'#161616')
  }
  for(const v of [centre,library,tower,findVenue(/^Athletics Building$/)].filter(Boolean)){
    const x=v.x+Math.sin(v.angle)*9,z=v.z+Math.cos(v.angle)*9
    if(blocked(x,z,.8))continue
    const pole=group(x,z,v.angle)
    tube(pole,'#1a1a1a',0,2.05,0,.05,4.1,8)
    box(pole,'#c8102e',.7,3.05,0,1.2,.7,.04)
    box(pole,'#f7f4f0',.55,3.05,.03,.22,.22,.02)
  }
  bridges(scene)
  buildTrain(scene)
}
function pedestrians(scene){
  const routes=[]
  for(const [type,,pts] of ground){
    if(type!=='path')continue
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],d=Math.hypot(x-u,z-v)
      if(d<16||d>75||rnd()>.24||blocked((x+u)/2,(z+v)/2))continue
      routes.push([x,z,u,v])
    }
  }
  if(!routes.length)return()=>{}
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),routes.length*5)
  mesh.frustumCulled=false;scene.add(mesh)
  const dummy=new T.Object3D(),color=new T.Color()
  const students=routes.map(([x,z,u,v])=>({x,z,dx:u-x,dz:v-z,d:Math.hypot(u-x,v-z)||1,shirt:pick(['#c8102e','#f4f1ea','#1a1a1a','#3a3a3a','#8d1d2c']),skin:pick(['#ac7651','#f1ba86','#865849'])}))
  return (p,t)=>{
    let n=0
    for(const [i,s] of students.entries()){
      if(Math.hypot(p.x-s.x,p.z-s.z)>125)continue
      const f=(t*1.36/s.d+i*.31)%2,b=1-Math.abs(1-f)
      const x=s.x+s.dx*b,z=s.z+s.dz*b,y=elevation(x,z)
      if(blocked(x,z))continue
      const a=Math.atan2(s.dx,s.dz)+(f>1?Math.PI:0)
      function block(col,h,w,l,d,offset=0,angle=0){
        dummy.rotation.set(angle,a,0,'YXZ')
        dummy.scale.set(w,l,d)
        dummy.position.set(x+Math.cos(a)*offset-Math.sin(a)*angle*.29,y+h,z-Math.sin(a)*offset-Math.cos(a)*angle*.29)
        dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n++,color.set(col))
      }
      block(s.shirt,1,.6,.74,.34)
      block(s.skin,1.55,.4,.4,.39)
      block('#322328',1.73,.43,.16,.44)
      for(const side of [-1,1])block('#293143',.34,.2,.69,.24,side*.13,side*.55*Math.cos(6*t+i))
    }
    mesh.count=n;mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
}
export async function makeWorld(scene){
  const ortho=await new Promise(resolve=>{
    const img=new Image()
    img.onload=()=>resolve(img)
    img.onerror=()=>resolve(null)
    img.src='/ortho.jpg'
  })
  landscape(scene,ortho);architecture(scene);forest(scene)
  landmarks(scene)
  prepareTunnels(scene,data,elevation)
  const sun=new T.DirectionalLight('#fff4e2',2.05),sky=new T.HemisphereLight('#f3f6fb','#c9d2b4',1.55)
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:5,far:210})
  sun.shadow.normalBias=.07;scene.add(sun,sky,sun.target)
  scene.fog=new T.FogExp2('#e4eef4',.0042)
  const skyMap=canvas(2048,1024),g=skyMap.createLinearGradient(0,240,0,520)
  g.addColorStop(0,'#5d97c8');g.addColorStop(.7,'#c5dff0');g.addColorStop(1,'#efe8dc')
  skyMap.fillStyle=g;skyMap.fillRect(0,0,2048,1024)
  for(let j=0;j<50;j++){
    const x=rnd()*2048,y=260+rnd()*230
    for(let k=0;k<18;k++){
      skyMap.fillStyle='#fff9ed73';skyMap.beginPath();skyMap.ellipse(x+100*rnd(),y-rnd()*12,10+rnd()*40,2+rnd()*10,0,0,7);skyMap.fill()
    }
  }
  const dome=new T.Mesh(new T.SphereGeometry(470,48,32),new T.MeshBasicMaterial({map:texture(skyMap),side:T.BackSide,fog:false}))
  scene.add(dome)
  const leaves=new T.InstancedMesh(new T.PlaneGeometry(.14,.09),new T.MeshBasicMaterial({side:T.DoubleSide}),180)
  const dummy=new T.Object3D()
  for(let i=0;i<180;i++)leaves.setColorAt(i,new T.Color(pick(autumn)))
  scene.add(leaves)
  const staticMeshes=scene.children.filter(m=>m.isMesh&&m!==leaves&&m!==dome&&!m.userData.tunnel&&!m.userData.train)
  for(const m of staticMeshes){
    if(m.isInstancedMesh)m.computeBoundingSphere()
    else m.geometry.computeBoundingSphere()
  }
  const walk=pedestrians(scene)
  let lastT=0
  return (p,t,evening,under)=>{
    const dt=Math.min(.05,Math.max(0,t-lastT));lastT=t
    walk(p,t)
    showTunnels(!!under)
    dome.visible=leaves.visible=!under
    if(train.mesh)train.mesh.visible=!under
    if(train.path.length>1){
      const step=dt*(train.riding?3.4:2.2)
      let next=train.i+train.dir*step
      if(next>=train.path.length-1){next=train.path.length-2;train.dir=-1}
      if(next<0){next=1;train.dir=1}
      const i0=Math.max(0,Math.min(train.path.length-2,Math.floor(next)))
      const f=next-i0
      const [a,b]=train.path[i0],[u,v]=train.path[i0+1]
      const x=a+(u-a)*f,z=b+(v-b)*f
      if(train.riding&&blocked(x,z,.2)){train.dir*=-1;train.riding=false}
      else{train.i=next;train.x=x;train.z=z;train.angle=Math.atan2(u-a,v-b)}
      train.mesh?.position.set(train.x,elevation(train.x,train.z),train.z)
      if(train.mesh)train.mesh.rotation.y=train.angle
    }
    for(const m of staticMeshes){
      if(under){m.visible=false;continue}
      const sphere=m.boundingSphere??m.geometry.boundingSphere
      m.visible=(sphere.center.x+m.position.x-p.x)**2+(sphere.center.z+m.position.z-p.z)**2<(sphere.radius+(m.isInstancedMesh?245:395))**2
    }
    for(const v of entrances)if(v.group)v.group.visible=!under&&(p.x-v.x)**2+(p.z-v.z)**2<90**2
    dome.position.copy(p);dome.rotation.y=t*.003
    if(under){scene.fog.color.set('#1a1c20');scene.fog.density=.028}
    else{
      scene.fog.density=.0042
      dome.material.color.set(evening?'#ffb089':'#ffffff')
      scene.fog.color.set(evening?'#f0b89a':'#e4eef4')
      sky.intensity=evening?0.95:1.55;sun.color.set(evening?'#ff9a62':'#fff4e2')
    }
    sun.position.copy(p).add(new T.Vector3(64,evening?29:78,36));sun.target.position.copy(p)
    leaves.position.copy(p)
    for(let i=0;i<180;i++){
      dummy.position.set((i*71.34+t*1.36)%26-13,10-(i*3.91+t*1.2)%11,(i*3.11)%26-13+Math.sin(t+i))
      dummy.rotation.set(i+t*2,t+i,i*3+t);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix)
    }
    leaves.instanceMatrix.needsUpdate=true
  }
}
