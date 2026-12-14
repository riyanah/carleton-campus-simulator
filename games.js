// Location-based campus mini-games. Each builder returns a DOM fragment for
// the modal; win() fires when the challenge is completed. Scenes are drawn
// pixel-art style on small canvases and scaled up in CSS.
import {sfx} from './sounds.js'

export const games={
  bench:{venue:'Athletics Building',title:'Ravens Weight Room',desc:'Hit PUSH when the bar crosses the green zone — five clean reps, faster each time. Three misses and the plates slide off.'},
  robot:{venue:'Mackenzie Building',title:'Lab Arm',desc:'A gripper sweeps the bench. Press GRAB when it hangs over a part and it ferries the piece to the bin. Three parts, faster belt each round.'},
  book:{venue:'MacOdrum Library',title:'The Missing Book',desc:'Match the call number on the catalogue slip to the right spine. One missing volume per floor — find all five. The shelves are illustrative.'},
  film:{venue:'Azrieli Theatre',title:'Movie Night',desc:'Crack the AV panel, then pass a three-question Carleton quiz to start the screening.'},
  chant:{venue:'Fieldhouse',title:'Ravens Chant',desc:'The raven leads. Watch the call, then play it back. Three rounds.'}
}

const scene=(box,w,h)=>{
  const c=document.createElement('canvas')
  c.width=w;c.height=h;c.className='gscreen';box.append(c)
  const g=c.getContext('2d');g.imageSmoothingEnabled=false
  return g
}

