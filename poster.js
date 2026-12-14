// Title poster: Dunton Tower over the south campus, canal in the foreground.
export function paint(canvas){
  const c=canvas.getContext('2d'),W=Math.min(2000,innerWidth*devicePixelRatio)
  canvas.width=W;canvas.height=W*innerHeight/innerWidth
  const H=canvas.height
  let seed=1942
  const r=()=>(seed=seed*16807%2147483647)/2147483647
  const rect=(x,y,w,h,s)=>{c.fillStyle=s;c.fillRect(x,y,w,h)}
  c.setTransform(W/1600,0,0,H/1000,0,0)
  const sky=c.createLinearGradient(0,0,0,620)
  sky.addColorStop(0,'#6ea4cc');sky.addColorStop(.72,'#d5e6f2');sky.addColorStop(1,'#f3ecdf')
  rect(0,0,1600,1000,sky)
  for(let i=0;i<18;i++){
    c.fillStyle='#fffdf8aa'
    c.beginPath();c.ellipse(80+r()*1500,70+r()*180,40+r()*90,8+r()*10,0,0,7);c.fill()
  }
  rect(0,690,1600,310,'#c9b79a')
  const canal=c.createLinearGradient(0,640,0,760)
  canal.addColorStop(0,'#7eb4c8');canal.addColorStop(1,'#24556e')
  c.fillStyle=canal
  c.beginPath();c.moveTo(0,700);c.quadraticCurveTo(800,640,1600,710);c.lineTo(1600,790);c.lineTo(0,770);c.fill()
  // Loeb / library massing
  rect(180,500,420,210,'#8d847c')
  for(let y=0;y<6;y++)rect(180,512+y*32,420,6,'#d9d0c4')
  for(let x=0;x<12;x++)rect(196+x*32,520,16,170,'#3e4c58')
  // Dunton
  const tx=860
  rect(tx,210,150,500,'#6f6a66')
  rect(tx-8,200,166,16,'#c8102e')
  rect(tx+62,150,26,54,'#1a1a1a')
  rect(tx+68,132,14,22,'#c8102e')
  for(let y=0;y<16;y++)for(let x=0;x<4;x++){
    rect(tx+16+x*32,230+y*28,18,16,'#1c2832')
    rect(tx+18+x*32,232+y*28,14,8,'#8eb4c6')
  }
  rect(tx-30,640,210,70,'#5c5854')
  // Nideyinàn / lower quad
  rect(1080,540,280,170,'#a89888')
  for(let y=0;y<4;y++)rect(1096,556+y*36,248,18,'#3c4a56')
  rect(1096,556,248,4,'#f4f1ea')
  // Raven banners
  for(const x of [140,1480]){
    rect(x,520,8,190,'#1a1a1a')
    rect(x+8,548,54,36,'#c8102e')
    rect(x+18,558,16,16,'#f7f4f0')
  }
  // Trees
  for(let i=0;i<16;i++){
    const x=40+i*100+r()*20,y=760+r()*30
    rect(x,y-70,8,70,'#3a2a24')
    c.fillStyle=['#6e2430','#c4512c','#2f4a32','#1a1a1a'][i%4]
    c.beginPath();c.arc(x+4,y-86,26+r()*10,0,7);c.fill()
  }
  rect(0,860,1600,140,'#1a1a1acc')
}
