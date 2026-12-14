import * as T from 'three'
import {box,tube,part} from './world.js'

export const colors={
  Body:['Average','Slim','Broad'],
  Gender:['Neutral','Woman','Man'],
  Hoodie:['#c8102e','#1a1a1a','#f4f1ea','#3a3a3a','#6e2430','#8d8d8d'],
  Hair:['#2d2021','#603525','#e5b061','#ac562a','#282633','#f7f4f0'],
  Skin:['#f6caa7','#dfa072','#b46d45','#79432e','#4c2c22']
}
export function student(style){
  const root=new T.Group(),body=new T.Group(),bike=new T.Group(),pod=new T.Group()
  const {Hoodie:shirt,Hair:hair,Skin:skin,Body:build,Gender}=style
  const wide=build==='Broad'?.62:build==='Slim'?.42:.5,scale=build==='Slim'?.95:1
  root.add(body,bike,pod);body.scale.setScalar(scale)
  const jeans='#243449',dark='#20222e',white='#fff9e9'
  box(body,shirt,0,1,0,wide,.63,.34)
  box(body,skin,0,1.56,0,.42,.42,.41)
  box(body,hair,0,1.78,0,.48,.17,.47)
  box(body,hair,0,1.59,.16,.48,.31,.19)
  if(Gender==='Woman'){
    box(body,hair,0,1.43,.2,.51,.54,.18)
    for(const s of [-1,1])box(body,hair,s*.224,1.51,.02,.066,.41,.35)
  }
  if(Gender==='Man')box(body,hair,0,1.84,.04,.39,.13,.35)
  box(body,hair,-.13,1.69,-.21,.19,.13,.08)
  box(body,shirt,0,1.34,.09,wide+.05,.13,.4)
  box(body,'#162839',0,1.02,.235,.41,.49,.21)
  box(body,'#304961',0,.94,.36,.34,.19,.09)
  box(body,'#d7985b',0,1.15,.348,.09,.09,.02).rotation.z=.785
  const legs=[],arms=[]
  for(const s of [-1,1]){
    box(body,dark,s*.09,1.56,-.211,.036,.053,.015)
    box(body,skin,s*.225,1.52,0,.052,.11,.09)
    box(body,jeans,s*.18,1.16,-.15,.066,.32,.06)
    const leg=new T.Group(),arm=new T.Group()
    body.add(leg,arm);legs.push(leg);arms.push(arm)
    leg.position.set(s*.137,.73,0);arm.position.set(s*(wide*.65+.1),1.24,0)
    box(leg,jeans,0,-.31,0,.204,.63,.25)
    box(leg,white,0,-.65,-.03,.218,.16,.33)
    box(arm,shirt,0,-.22,0,.166,.54,.25)
    box(arm,skin,0,-.54,0,.135,.13,.16)
    part(bike,new T.TorusGeometry(.34,.045,6,28),dark,0,.38,s*.55).rotation.y=Math.PI/2
    tube(bike,'#c7202c',0,.56,s*.28,.044,.72).rotation.x=-s*.93
  }
  const fork=new T.Group();arms[1].add(fork);fork.position.y=-.54
  box(fork,'#1a1a1a',0,-.28,0,.035,.62,.035)
  box(fork,'#c8102e',.16,-.42,0,.3,.24,.02)
  box(fork,'#f4f1ea',.1,-.4,0,.08,.08,.025)
  const pack=new T.Group();body.add(pack);pack.position.set(0,1.3,.47)
  const flames=[]
  for(const s of [-1,1]){
    tube(pack,'#aeb7be',s*.19,0,0,.115,.56)
    tube(pack,'#5d6770',s*.19,.33,0,.09,.1)
    part(pack,new T.CylinderGeometry(.055,.085,.1,10),'#434b53',s*.19,-.33,0)
    const outer=part(pack,new T.ConeGeometry(.085,.5,9),'#ff8a2a',s*.19,-.62,0)
    outer.rotation.x=Math.PI
    const inner=part(pack,new T.ConeGeometry(.045,.3,8),'#ffd23e',s*.19,-.58,0)
    inner.rotation.x=Math.PI
    flames.push(outer,inner)
  }
  box(pack,'#4a525b',0,.32,-.07,.52,.14,.12)
  box(pack,'#4a525b',0,-.12,-.07,.44,.1,.1)
  tube(bike,'#be202c',0,.7,0,.05,1.05).rotation.x=Math.PI/2
  tube(bike,dark,0,.73,-.55,.04,.78)
  box(bike,dark,0,1.11,-.55,.8,.05,.06)
  for(const [x,z] of [[-.51,-.65],[.51,-.65],[0,.77]]){
    tube(pod,dark,x,.26,z,.26,.16,24).rotation.z=Math.PI/2
    tube(pod,'#b8c3cb',x,.26,z,.14,.17,16).rotation.z=Math.PI/2
  }
  box(pod,dark,0,.34,0,.94,.18,1.94)
  box(pod,'#e9efef',0,.56,0,1.02,.36,2.06)
  box(pod,'#bc1f30',0,.73,0,1.05,.12,2.08)
  box(pod,white,0,1.61,.1,1.01,.095,1.46)
  box(pod,dark,0,.54,.17,.55,.21,.5)
  box(pod,dark,0,.9,.41,.55,.68,.12)
  box(pod,dark,0,.94,-.51,.6,.07,.06)
  for(const s of [-1,1]){
    box(pod,'#fff6cd',s*.34,.59,-1.04,.24,.11,.03)
    box(pod,'#ff4838',s*.34,.59,1.04,.24,.11,.03)
    box(pod,dark,s*.45,1.16,-.74,.068,.92,.07).rotation.x=.34
    box(pod,white,s*.45,1.16,.76,.09,.92,.11)
    box(pod,white,s*.48,.82,0,.08,.11,1.77)
    const pane=box(pod,'#8fc9de',0,1.17,s===1?.76:-.74,.85,.85,.025)
    pane.rotation.x=s===1?0:.34
    pane.material.transparent=true;pane.material.opacity=.2;pane.material.depthWrite=false
  }
  pod.traverse(m=>{if(m.isMesh)m.castShadow=true})
  const shadow=part(root,new T.CircleGeometry(.41,20),'#312031',0,.045,0)
  shadow.rotation.x=-Math.PI/2;shadow.material.transparent=true;shadow.material.opacity=.33;shadow.castShadow=false
  root.pose=(phase,walk,riding,holding,jump,driving,jet)=>{
    const suited=jet!==undefined
    shadow.position.y=.045-jump
    shadow.scale.setScalar(driving?2.4:1)
    shadow.material.opacity=.33*Math.max(.1,1-jump*.03)
    bike.visible=riding&&!driving;pod.visible=!!driving
    pack.visible=suited&&!driving
    body.position.y=driving?-.19:riding?.18:.04*walk*Math.abs(Math.sin(phase))
    body.scale.y=driving?.91:scale
    body.rotation.x=suited&&jump>.4?.14+(jet||0)*.18:0
    fork.visible=holding&&!driving
    flames.forEach((f,i)=>{f.visible=suited&&jet>.04;f.scale.y=.25+(jet||0)*(1.15+.4*Math.sin(phase*11+i*2.4))})
    for(let i=0;i<2;i++){
      const swing=Math.cos(phase+Math.PI*i)*walk
      legs[i].rotation.x=driving?1.39:riding?.52+swing*.34:swing*.65
      arms[i].rotation.x=driving?1.44:holding&&i===1?2.85:riding?1.05:-swing*.56
      arms[i].rotation.z=!driving&&holding&&i===1?.32:0
      if(suited&&jump>.4&&!driving){legs[i].rotation.x=.3-i*.38;arms[i].rotation.x=-.3-(jet||0)*.7}
    }
  }
  root.userData={body,arms,legs,fork,pack}
  root.pose(0,false,false,false,0,false)
  return root
}
