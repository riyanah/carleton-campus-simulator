import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:5250}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1050,height:670}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.click('#play')
  await page.waitForSelector('#hud',{timeout:20000})
  const audit=await page.evaluate(()=>{
    const issues=[]
    for(const v of campus.entrances){
      if(campus.blocked(v.x+Math.sin(v.angle)*3.3,v.z+Math.cos(v.angle)*3.3))issues.push(`${v.name}: outside`)
    }
    for(const [name,x,z] of campus.sites)if(campus.blocked(x,z))issues.push(`${name}: trail`)
    let levels=0
    for(const v of campus.venues)for(let f=1;f<=v.floors;f++){
      campus.enter(v,f);levels++
      if(campus.collision(campus.p.x,campus.p.z,.36))issues.push(`${v.name}: floor ${f}`)
    }
    return {count:campus.venues.length,levels,issues}
  })
  console.log(audit)
  for(const i of [0,4,5,6,7,3]){
    await page.evaluate(i=>campus.travel(i),i)
    if(i===5)await page.click('#car')
    await page.waitForTimeout(520)
    await page.screenshot({path:`campus-${i}.jpg`})
  }
  await page.click('#sound')
  for(const [name,floors] of [['Athletics Building',1],['Mackenzie Building',1],['MacOdrum Library',5],['Azrieli Theatre',1],['Fieldhouse',1]]){
    for(let floor=1;floor<=floors;floor++){
      const key=await page.evaluate(([name,floor])=>{
        campus.enter(campus.venues.find(v=>v.name.startsWith(name)),floor)
        const a=campus.state().room.actions.find(a=>a.kind==='game')
        if(!a||campus.collision(a.x,a.z+1.7,.36))throw Error(`Unreachable activity ${name} ${floor}`)
        campus.spawn(a.x,0,a.z+1.7,0)
        return a.data
      },[name,floor])
      await page.waitForTimeout(350)
      await page.click('#entry',{timeout:5000})
      await page.evaluate(async key=>{
        const sleep=ms=>new Promise(r=>setTimeout(r,ms))
        if(key==='bench'){
          for(let i=0;i<400;i++){
            const z=document.querySelector('#gzone')?.getBoundingClientRect(),m=document.querySelector('#gmarker')?.getBoundingClientRect(),b=document.querySelector('#gbar')
            if(!z||!b||b.disabled)break
            const c=m.left+m.width/2
            if(c>z.left&&c<z.right){b.click();await sleep(260)}else await sleep(12)
          }
        }
        if(key==='robot'){
          for(let i=0;i<1500;i++){
            const g=document.querySelector('.game')
            if(!g||!g.dataset.arm)break
            if(+g.dataset.parts>3)break
            if(Math.abs(g.dataset.arm-g.dataset.puck)<6){document.querySelector('#ggrab').click();await sleep(1400)}
            else await sleep(12)
          }
        }
        if(key==='book'){
          const call=document.querySelector('#gcall').textContent
          Array.from(document.querySelectorAll('.gbook')).find(b=>b.textContent===call)?.click()
        }
        if(key==='film'){
          for(const k of '1942')Array.from(document.querySelectorAll('#gpad button')).find(b=>b.textContent===k).click()
          Array.from(document.querySelectorAll('#gpad button')).find(b=>b.textContent==='GO').click()
          for(let q=0;q<3;q++){
            await sleep(150)
            const text=document.querySelector('#gq')?.textContent
            if(!text)break
            const ans=/founded/.test(text)?'1942':/line stops/.test(text)?'Line 2':/Dunton/.test(text)?'22':/formerly|Nideyin/.test(text)?'University':/Ravens|teams/.test(text)?'Ravens':''
            Array.from(document.querySelectorAll('.gopt')).find(b=>b.textContent.toLowerCase().includes(ans.toLowerCase()))?.click()
            await sleep(450)
          }
        }
        if(key==='chant'){
          for(let i=0;i<200;i++){
            const g=document.querySelector('.game')
            if(!g)break
            if(g.dataset.done)break
            if(g.dataset.play==='0'&&g.dataset.seq){
              for(const p of g.dataset.seq){document.querySelector(`#gpads [data-p="${p}"]`)?.click();await sleep(480)}
            }else await sleep(150)
          }
        }
      },key)
      await page.click('#close')
    }
  }
  const badges=await page.evaluate(()=>JSON.parse(localStorage.getItem('carleton-unlocks')))
  console.log('Badges:',badges)
  assert.equal(badges.length,5)
  assert.deepEqual(errors,[])
  assert.deepEqual(audit.issues,[])
}finally{
  await browser.close()
  await server.close()
}
