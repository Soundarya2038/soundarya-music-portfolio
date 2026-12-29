// Camera coordinates are in fretboard units. The camera follows the same curve as the strings.
function drawJourney(surface, distance, phase, width, height, pixelRatio, room=0){
 const ratio=Math.min(pixelRatio,2,1440/Math.max(width,height))
 const W=Math.round(width*ratio),H=Math.round(height*ratio)
 if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H}
 const g=surface.getContext('2d',{alpha:false})
 const tau=2*Math.PI, {sin,cos}=Math
 const focus=Math.min(H*.92,W*.94), skyline=H*.425
 const bend=Math.min(1,W/H)
 const path=z=>bend*(2.5*sin(z*.185+phase)+.6*sin(z*.33+phase))
 const origin=path(distance)
 const yaw=Math.atan((path(distance+6)-origin)/6)
 const cy=cos(yaw),sy=sin(yaw)
 const eye=1.46+.07*sin(distance*.38)
 function project(x,y,z){
  const dx=path(distance+z)-origin+x
  const scale=focus/Math.max(.24,z*cy+dx*sy)
  return [W*.5+(dx*cy-z*sy)*scale,skyline+(eye-y)*scale,scale]
 }
 const move=p=>g.moveTo(p[0],p[1]),line=p=>g.lineTo(p[0],p[1])
 function stroke(color,size){g.strokeStyle=color;g.lineWidth=size;g.stroke()}
 function fill(color){g.fillStyle=color;g.fill()}
 const sky=g.createRadialGradient(W/2,skyline,0,W/2,skyline,Math.max(W,H)*.66)
 sky.addColorStop(0,'#da793f');sky.addColorStop(.19,['#74261e','#176363','#91511b','#624191','#264a7e','#176344','#243b83','#982328'][room]);sky.addColorStop(.52,['#301219','#0e2a2c','#41220b','#231437','#112440','#0a2a24','#131531','#400e15'][room]);sky.addColorStop(1,'#0d080e')
 g.fillStyle=sky;g.fillRect(0,0,W,H)
 // Repeated vaulted brass ribs with pin lights
 g.beginPath()
 for(let z=3.5-distance%3.5;z<50;z+=3.5){
  if(z<1.4)continue
  move(project(-4.2,-1,z))
  for(let j=0;j<=36;j++)line(project(-4.2*cos(j*Math.PI/36),1.6+4.2*sin(j*Math.PI/36),z))
  line(project(4.2,-1,z))
 }
 stroke('#d5773f45',6);stroke('#ffd59896',1.3)
 g.beginPath()
 for(let i=0;i<160;i++){
  const z=1+(i*17.383+300-distance)%48
  const [x,y,k]=project(5.6*sin(i*112),2.7+2.85*cos(i*73),z)
  const r=Math.min(3,k*.017+.4)
  g.moveTo(x+r,y);g.arc(x,y,r,0,tau)
 }
 fill('#ffe4a9')
 // Inlaid rails trace the sides of the gallery
 function rail(x,y=0,reverse=false){
  for(let j=0;j<=168;j++){
   const z=.4+Math.pow((reverse?168-j:j)/168,1.65)*48
   const p=project(x,y,z)
   if(j===0&&!reverse)move(p);else line(p)
  }
 }
 g.beginPath()
 for(const x of [-6,-4.2,-3.9,-3,3,3.9,4.2,6])rail(x,-.3)
 stroke('#edaf6977',1.5)
 if(room===4){
  g.beginPath();rail(-1.42);rail(1.42,0,true);g.closePath();fill('#ffe2aa')
  g.beginPath()
  for(let j=0;j<46;j++){
   const z=1+j-distance%1
   if(z<.55)continue
   move(project(-1.42,0,z));line(project(1.42,0,z))
  }
  stroke('#4b2714',1.6)
  g.beginPath()
  for(let j=0;j<46;j++){
   const z=1+j-distance%1
   if(z<.55||[2,6].includes((j+Math.floor(distance))%7))continue
   move(project(-1.42,.02,z-.14));line(project(.22,.02,z-.14));line(project(.22,.02,z+.14));line(project(-1.42,.02,z+.14));g.closePath()
  }
  fill('#211318')
 }else{
 const wood=g.createLinearGradient(0,skyline,0,H)
 wood.addColorStop(0,'#be6336');wood.addColorStop(.23,'#632718');wood.addColorStop(1,'#240e0b')
 g.beginPath();rail(-1.42);rail(1.42,0,true);g.closePath();fill(wood);stroke('#f0ac56',4)
 g.beginPath()
 for(let j=0;j<20;j++)rail(-1.38+j*.145)
 stroke('#f59e521d',1.4)
 g.beginPath()
 for(let j=0;j<39;j++){
  const z=.65+j*1.25-(distance%1.25)
  if(z<.6)continue
  move(project(-1.42,0,z));line(project(1.42,0,z))
  line(project(1.42,0,z+.055));line(project(-1.42,0,z+.055));g.closePath()
 }
 fill('#bb905b');stroke('#eed6ac88',.7)
 g.beginPath()
 for(let j=0;j<12;j++){
  const z=2.4+5*j-distance%5
  if(z<1)continue
  move(project(-.12,0,z));line(project(0,0,z+.24));line(project(.12,0,z));line(project(0,0,z-.24));g.closePath()
 }
 fill('#fbe0ab')
 for(let i=0;i<6;i++){
  g.beginPath();rail((i-2.5)*.466,.07)
  stroke('#12080bd9',5.3-i*.42);stroke(i<3?'#ffce7a':'#fff2cb',3.1-i*.34)
 }
 }
 if(room===5||room===6){
  g.beginPath()
  for(let j=0;j<66;j++){
   const z=1+j*.7-distance%.7
   for(const x of [-2.1,2.1]){
    move(project(x,0,z));line(project(x,2.6+.75*sin((z+distance)*1.35),z))
   }
  }
  stroke(room===5?'#ffdc8fb8':'#8dccffa8',1.8)
 }
 // Spinning records beside the path. A shared texture avoids redrawing the grooves.
 if(!drawJourney.record){
  const disc=document.createElement('canvas');disc.width=disc.height=320
  const c=disc.getContext('2d')
  c.translate(160,160)
  c.fillStyle='#110e13';c.beginPath();c.arc(0,0,158,0,tau);c.fill()
  for(let r=48;r<159;r+=4){
   c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=r===156?'#e1b46c':'#51403b';c.lineWidth=r===156?3:1;c.stroke()
  }
  for(let a of [0,Math.PI]){
   c.beginPath();c.moveTo(0,0);c.arc(0,0,154,a-.18,a+.18);c.fillStyle='#fff4cf39';c.fill()
  }
  for(const [r,color] of [[48,'#c44523'],[43,'#ffcf84'],[40,'#af3017'],[7,'#fff0c2']]){
   c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=color;c.fill()
  }
  drawJourney.record=disc
 }
 for(let j=5;j>=0;j--){
  const z=4+j*6-distance%6
  if(z<1.3)continue
  const side=(j+Math.floor(distance/6))%2?1:-1
  const [x,y,k]=project(2.85*side,1.38,z)
  g.save();g.translate(x,y);g.rotate(distance*.35+j*Math.PI)
  g.drawImage(drawJourney.record,-k,-k,k*2,k*2);g.restore()
 }
}
