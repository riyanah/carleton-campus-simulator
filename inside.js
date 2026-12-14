import * as T from 'three'
import {library,tower,venueNamed} from './world.js'
import {games,booksFound} from './games.js'
import {roomsFor} from './campus.js'
import {portalFor} from './tunnels.js'

export const rise=4.8
export const transit=v=>v.kind==='train_station'
export const vertical=v=>transit(v)?-1:1
export const usesSteps=v=>v.name===library.name||transit(v)
export const levelName=(v,f)=>{
  if(f==='roof')return 'Observation roof'
  if(transit(v))return ['Concourse','Platform'][f-1]||`Level ${f}`
  if(library&&v.name===library.name)return ['Entrance','Learning Commons','Stacks','Research','Quiet study'][f-1]||`Floor ${f}`
  if(/Nideyin/.test(v.name)&&f===1)return 'Concourse'
  if(/Nicol/.test(v.name)&&f===1)return 'Atrium'
  if(/Richcraft/.test(v.name)&&f===1)return 'Lecture level'
  if(/Athletics|Fieldhouse|Gym|Ice House/.test(v.name))return 'Field level'
  return `Floor ${f}`
}
const yellow='#ffbe28',red='#ae2431',oak='#bd8857',ink='#202f3b',ivory='#f7edda',metal='#9da9ad',glass='#72a5af'
const scott=[
  ['Circulation','Reserves','Map Collection','Welcome desk','Group study rooms','Reading room'],
  ['Learning Commons','Marsden Salon','Study seating','Collaboratory','Information desk','Computer lab'],
  ['Book stacks','Study booths','Bookable study','Computers','Catalogue','Balcony'],
  ['Book stacks','Graduate reading','Silent study','Computers','Catalogue','Balcony'],
  ['Book stacks','Quiet study','Reading tables','Computers','Catalogue','Balcony']
]
function departments(v,f){
  return roomsFor(v.name,f)||( /Parking/.test(v.name)?['Parking A','Parking B','Parking C','Parking D']:['Study lounge','Classroom','Meeting room','Student services'])
}