export function benchPress(win){
  const box=document.createElement('div');box.className='game'
  box.innerHTML='<p id="gtxt">Hit PUSH when the bar crosses the green zone. <b>0 / 5</b></p>'
  const g=scene(box,96,64)
  box.insertAdjacentHTML('beforeend','<div id="gmeter"><div id="gzone"></div><div id="gmarker"></div></div><button id="gbar"><i></i>PUSH</button>')
  const zone=box.querySelector('#gzone'),marker=box.querySelector('#gmarker'),txt=box.querySelector('#gtxt'),bar=box.querySelector('#gbar')
  let rep=0,lives=3,speed=1.1,half=.16,pos=0,barY=0,barT=0,fly=0,flash=0
  const start=performance.now()
  function draw(){
    if(!box.isConnected)return
    const t=(performance.now()-start)/1000
    pos=.5+.44*Math.sin(t*speed*Math.PI)
    marker.style.left=pos*100+'%'
    zone.style.left=(50-half*100)+'%';zone.style.width=half*200+'%'
    barY+=(barT-barY)*.14;fly=Math.max(0,fly-.02);flash=Math.max(0,flash-.06)
    g.fillStyle=flash>.5?'#5c2333':'#20303e';g.fillRect(0,0,96,64)
    g.fillStyle='#3f4a55';g.fillRect(30,46,36,4);g.fillRect(34,50,4,10);g.fillRect(58,50,4,10)
    g.fillStyle='#b46d45';g.fillRect(28,40,10,7)
    g.fillStyle='#be202c';g.fillRect(38,41,20,6)
    g.fillStyle='#243449';g.fillRect(56,43,10,4)
    const reach=Math.round(30+barY/3)
    g.fillStyle='#b46d45';g.fillRect(40,reach,4,14);g.fillRect(52,reach,4,14)
    const by=Math.round(26+barY)
    g.fillStyle='#8f9aa6';g.fillRect(14,by,68,3)
    for(const s of [1,-1]){
      const drift=s*fly*14
      g.fillStyle='#4a5560';g.fillRect(14+s*64-drift,by-5-fly*6,4,13);g.fillRect(18+s*56-drift,by-3-fly*6,4,9)
    }
    if(fly>0){g.fillStyle='#ffb02e';for(let i=0;i<6;i++)g.fillRect(20+i*11,Math.round(12-((i*7+fly*40)%26)),2,2)}
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  bar.onclick=()=>{
    if(bar.disabled)return
    if(Math.abs(pos-.5)<=half){
      rep++;sfx.rep();barT=-10;setTimeout(()=>barT=0,320)
      if(rep===5){bar.disabled=true;txt.textContent='Five clean reps — the weight room approves.';sfx.lift();sfx.success();win()}
      else{speed+=.3;half*=.82;txt.innerHTML=`Rep ${rep} of 5 — zone's shrinking.`}
    }else{
      lives--;sfx.thunk();flash=1;barT=4;setTimeout(()=>barT=0,200)
      txt.innerHTML=`${lives?`Off timing — ${lives} chance${lives>1?'s':''} left.`:'The plates slide off…'} <b>${rep} / 5</b>`
      if(!lives){lives=3;rep=0;speed=1.1;half=.16;fly=1;sfx.fail();txt.innerHTML='Rack it, breathe, start the set over. <b>0 / 5</b>'}
    }
  }
  return box
}

export function robotArm(win){
  const box=document.createElement('div');box.className='game'
  box.innerHTML='<p id="gtxt">Part 1 / 3 — GRAB when the arm is over the part.</p>'
  const g=scene(box,120,80)
  box.insertAdjacentHTML('beforeend','<button id="ggrab">GRAB</button>')
  const txt=box.querySelector('#gtxt')
  let part=1,aspeed=.8,px=-.2,pspeed=.14,ax=0,mode='swing',carry=0,flash=0,onDrop=null
  const start=performance.now()
  box.dataset.parts='1'
  function draw(){
    if(!box.isConnected)return
    const t=(performance.now()-start)/1000
    if(mode==='swing'){
      ax=.5+.42*Math.sin(t*aspeed*Math.PI)
      px+=pspeed/60;if(px>1.2)px=-.25
    }else{
      ax+=(.84-ax)*.09;carry+=.03
      if(carry>=1){mode='swing';carry=0;px=-.25;onDrop?.();onDrop=null}
    }
    flash=Math.max(0,flash-.05)
    g.fillStyle='#1a2430';g.fillRect(0,0,120,80)
    g.fillStyle='#2c3a47';g.fillRect(0,62,120,18)
    g.fillStyle='#3b4a58'
    for(let i=0;i<10;i++)g.fillRect(Math.round(((i*14+t*pspeed*400)%140)-10),66,7,3)
    g.fillStyle='#1d4a5e';g.fillRect(98,52,20,10);g.fillStyle='#6fc3e6';g.fillRect(96,50,24,3)
    const partX=Math.round((mode==='carry'?ax:px)*120),py=mode==='carry'?44:56
    g.fillStyle='#ffb02e';g.fillRect(partX-5,py,10,8);g.fillStyle='#c97f16';g.fillRect(partX-5,py+5,10,3)
    const AX=Math.round(ax*120)
    g.fillStyle='#54636f';g.fillRect(AX-2,4,4,38)
    g.fillStyle='#8b9ba8';g.fillRect(AX-7,42,4,8);g.fillRect(AX+3,42,4,8)
    if(mode!=='carry'){g.fillRect(AX-9,40,4,4);g.fillRect(AX+5,40,4,4)}
    if(flash>0){g.fillStyle='#e04440';g.fillRect(0,0,120,3)}
    box.dataset.arm=ax*100;box.dataset.puck=px*100
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  box.querySelector('#ggrab').onclick=()=>{
    if(mode!=='swing'||part>3)return
    if(Math.abs(ax-px)<.08){
      mode='carry';sfx.pickup();txt.textContent='Carrying to the bin…'
      onDrop=()=>{
        part++;box.dataset.parts=part
        if(part>3){sfx.robot();sfx.success();txt.textContent='All three parts sorted — Mackenzie lab cleared.';win()}
        else{aspeed+=.35;pspeed+=.07;txt.textContent=`Part ${part} / 3 — GRAB when the arm is over the part.`}
      }
    }else{flash=1;sfx.fail();txt.textContent=`Missed — the claw grabbed air. Part ${part} / 3.`}
  }
  return box
}

export const booksFound=()=>new Set(JSON.parse(localStorage.getItem('carleton-books')||'[]'))
export function findBook(win,floor){
  const box=document.createElement('div');box.className='game'
  const mk=()=>`CU·F${1+Math.floor(Math.random()*5)}·${100+Math.floor(Math.random()*899)}`
  const callNo=`CU·F${floor}·${100+Math.floor(Math.random()*899)}`
  box.innerHTML=`<p id="gtxt"><b>20</b>s — match the catalogue slip: <span id="gcall">${callNo}</span></p>`
  const g=scene(box,120,40)
  box.insertAdjacentHTML('beforeend','<div id="gstacks"></div>')
  const stacks=box.querySelector('#gstacks'),txt=box.querySelector('#gtxt')
  const target=Math.floor(Math.random()*24)
  const used=new Set([callNo])
  for(let i=0;i<24;i++){
    let d=mk();while(used.has(d))d=mk();used.add(d)
    const b=document.createElement('button');b.className='gbook'
    b.textContent=i===target?callNo:d
    b.style.left=6+(i%8)*11.5+'%';b.style.top=8+Math.floor(i/8)*30+'%'
    b.onclick=()=>{
      if(i===target){
        solved=true;clearInterval(timer);sfx.pickup();stacks.remove()
        const recovered=booksFound();recovered.add(floor);localStorage.setItem('carleton-books',JSON.stringify([...recovered]))
        const missing=[1,2,3,4,5].filter(f=>!recovered.has(f))
        txt.textContent=missing.length?`Floor ${floor} recovered! Still missing: ${missing.join(', ')}`:'All five volumes back on the shelf!'
        if(!missing.length){sfx.success();win()}
      }else{sfx.thunk();b.style.opacity=.3;b.disabled=true}
    }
    stacks.append(b)
  }
  let left=20,solved=false
  const timer=setInterval(()=>{
    if(!box.isConnected)return clearInterval(timer)
    if(--left===0&&!solved){
      clearInterval(timer);sfx.fail();stacks.remove()
      txt.innerHTML='Reshelved — <button id="retry">search again</button>'
      box.querySelector('#retry').onclick=()=>box.replaceWith(findBook(win,floor));return
    }
    if(!solved)txt.innerHTML=`<b>${left}</b>s — match the catalogue slip: <span id="gcall">${callNo}</span>`
  },1000)
  ;(function draw(){
    if(!box.isConnected)return
    const t=performance.now()/1000
    g.fillStyle='#25301f';g.fillRect(0,0,120,40)
    g.fillStyle='#3a4a3a';g.fillRect(0,30,120,10)
    g.fillStyle='#8a5a2b';g.fillRect(34,24,52,6)      // desk
    g.fillStyle='#b46d45';g.fillRect(56,12,8,8)      // librarian head
    g.fillStyle='#2e5761';g.fillRect(54,19,12,6)
    g.fillStyle='#ffe08a';g.globalAlpha=.6+.4*Math.sin(t*7);g.fillRect(24,14,3,10);g.fillRect(26,12,6,3);g.globalAlpha=1
    g.fillStyle='#6b4a2c';g.fillRect(90,20,10,10)    // book cart
    g.fillStyle='#9aa';g.fillRect(88,32,14,2)
    if(solved){
      for(let i=0;i<14;i++){const y=((i*13+t*20)%34);g.fillStyle=i%2?'#ffe08a':'#fff';g.fillRect(52+(i*9)%20,Math.round(36-y),2,2)}
    }
    requestAnimationFrame(draw)
  })()
  return box
}

const trivia=[
  ['What year was Carleton founded?','1942',['1957','1967']],
  ['Which line stops at Carleton station?','Line 2',['Line 1','Line 4']],
  ['How many floors is Dunton Tower?','22',['9','40']],
  ['Nideyinàn was formerly which centre?','University',['Library','Residence']],
  ['Carleton’s varsity teams are the Ravens.','Ravens',['Lions','Geese']]
]
export function filmNight(win){
  const box=document.createElement('div');box.className='game'
  box.innerHTML='<p id="gtxt">AV panel — enter the 4-digit code.</p><div id="gpad"></div><p id="gcode" class="code"></p>'
  const pad=box.querySelector('#gpad'),read=box.querySelector('#gcode')
  let code=''
  function quiz(){
    const picks=[...trivia].sort(()=>Math.random()-.5).slice(0,3)
    let q=0,strikes=0
    function ask(){
      const [question,answer,decoys]=picks[q]
      box.innerHTML=`<p id="gq">${question}</p><p class="caption">Question ${q+1} / 3 — strikes: ${strikes} / 2</p>`
      for(const opt of[answer,...decoys].sort(()=>Math.random()-.5)){
        const b=document.createElement('button');b.className='gopt';b.textContent=opt
        b.onclick=()=>{
          if(opt===answer){b.classList.add('correct');sfx.pickup();q++
            if(q===3){
              sfx.projector();sfx.ding();win()
              box.innerHTML='<p id="gtxt">Now screening: Winter light on Dunton</p>'
              const g=scene(box,120,68);const start=performance.now()
              ;(function reel(){
                if(!box.isConnected)return
                const t=(performance.now()-start)/1000
                g.fillStyle='#16263a';g.fillRect(0,0,120,68)
                g.fillStyle='#26415e';g.fillRect(0,20,120,48)
                g.fillStyle='#8a6f4d';g.fillRect(26,20,68,5)
                g.fillStyle='#e8c98f';g.fillRect(30,24,60,34)
                g.fillStyle='#16263a'
                for(let i=0;i<6;i++)g.fillRect(38+i*9,26,5,30)
                g.fillStyle='#e8c98f'
                for(let i=0;i<6;i++)g.fillRect(38+i*9,26,2,30)
                g.fillStyle='#7fd9e8'
                for(let j=0;j<5;j++){const h=Math.round(8+5*Math.sin(t*4+j));g.fillRect(52+j*4,58-h,2,h)}
                for(let i=0;i<14;i++){
                  const lx=Math.round((i*17+t*12)%128-4),ly=Math.round((i*23+t*7)%70)
                  g.fillStyle=['#ec6222','#f3981b','#ffbc22'][i%3];g.fillRect(lx,ly,2,1)
                }
                if(t%4<2){g.fillStyle='#fff3d0';g.font='7px monospace';g.fillText('DUNTON AFTER DARK',28,12)}
                requestAnimationFrame(reel)
              })()
              return
            }
            setTimeout(ask,380)
          }else{
            sfx.fail();strikes++
            if(strikes===2){sfx.thunk();box.replaceWith(filmNight(win))}
            else box.querySelector('#gq').textContent=question+' — wrong pick, try again.'
          }
        }
        box.append(b)
      }
    }
    ask()
  }
  for(const k of [1,2,3,4,5,6,7,8,9,'C',0,'GO']){
    const b=document.createElement('button');b.textContent=k
    b.onclick=()=>{
      sfx.keyboard()
      if(k==='C')code=''
      else if(k==='GO'){
        if(code==='1942'){sfx.ding();quiz()}
        else{sfx.fail();code='';box.querySelector('#gtxt').textContent='Wrong code. The year Carleton was founded is on the lobby plaque.'}
      }
      else if(code.length<4)code+=k
      read.textContent='·'.repeat(code.length)
    }
    pad.append(b)
  }
  return box
}

export function ravensChant(win){
  const box=document.createElement('div');box.className='game'
  box.innerHTML='<p id="gtxt">Watch the raven lead…</p>'
  const g=scene(box,120,50)
  box.insertAdjacentHTML('beforeend','<div id="gpads"><button data-p="0">RAVENS</button><button data-p="1">GO</button></div>')
  const pads=[...box.querySelectorAll('#gpads button')],txt=box.querySelector('#gtxt')
  let seq=[],pos=0,round=0,live=-1,inputting=false,flap=0
  const start=performance.now()
  box.dataset.play='1'
  function draw(){
    if(!box.isConnected)return
    const t=(performance.now()-start)/1000
    g.fillStyle='#2a2420';g.fillRect(0,0,120,50)
    g.fillStyle='#6a3a28';g.fillRect(0,40,120,10)
    g.fillStyle='#c8102e';g.fillRect(66,36,52,6)
    const bob=Math.round(Math.sin(t*3)*1.5)
    const tilt=live===-1?0:live===0?-1:1
    const wing=flap>0?Math.sin(t*20)*3:0
    g.fillStyle='#111';g.fillRect(46+bob,28,22,9)
    g.fillStyle='#333';g.fillRect(46+bob,31+wing,5,3)
    g.fillRect(46+bob,27-wing,6,3)
    const hx=66+tilt*4,hy=18+bob-(live===1?4:0)
    g.fillStyle='#222';g.fillRect(hx,hy,4,12)
    g.fillRect(hx+tilt*2,hy-4,9,5)
    g.fillStyle='#f3981b';g.fillRect(hx+tilt*2+8,hy-2,4,2)
    if(flap>0){g.fillStyle='#fff3d0';for(let i=0;i<8;i++)g.fillRect(40+(i*9)%44,Math.round(30-((i*11+flap*60)%26)),2,2);flap=Math.max(0,flap-.02)}
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  function lit(p){live=p;pads[p].classList.add('lit');setTimeout(()=>{live=-1;pads[p].classList.remove('lit')},380)}
  function playback(){
    inputting=false;box.dataset.play='1'
    seq.push(Math.floor(Math.random()*2));box.dataset.seq=seq.join('')
    txt.textContent=`Round ${round+1} / 3 — watch the raven…`
    seq.forEach((p,i)=>setTimeout(()=>{lit(p);(p?sfx.honk:sfx.rep)()},700*(i+1)))
    setTimeout(()=>{inputting=true;box.dataset.play='0';txt.textContent='Your turn — play it back.'},700*(seq.length+1))
  }
  pads.forEach((pad,p)=>pad.onclick=()=>{
    if(!inputting)return
    lit(p);(p?sfx.honk:sfx.rep)()
    if(p!==seq[pos]){pos=0;inputting=false;sfx.fail();txt.textContent='Wrong call — watch again.';setTimeout(playback,900);return}
    pos++
    if(pos===seq.length){
      pos=0;round++;inputting=false;sfx.pickup()
      if(round===3){
        flap=1;txt.textContent='Ravens, let\'s go!';box.dataset.done='1'
        sfx.honk();sfx.success();win()
      }else{txt.textContent='Nice. The raven adds another beat…';setTimeout(playback,700)}
    }
  })
  playback()
  return box
}
