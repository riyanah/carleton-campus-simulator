import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1'}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  for(const mobile of [false,true]){
    const name=mobile?'mobile':'desktop'
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:830},isMobile:mobile,hasTouch:mobile})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(process.env.TEST_URL||server.resolvedUrls.local[0])
    await page.waitForTimeout(1200)
    const shot=stage=>page.screenshot({path:`${name}-${stage}.jpg`})
    await shot('title')
    const press=sel=>mobile?page.tap(sel):page.click(sel)
    await press('#play')
    await page.waitForSelector('#hud',{timeout:15000})
    await shot('game')
    console.log(name,await page.evaluate(async()=>{
      const gl=document.querySelector('#world').getContext('webgl2')
      const start=performance.now()
      for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
      gl.finish()
      return {ms:(performance.now()-start)/5,gl:gl.getError(),stats:window.campus?.stats(),blocked:window.campus?.sites.map(([,x,z])=>window.campus.blocked(x,z))}
    }))
    await press('#ride')
    assert(await page.locator('#ride').evaluate(el=>el.classList.contains('on')))
    if(mobile){
      const session=await page.context().newCDPSession(page)
      const send=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      await send('touchStart',[{x:80,y:710}])
      await send('touchMove',[{x:80,y:669}])
      await page.waitForTimeout(300)
      await send('touchEnd',[])
    }else{
      await page.keyboard.down('d');await page.waitForTimeout(400);await page.keyboard.up('d')
    }
    await press('#mapOpen')
    await press('.destinations button:nth-child(2)')
    await press('#interact')
    for(let i=0;i<5;i++)await press('#target')
    assert.match(await page.innerText('#progress'),/1 \/ 9/)
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{
  console.log(errors)
  await browser.close()
  server?.httpServer.close()
}