// Each floor owns its GPU resources. Repeated furniture is one instanced draw.
export function buildFloor(v,f){
  const root=new T.Group(),solids=[],actions=[],doors=[],labels=[],steps=[],blocks=[]
  const station=transit(v),platform=station&&f===v.floors&&v.floors>1,lib=library&&v.name===library.name
  const lanes=false,vari=false,faith=false
  const pioneer=false,yorkU=station
  const rooms=departments(v,f),isU=!station&&!lib&&!lanes&&!vari&&!faith&&v.dims[1]>55
  const tone=['#ae2431','#22624f','#2e5761','#8a5a2b','#593f78','#a03d2c']
  const accent=station?'#c8102e':lib?'#1a1a1a':isU?tone[[...v.name].reduce((a,c)=>a+c.charCodeAt(0),0)%tone.length]:red
  const W=platform?8:station?14:lib?24:lanes?19:vari?24:Math.min(32,Math.max(15,v.dims[0]*.44))
  const D=platform?49:station?18:lanes?51:lib?23:vari?23:Math.min(40,Math.max(14,v.dims[1]*.33))
  const H=vari?10:station&&f===1?7:rise
  const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.78})
  const dummy=new T.Object3D(),tint=new T.Color()
  const rect=(x,z,w,d,low=false)=>solids.push({x,z,w,d,low})
  function block(c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
    blocks.push([dummy.matrix.clone(),c])
  }
  function wall(x,z,w,d,c=ivory,h=H){
    block(c,x,h/2,z,w,h,d)
    block(ink,x,.09,z,w+.02,.18,d+.02)
    rect(x,z,w,d)
  }
  function sign(text,x,y,z,w,angle=0,bg=ink,h=.65){
    const c=document.createElement('canvas');c.width=512;c.height=96
    const ctx=c.getContext('2d')
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,96);ctx.fillStyle=station?yellow:'#f5c77e';ctx.fillRect(0,0,9,96)
    ctx.font='600 47px sans-serif';ctx.fillStyle='#fffdf3';ctx.textAlign='center';ctx.fillText(text,256,65,474)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    m.position.set(x,y,z);m.rotation.y=angle;root.add(m)
  }
  function action(x,z,text,kind,data,radius=2.65){actions.push({x,z,text,kind,data,radius})}
  function portal(x,z,text,kind,data,angle=0){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;root.add(g)
    const pivot=new T.Group();pivot.position.x=-1.03;g.add(pivot)
    function slab(parent,c,x,y,z,w,h,d){
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c}))
      m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
    }
    for(const side of [-1,1])slab(g,ink,side*1.12,1.34,0,.14,2.68,.28)
    slab(g,ink,0,2.68,0,2.38,.15,.26)
    slab(pivot,kind==='room'?oak:accent,1.04,1.3,0,2.08,2.6,.1)
    slab(pivot,glass,1.04,1.78,0,1.75,1.14,.13)
    slab(pivot,'#edd39b',1.88,1.04,0,.06,.48,.23)
    const door={pivot,x,z,open:false,angle,kind,data}
    doors.push(door)
    sign(text,x+Math.sin(angle)*.17,3.15,z+Math.cos(angle)*.17,4.1,angle,accent)
    action(x,z,text,kind==='tunnel'?'tunnel':'door',kind==='tunnel'?data:door,3.15)
  }
  function table(x,z,computer=false){
    block(oak,x,.81,z,2.5,.12,1.06);rect(x,z,2.48,1.07,true)
    for(const side of [-1,1]){
      block(ink,x+side, .38,z,.09,.8,.96)
      block(accent,x+side*.68,.44,z+.86,.52,.14,.51)
      block(ink,x+side*.68,.33,z+.98,.44,.65,.09)
      block(accent,x+side*.68,.76,z+1.08,.52,.6,.11)
      rect(x+side*.68,z+.9,.55,.6,true)
      if(computer){
        block(ink,x+side*.67,1.23,z-.16,.84,.49,.09)
        block('#80cee2',x+side*.67,1.24,z-.1,.76,.4,.02)
        block(ink,x+side*.67,1,z-.16,.1,.27,.09)
        block(ink,x+side*.67,.89,z+.24,.59,.04,.2)
      }
    }
  }
  function shelf(x,z){
    rect(x,z,3.45,.54)
    for(const s of [-1,1])block(ink,x+s*1.7,1.24,z,.09,2.48,.54)
    for(let k=0;k<6;k++){
      block(oak,x,.12+k*.4,z,3.42,.065,.54)
      for(let j=0;j<22;j++){
        const h=.23+((j*13+k*7)%11)*.009
        block(['#a75233','#314764','#dcc68b','#4f745f','#c3915b','#813436','#e0dcd1'][(j*j+3*k+f)%7],x-1.57+j*.149,.16+k*.4+h/2,z,.139,h,.4)
      }
    }
  }
  const cut=usesSteps(v)
  function deck(x,z,w,d){
    block(station?'#c8c8c2':lib?'#d3b897':'#dccab3',x,-.095,z,w,.19,d)
    block('#efe9dc',x,H-.065,z,w,.1,d)
  }
  if(cut){
    for(const s of [-1,1]){
      deck(s*(W+2.65)/2,0,W-2.65,D*2)
      deck(0,s*(D+4)/2,5.3,D-4)
    }
    if(f===1)block('#87898b',0,vertical(v)>0?-.1:H-.08,0,5.3,.16,8)
    if(f===v.floors)block('#87898b',0,vertical(v)>0?H-.08:-.1,0,5.3,.16,8)
    rect(0,0,5.35,8)
  }else deck(0,0,W*2,D*2)
  for(let x=-W+1;x<W;x+=1.6)for(const s of [-1,1])block('#b29e8d',x,.004,s*(D+4)/2,.014,.008,D-4)
  for(let z=-D+1;z<D;z+=1.6)for(const s of [-1,1])block('#b29e8d',s*(W+2.7)/2,.004,z,W-2.7,.008,.014)
  for(const s of [-1,1]){
    wall(0,s*D,2*W,.24,station?'#aeb3b5':ivory)
    if(!platform)wall(s*W,0,.25,2*D,station?'#c6c9c8':ivory)
    for(let z=-D+2;z<D;z+=4){
      if(!station){
        block(glass,s*(W-.15),2.28,z,.11,2.78,3.6)
        block('#bddbe2',s*(W-.22),3.06,z,.04,.98,3.57)
        block('#8e5f3d',s*(W-.26),.79,z,.36,.14,3.74)
      }
      if(!vari)block('#fffdf3',s*(platform?4.5:3.6),H-.17,z,.54,.15,3.1)
    }
  }
  portal(0,D-.35,'Exit to campus','exit',null,Math.PI)
  if(v.floors>1)portal(5.7,D-.35,'Elevator','lift',null,Math.PI)
  const tunnel=f===1&&portalFor(v.name)
  if(tunnel)portal(0,-D+.35,tunnel.confidence==='osm'?'Underground tunnels':'Tunnels (approx.)','tunnel',tunnel)
  function escalator(base){
    const dir=vertical(v)
    const ramp=station&&!pioneer&&f+base===2
    for(const s of [-1,1]){
      const y=(base+.5)*rise*dir
      for(const a of [-1,1]){
        block(metal,1.28*s+a*1.1,y+.35,0,.16,.97,9.35,0,dir*Math.atan(rise/8))
        block(ink,1.28*s+a*1.1,y+.91,0,.17,.12,9.35,0,dir*Math.atan(rise/8))
      }
      block('#424852',1.28*s,y-.18,0,2.2,.33,9.35,0,dir*Math.atan(rise/8))
      if(ramp)block('#b4b4ae',1.28*s,y,0,2.12,.1,9.33,0,dir*Math.atan(rise/8))
      else for(let j=0;j<26;j++)steps.push({s,base,j})
    }
  }
  if(cut){
    if(f<v.floors){
      escalator(0)
      const next=levelName(v,f+1),ramp=station&&!pioneer&&f===2
      action(1.28,4.85,`${ramp?'Ramp':'Escalator'} to ${next}`,'step',1,2.45)
      sign(`${vertical(v)>0?'Up':'Down'}   /   ${next}`,1.28,3.4,4.2,4.2)
    }
    if(f>1){
      escalator(-1)
      const prev=levelName(v,f-1)
      action(-1.28,-4.85,`${station&&!pioneer&&f===3?'Ramp':'Escalator'} to ${prev}`,'step',-1,2.45)
      sign(`${vertical(v)>0?'Down':'Up'}   /   ${prev}`,-1.28,3.4,-4.2,4.2,Math.PI)
    }
  }
  if(station){
    if(platform){
      const other={loop:true,name:'Line 2'}
      for(const s of [-1,1]){
        block(yellow,s*7.45,.02,0,.84,.04,D*2)
        block('#202329',s*9,-.52,0,3,1,2*D)
        wall(s*11,0,.22,2*D,'#6b777d')
        for(let z=-D+3;z<D;z+=6){
          block('#c2c9cd',s*9.51,1.67,z,3,3.32,5.9)
          block('#282e38',s*7.98,1.87,z,.08,1.45,5.9)
          block('#bc2530',s*7.91,.92,z,.09,.15,5.92)
          for(const j of [-1,1]){
            block('#628496',s*7.92,1.84,z+j*1.91,.05,.97,1.64)
            block('#e1e2df',s*7.86,1.34,z+j*.53,.1,2.66,.99)
            block('#234354',s*7.78,1.93,z+j*.53,.07,1.09,.78)
          }
          action(s*6.85,z,'Board Line 2','train',other,3.25)
        }
        for(let z=-D+7;z<D;z+=12){
          sign(`2    ${v.name}`,s*7.8,3.74,z,5,-s*Math.PI/2)
          block(pioneer?'#ce5b31':metal,s*3.8,2.38,z,.59,5,.63,0,0,s*.14)
        }
      }
      sign('2   O-Train  ·  Carleton',0,3.36,7,8)
      if(yorkU){
        for(let z=-D+3.4;z<D;z+=5.4){
          block('#eef0ec',-4,H-.95,z,8,.17,5.2,0,0,.22)
          block('#eef0ec',4,H-.95,z,8,.17,5.2,0,0,-.22)
          block('#aab4b8',0,H-.34,z,1,.24,5.2)
        }
        for(const s of[-1,1]){
          for(let z=-D+9;z<D-5;z+=15){
            block('#d8d4c9',s*4.6,.5,z,2.7,.16,.74);block('#5c666d',s*4.6,.24,z,.5,.34,.58)
            rect(s*4.6,z,2.8,.8,true)
          }
        }
      }else{
        for(let z=-D+3;z<D;z+=5.6)block('#7c3a24',0,H-.72,z,15.6,.4,.5)
        for(let z=-D+8;z<D;z+=11)block('#ffb46b',0,H-.46,z,2.6,.07,.4)
      }
    }else{
      const fare=f===v.floors-1
      for(const s of [-1,1]){
        for(let j=0;j<5;j++){
          const z=j*6-12
          block(pioneer?'#af4222':'#8a9ca4',s*9,H/2,z,.6,H+1,.77,0,0,s*.17)
          rect(s*9,z,.66,.8)
          block(f===1?'#a4cdd8':'#889398',s*(W-.22),H/2,z,.19,H-.7,5.88)
          if(fare){
            const x=s*(1.6+j*2.12)
            block(metal,x,.54,9,.38,1.08,1.5);rect(x,9,.38,1.5)
            block('#087d5d',x,1.1,9.44,.35,.08,.44)
          }
        }
      }
      sign(`2   ${v.name}   /   ${levelName(v,f)}`,0,3.5,-D+.25,9,0,ink,1)
      for(let j=-12;j<14;j+=3)for(const s of [-1,1])
        block(pioneer?'#c15431':metal,0,H-.26,j,.17,.26,30,s*1.1)
      if(yorkU){
        const oc=new T.Mesh(new T.CircleGeometry(3,40),new T.MeshBasicMaterial({color:'#eaf7ff'}))
        oc.rotation.x=Math.PI/2;oc.scale.x=1.55;oc.position.set(0,H-.3,-5);root.add(oc)
        for(let j=0;j<22;j++){const a=j*Math.PI/11;block('#c4ced0',Math.sin(a)*4.6,H-.34,-5+Math.cos(a)*3,1.35,.14,.5,-a)}
      }
      if(pioneer&&f===1)for(let j=0;j<8;j++){
        const a=j*Math.PI/4
        block('#a34123',Math.sin(a)*2.7,H-1.4,Math.cos(a)*2.7,2.4,2.2,.35,a)
        block('#ce5b31',Math.sin(a)*2.7,H-.2,Math.cos(a)*2.7,2.4,.42,.4,a)
      }
    }
  }else{
    const hall=vari?12:lib?7.5:lanes?4.7:5
    const perSide=rooms.length/2,section=2*(D-5)/perSide
    for(const s of [-1,1]){
      for(let j=0;j<perSide;j++){
        const title=rooms[j+(s===1?perSide:0)],z=D-5-section*(j+.5)
        const inside=s*(hall+W)/2
        labels.push({text:title,x:inside,z})
        const wallColor=lanes?['#a53d32','#145853','#735644','#c48c3b','#434657'][j]:ivory
        const opening=lib||lanes||vari?3.1:1.1
        if(!lib||f<3){
          for(const side of [-1,1]){
            const width=section/2-opening
            wall(s*hall,z+side*(opening+width/2),.24,width,wallColor)
          }
          if(lanes){
            const paneW=opening-.95
            for(const sd of [-1,1]){
              const gz=z+sd*(.95+paneW/2)
              block('#b7dbe6',s*hall,1.42,gz,.14,2.18,paneW)
              block(ink,s*hall,.3,gz,.2,.6,paneW)
              block(ink,s*hall,1.42,gz,.18,2.16,.16)
              rect(s*hall,gz,.34,paneW)
              block(ink,s*hall,1.52,z+sd*opening,.26,3.04,.34)
              block(ink,s*hall,1.52,z+sd*.95,.22,3.04,.18)
            }
            block('#b7dbe6',s*hall,2.62,z,.13,.52,2.26)
            block('#c9b28f',s*hall,.045,z,.34,.09,1.9)
            block(wallColor,s*(hall+.07),3.05,z,.36,.6,section-.3)
          }
          if(vari){
            block(ink,s*hall,3.52,z,.32,.4,opening*2+.3)
            block(accent,s*hall,3.8,z,.26,.16,opening*2+.7)
          }
          if(!lanes&&!lib&&!vari)portal(s*hall,z,title,'room',title,-s*Math.PI/2)
          else sign(title,s*(hall-.18),3.12,z,Math.min(5,section-.3),-s*Math.PI/2,lanes?wallColor:accent)
          if(!lib)wall(inside,z+section/2,W-hall,.18,ivory)
          if(j===perSide-1&&!lib)wall(inside,z-section/2,W-hall,.18,ivory)
        }else sign(title,inside,3.45,z-2,4,0,accent)
        if(/Book stacks|library|Bookstore|Grocery|Drug Mart|Reserves/i.test(title)){
          for(let k=-1;k<=1;k++)for(const b of [-1,1])shelf(inside+b*2.05,z+k*2.5)
        }else if(/Chapel|Meditation|theatre|classroom|Moot court/i.test(title)){
          for(let k=-2;k<=2;k++)for(const side of [-1,1]){
            const x=inside+side*1.88
            block(faith?'#915e40':accent,x,.46,z+k*1.62,2.67,.18,.66)
            block(oak,x,.69,z+k*1.62+.3,2.67,.7,.14)
            rect(x,z+k*1.62,2.67,.66,true)
          }
          block(faith?'#d6b579':ink,inside,2,z-section/2+.23,6,2.2,.12)
        }else if(/Balcony/.test(title)){
          for(const a of [-1,1])block(ink,inside+a*2.3,1,z,.14,.12,6.5,a*.74)
          table(inside,z,true)
        }else if(/Parking/.test(title)){
          for(let i=-2;i<=2;i++)block(yellow,inside,.02,z+i*2.5,6,.03,.1)
        }else{
          const computer=/Computer|Catalogue|office|lab|Collaboratory|Learning Commons/i.test(title)
          for(const a of [-1,1])table(inside,z+2.1*a,computer)
          if(lanes&&/Hortons|Aroma|Sushi|Express|Bubble|Popeyes/i.test(title)){
            const cz=z-section/2+2.4
            block('#9c5636',inside,1,cz,4.4,1.1,.9);rect(inside,cz,4.5,.95)
            block('#efe4d2',inside,1.57,cz,4.4,.12,.95)
            sign('MENU',inside,2.55,cz-1.05,3.4,0,'#3a3f46',.7)
          }
          if(title==='The Break Room'){
            block('#302441',inside,1,z,1.4,2,.69)
            sign('PLAY',inside,1.45,z+.36,1.24,0,'#762750')
            action(inside,z+1,'Play the arcade','arcade')
          }
        }
      }
    }
    if(vari){
      for(let j=0;j<24;j++){
        const a=j*Math.PI/12
        for(const h of [4.3,8.2]){
          block(oak,Math.sin(a)*11,h,Math.cos(a)*11,3,.59,.78,a)
          block(ink,Math.sin(a)*10.66,h+.65,Math.cos(a)*10.66,2.9,.11,.1,a)
        }
        if(j%3===1){
          block('#be8757',Math.sin(a)*11,H/2,Math.cos(a)*11,.54,H,.54)
          rect(Math.sin(a)*11,Math.cos(a)*11,.55,.55)
        }
        for(const [h,r,lw] of [[4.02,10.9,3],[7.92,10.9,3],[9.3,9.1,2.4],[9.85,7.1,1.9],[10.3,5.1,1.4]])
          block(h>8.4?'#e4d2b4':'#d9c3a4',Math.sin(a)*r,h,Math.cos(a)*r,lw,.46,1.05,a)
        if(j%2)for(const h of [3.68,7.58])block('#ffe9bd',Math.sin(a)*10.9,h,Math.cos(a)*10.9,1.5,.07,.2,a)
      }
      for(let j=0;j<12;j++){const a=j*Math.PI/6;block('#d9c3a4',Math.sin(a)*5.9,.02,Math.cos(a)*5.9,.34,.035,9.2,a)}
      const med=new T.Mesh(new T.CylinderGeometry(1.8,1.8,.05,40),new T.MeshStandardMaterial({color:'#8e3228'}))
      med.position.y=.03;root.add(med)
      const med2=new T.Mesh(new T.CylinderGeometry(.6,.6,.06,32),new T.MeshStandardMaterial({color:'#d9b073'}))
      med2.position.y=.045;root.add(med2)
      const light=new T.Mesh(new T.CylinderGeometry(7,7,.12,48),new T.MeshBasicMaterial({color:'#c4eeff'}))
      light.position.y=H-.23;root.add(light)
      sign('VARI HALL   /   1992',0,3.4,10,5,0,red)
    }
    if(isU){
      const Zc=D*.515
      wall(0,-(Zc+1.6)/2,4.4,Zc-1.6,oak)
      wall(0,(Zc+1.6)/2,4.4,Zc-1.6,oak)
      for(const s of [-1,1]){
        block(oak,s*2.2,3.98,0,.36,1.64,3.5)
        block(ink,s*2.2,3.08,0,.3,.2,3.34)
        sign('Connector',s*2.4,3.86,0,2.5,s*Math.PI/2,accent,.8)
        for(const i of [-1,1])block(glass,s*2.23,2.24,i*D*.31,.09,2.24,D*.28)
      }
      labels.push({text:'Connector',x:0,z:0})
      sign(v.name,0,2.39,Zc+.06,4.2,0,accent)
    }
    if(lanes){
      for(let j=-40;j<=40;j+=8)block('#b2e3f2',0,H-.18,j,5,.08,7.65)
      for(let j=-44;j<=44;j+=8)block('#8f9aa3',0,H-.16,j,5.6,.16,.32)
      for(const s of [-1,1])block('#d3b58c',s*4.42,.015,0,.26,.03,D*2-8)
      for(let z=-D+10;z<D-9;z+=16){
        block(oak,0,.46,z,3,.13,.64)
        block('#3f4a55',-1.36,.22,z,.14,.44,.54);block('#3f4a55',1.36,.22,z,.14,.44,.54)
        rect(0,z,3.1,.72,true)
        if(z+8>D-7)continue
        block('#8a9178',0,.52,z+8,1,1.04,1)
        block('#3e6b42',0,1.24,z+8,.74,.5,.74)
        rect(0,z+8,1.05,1.05,true)
      }
      sign('YORK LANES',0,3.38,D-9,6.4,0,red)
      sign('SHOPS   /   FOOD',0,3.3,-D+9,5.4,0,ink)
    }
    if(lib){
      sign(`ML   /   ${f}     ${levelName(v,f)}`,0,3.62,D-9,7.7,0,accent)
      if(f>=4){
        // Diamond balcony perimeter and paired study stations on the upper floor maps.
        for(const s of [-1,1])for(const side of [-1,1]){
          const a=side*s*Math.PI/4
          block(oak,s*3.15,1,11.8+side*3.15,7.5,.12,.15,a)
          for(let j=1;j<=5;j++){
            block(ink,s*j,.49,11.8+side*(6.3-j),.09,.98,.09)
            rect(s*j,11.8+side*(6.3-j),.67,.67,true)
          }
          for(let j=2;j<=4;j++){
            const x=s*j,z=11.8+side*(7.7-j)
            block(oak,x,.75,z,1.34,.1,.68,a)
            block(metal,x,.38,z,.2,.76,.25)
            block(ink,x,1.09,z,.76,.5,.09,a)
            rect(x,z,1,1,true)
          }
        }
      }
    }
  }
  const activity=Object.entries(games).find(([,g])=>g.venue===v.name&&(lib||f===1))
  let marker
  if(activity){
    const [key,g]=activity,x=lib?4:0
    let z=lib?-9:D*.515+2.1
    if(!lib&&z>D-7)z=Math.max(-D+4,D-10)
    const title=lib?`Volume ${f} / 5${booksFound().has(f)?'  -  Found':''}`:g.title
    action(x,z,title,'game',key,3.2)
    labels.push({text:title,x,z})
    sign(title,x,2.63,z,3.75,0,'#175444')
    marker=new T.Mesh(new T.RingGeometry(1.18,1.31,48),new T.MeshBasicMaterial({color:yellow,side:T.DoubleSide}))
    marker.rotation.x=-Math.PI/2;marker.position.set(x,.095,z);root.add(marker)
    const prop=(c,a,b,d,w,h,l)=>block(c,x+a,b,z+d,w,h,l)
    if(key==='bench'){
      prop(ink,0,.56,0,.55,.18,1.65)
      prop(metal,0,1.28,-.48,2.3,.08,.08)
      for(const s of [-1,1]){
        prop(metal,s*.55,.65,-.48,.08,1.3,.1)
        prop(ink,s*.93,1.28,-.48,.2,.55,.55)
        prop(red,0,.26,s*.65,.3,.52,.14)
      }
    }else if(key==='robot'){
      prop(ink,0,.18,0,1.4,.36,1)
      block(yellow,x-.36,.94,z,.32,1.35,.32,0,0,.38)
      block(yellow,x+.04,1.6,z,1.52,.28,.32,0,0,.12)
      for(const s of [-1,1])prop(metal,.72+s*.14,1.44,0,.1,.46,.22)
    }else{
      prop(ink,0,.51,0,.65,1.02,.54)
      prop(oak,0,1.05,0,1.1,.1,.82)
      if(lib)for(let j=0;j<4;j++)prop([red,ink,glass,yellow][j],0,1.17+j*.13,0,.58,.12,.44)
      else{
        prop(ink,0,1.44,0,1,.72,.11)
        prop(key==='film'?glass:red,0,1.44,.07,.88,.6,.05)
      }
    }
    rect(x,z,1.3,1,true)
  }
  const mesh=new T.InstancedMesh(geo,mat,blocks.length)
  blocks.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.set(c))})
  root.add(mesh)
  const moving=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:'#889097'}),steps.length)
  if(steps.length){moving.frustumCulled=false;root.add(moving)}
  function animate(t,dt){
    if(marker)marker.scale.setScalar(1+.09*Math.sin(3*t))
    for(const d of doors)d.pivot.rotation.y=T.MathUtils.damp(d.pivot.rotation.y,d.open?1.56:0,10,dt)
    steps.forEach(({s,base,j},i)=>{
      const u=((j+s*t*6)%26+26)%26/26
      dummy.position.set(s*1.28,(base+u)*rise*vertical(v)-.115,4-8*u)
      dummy.scale.set(2.01,.23,.304);dummy.rotation.set(0,0,0);dummy.updateMatrix()
      moving.setMatrixAt(i,dummy.matrix)
    })
    if(steps.length)moving.instanceMatrix.needsUpdate=true
  }
  function blocked(x,z,pad=.32,cam=false){
    if(Math.abs(x)>W-pad||Math.abs(z)>D-pad)return true
    if(solids.some(b=>(!cam||!b.low)&&Math.abs(b.x-x)<b.w/2+pad&&Math.abs(b.z-z)<b.d/2+pad))return true
    return doors.some(d=>!d.open&&(d.angle===0||d.angle===Math.PI?
      Math.abs(x-d.x)<1.1+pad&&Math.abs(z-d.z)<.1+pad:Math.abs(z-d.z)<1.1+pad&&Math.abs(x-d.x)<.1+pad))
  }
  function dispose(){
    const resources=new Set([geo,mat,moving,moving.material])
    root.traverse(m=>{
      if(m.isInstancedMesh)resources.add(m)
      if(m.isMesh){resources.add(m.geometry);resources.add(m.material);if(m.material.map)resources.add(m.material.map)}
    })
    resources.forEach(r=>r.dispose());root.removeFromParent()
  }
  return {root,W,D,actions,animate,blocked,dispose,solids,labels,doors}
}
