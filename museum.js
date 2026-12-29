const $=selector=>document.querySelector(selector)
const cover=$('#cover'), hall=$('#hall'), canvas=$('canvas'), exhibits=$('#exhibits')
const articles=[...document.querySelectorAll('article')], guide=$('dialog')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let position=0, depth=0, frame, draw, upload, timer=0
$('#art').decode().catch(()=>{}).finally(()=>$('#loading').hidden=true)

// Cast one ray per pixel against a long room and project the illustration onto its walls.
function buildRoom(){
 if(reduce.matches)return
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false})
 if(!gl)return
 const program=gl.createProgram()
 function shader(kind,source){
  const s=gl.createShader(kind)
  gl.shaderSource(s,source); gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 point; varying mediump vec2 screen; void main(){screen=point; gl_Position=vec4(point,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,`precision mediump float;
 varying mediump vec2 screen;
 uniform sampler2D illustration;
 uniform vec2 scale;
 uniform float travel;
 void main(){
   vec2 ray=screen*scale+vec2(0.,.22);
   vec2 bounds=mix(vec2(1.,.78),vec2(1.,1.22),step(vec2(0.),ray));
   vec2 distanceToWall=bounds/max(abs(ray),vec2(.0001));
   float lengthZ=min(min(distanceToWall.x,distanceToWall.y),12.-travel);
   vec3 hit=vec3(ray*lengthZ,lengthZ+travel);
   vec2 projected=hit.xy/hit.z-vec2(0.,.22);
   gl_FragColor=texture2D(illustration,vec2(.5)+projected*vec2(.5,-.5));
 }`)
 gl.linkProgram(program);gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const point=gl.getAttribLocation(program,'point')
 gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 upload=()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,hall)
 upload()
 const scale=gl.getUniformLocation(program,'scale'),travel=gl.getUniformLocation(program,'travel')
 draw=()=>{
  const ratio=Math.min(devicePixelRatio,2,1550/Math.max(innerWidth,innerHeight))
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  const aspect=1
  gl.uniform2f(scale,Math.min(1,aspect),Math.min(1,1/aspect))
  gl.uniform1f(travel,depth)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 draw()
 canvas.hidden=false
}
canvas.hidden=true
canvas.onwebglcontextlost=()=>{canvas.hidden=true;draw=null}
hall.decode().then(buildRoom).catch(()=>canvas.hidden=true)
reduce.onchange=()=>{canvas.hidden=reduce.matches||!draw;go(position)}
window.onresize=()=>{draw?.();placeSpots()}

const rooms=['entry','west','brass','projects','keys','strings','chimes','hall']
const names=['Indian Gallery','About me','AI Internship','Echoverse','Energy Forecasting','Traffic Challan','Email Sentiment','Get in touch']
const portal=$('#portal'), doors=$('#doors')
const ride=$('#ride'), road=$('#road'), skip=$('#skip')
let moving=false, finishRide=false
skip.onclick=()=>{finishRide=true}
const picture=n=>'url("door-'+n+'.webp")'
function makePanels(n){
 const box=$('#panels')
 box.replaceChildren()
 const count=[2,2,1,2,10,2,1,2][n]
 box.style.setProperty('--picture',picture(n))
 box.style.setProperty('--size',100*count+'%')
 const panels=[]
 for(let i=0;i<count;i++){
  const leaf=document.createElement('div')
  leaf.className='leaf'
  leaf.style.setProperty('--offset',(100*i/Math.max(1,count-1))+'%')
  leaf.style.transformOrigin=i?'right':'left'
  box.append(leaf)
  panels.push(leaf)
 }
 return progress=>{
  panels.forEach((leaf,i)=>{
   const edge=i?1:-1
   let motion=''
   switch(n){
    case 0: motion='translateX('+edge*105*progress+'%)';break
    case 1: motion='rotateY('+(-edge*103*progress)+'deg)';break
    case 2: motion='translateY('+(-104*progress)+'%)';break
    case 3: motion='translateX('+edge*105*progress+'%) rotateY('+edge*45*progress+'deg)';break
    case 4: {
     const beat=Math.min(1,Math.max(0,(progress-i*.04)/.64))
     motion='translateY('+(i%2?1:-1)*beat*105+'%)'
     break
    }
    case 5: motion='translate('+edge*108*progress+'%,'+edge*72*progress+'%)';break
    case 6: leaf.style.clipPath='circle('+80*(1-progress)+'% at 50% 50%)';motion='rotate('+progress*60+'deg) scale('+(1-progress)+')';break
    case 7: motion='scaleX('+(1-progress)+')';break
   }
   leaf.style.transform=motion
  })
 }
}

function paint(n){
 portal.style.setProperty("--picture",picture((n+1)%8))
 position=n
 selectInstrument(n)
 $('#progress strong').textContent='0'+(n+1)
 $('u').style.setProperty('--percent',(n+1)*12.5+'%')
 $('#back').innerHTML=n?'← Back':'<span>↓</span> Scroll to explore'
 $('#next').hidden=!n
 $('#next').textContent=n===7?'Entrance ↺':'Next room →'
 portal.querySelector('span').textContent=names[(n+1)%8]+' →'
 articles.forEach((item,i)=>{item.hidden=i!==n-1;const d=item.querySelector('details');if(d)d.open=false})
 exhibits.scrollTop=0
 cover.hidden=!!n
 if(n){
  hall.src=rooms[n]+'.webp'
  canvas.hidden=true
  hall.decode().then(()=>{
   if(position!==n||reduce.matches)return
   if(!draw)buildRoom()
   else{upload();draw();canvas.hidden=false}
  }).catch(()=>{canvas.hidden=true})
 }
 placeSpots()
}
function go(n){
 if(moving||n<0||n>articles.length)return
 guide.close()
 stopVoice()
 if(n===position)return
 moving=true
 finishRide=false
 const longWay=position===0||n===3
 const seconds=longWay?4.6:3.25
 const duration=reduce.matches||(!draw&&!canvas.getContext('webgl'))?0:seconds*1000
 const start=performance.now()
 let swapped=false
 const phase=n*.82
 const fromWall=position===0
 if(fromWall)$('#indian').style.visibility='hidden'
 const openPanels=makePanels(n)
 $('#destination div').textContent=names[n]
 $('#sign').textContent='0'+(n+1)+'  /  '+names[n]
 skip.hidden=ride.hidden=!duration
 if(duration)skip.focus({preventScroll:true})
 for(const el of [$('#stage'),portal,$('#spots')])el.hidden=true
 const doorArt=new Image()
 doorArt.src='door-'+n+'.webp'
 const preload=new Image()
 preload.src=rooms[n]+'.webp'
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function animate(now){
  const t=duration&&!finishRide&&!reduce.matches?Math.min(1,Math.max(0,(now-start)/duration)):1
  const approach=smooth((t-.37)/.23)
  const opening=smooth((t-.69)/.31)
  if(t>=.60&&!swapped){swapped=true;paint(n);ride.hidden=true}
  if(t<1){
   if(!swapped){
    if(fromWall)$("#art").style.transform="scale("+(1+smooth(t/.17)*.68)+")"
    ride.style.opacity=smooth((t-.055)/.11)
    $('#destination').style.opacity=smooth(t/.14)*(1-smooth((t-.29)/.15))
    drawJourney(road,(longWay?35:24)*(t-.16*t*t),phase,innerWidth,innerHeight,devicePixelRatio,n)
   }
   doors.hidden=t<.37
   doors.style.transform='scale('+(.04+.962*approach**2+opening*.18)+')'
   doors.style.opacity=Math.min(1,approach*6)
   $('#sign').style.opacity=Math.max(0,1-opening*6)
   openPanels(opening)
   depth=swapped?-.42*(1-opening):smooth(t/.11)*.16
   if(!canvas.hidden&&(swapped||t<.11))draw?.()
   frame=requestAnimationFrame(animate)
  }else{
   depth=0
   if(!canvas.hidden)draw?.()
   skip.hidden=ride.hidden=doors.hidden=true
   for(const el of [$('#stage'),portal,$('#spots'),exhibits])el.hidden=!n
   $("#art").style.transform=""
   $("#art").style.transformOrigin=""
   $('#indian').style.visibility='visible'
   moving=false
   if(n){exhibits.tabIndex=-1;exhibits.focus({preventScroll:true})}
   else $('#home').focus({preventScroll:true})
  }
 }
 animate(start)
}
portal.onclick=()=>go((position+1)%8)
const forward=()=>go(position===articles.length?0:position+1)
$('#home').onclick=()=>go(0)
$('#enter').onclick=enterMuseum
$('#next').onclick=forward
$('#back').onclick=()=>position?go(position-1):enterMuseum()
const roomButtons=[]
const doorSounds=['sitar','cello','trumpet','guitar','piano','harp','bell','gramophone']
function filterRooms(onlyProjects){
 roomButtons.forEach((b,i)=>b.hidden=onlyProjects&&(i<3||i>6))
 $('#projects').setAttribute('aria-pressed',onlyProjects)
 $('#allRooms').setAttribute('aria-pressed',!onlyProjects)
 guide.scrollTop=0
}
function openWall(){
 if(moving)return
 filterRooms(false)
 guide.showModal()
}
$('#menu').onclick=openWall
$('#closeMenu').onclick=()=>guide.close()
$('#projects').onclick=()=>filterRooms(true)
$('#allRooms').onclick=()=>filterRooms(false)
names.forEach((name,i)=>{
 const button=document.createElement('button')
 button.innerHTML='<i aria-hidden="true"></i><small>'+doorSounds[i]+'</small>'+name
 button.style.setProperty('--picture',picture(i))
 button.onclick=()=>{
  if(i===7){sample?.pause();playMusic()}
  else if(i===0)playClip('sitar')
  visit(i)
 }
 roomButtons.push(button)
 $('nav').append(button)
})
window.onkeydown=e=>{
 if(guide.open)return
 if(moving){if(e.key==='Escape')finishRide=true;return}
 if(e.key==='ArrowRight')forward()
 if(e.key==='ArrowLeft')go(position-1)
 if(e.key==='Escape'&&position)go(0)
}
function step(e,delta){
 if(moving||e.target.closest('#rack')||guide.open||Math.abs(delta)<12||Date.now()<timer||e.target.closest('details')||exhibits.contains(e.target)&&exhibits.scrollHeight>exhibits.clientHeight)return
 timer=Date.now()+1100
 go(position+Math.sign(delta))
}
window.onwheel=e=>step(e,e.deltaY)
let y
window.ontouchstart=e=>y=e.touches[0].clientY
window.ontouchend=e=>{const dy=y-e.changedTouches[0].clientY;if(Math.abs(dy)>50)step(e,dy)}

// The soundtrack starts with a visitor gesture. Instrument previews are independent.
const music=new Audio('melody.mp3'), toggle=$('#audio'), rack=$('#rack')
music.loop=true
music.preload='none'
let chosen=false, sample, voice
function musicState(){
 const playing=!music.paused
 toggle.setAttribute('aria-pressed',playing)
 toggle.setAttribute('aria-label',playing?'Pause music':'Play music')
 toggle.querySelector('span').textContent=playing?'Pause music':'Play music'
}
function mix(){music.volume=(voice || sample?.paused === false) ? .14 : .66}
function playMusic(){
 chosen=true
 mix()
 music.play().catch(musicState)
}
music.onplay=music.onpause=musicState
toggle.onclick=()=>{chosen=true;if(music.paused)playMusic();else music.pause()}
function enterMuseum(){if(!chosen)playMusic();openWall()}
$('#art').onclick=enterMuseum

const instruments=[
 ['cello','About me','M29 3h6l-1 24c14-4 17 9 10 14-5 4 11 11 2 18-7 6-21 6-28 0-9-7 7-14 2-18-7-5-4-18 10-14Z M32 8v48M26 45h12M29 12h-4M35 17h4'],
 ['trumpet','Internship','M4 31h33Q50 30 59 16v34Q50 36 37 36H4ZM11 36q-7 14 7 14h17q10 0 7-13M20 23v22m7-22v22m7-22v22M18 23h4m3 0h4m3 0h4'],
 ['guitar','Echoverse','M40 18 51 4 60 10 47 23 44 21 34 34Q38 45 29 46C25 64 11 61 5 51S5 34 15 32Q16 22 29 28L42 19ZM25 34a5 5 0 1 0 .1 0 M12 44l8 7'],
 ['piano','Energy','M4 14h56v36H4Z M12 14v22h5V14M24 14v22h5V14M44 14v22h5V14M14 36v14M26 36v14M36 14v36M46 36v14'],
 ['harp','Traffic','M8 9C26 1 30 32 55 12L22 59h-7ZM15 13l6 40 26-33M22 16v32M29 21v19M36 23v8M12 59h17'],
 ['bell','Email','M9 49c16-10 1-35 23-35S39 39 55 49ZM28 14V9a4 4 0 0 1 8 0v5M26 52q6 12 12 0M9 22l-4 10M55 22l4 10']
]
const players=instruments.map(([key,title,path],i)=>{
 const b=document.createElement('button')
 b.setAttribute('aria-label','Play '+key+' · '+title)
 b.innerHTML='<svg viewBox="0 0 64 66" aria-hidden="true"><path d="'+path+'"/></svg><span>'+key+'</span><small>'+title+'</small>'
 b.onclick=()=>visit(i+1)
 rack.append(b)
 return b
})
function visit(n){
 if(moving)return
 if(n>=1&&n<=6){
  playClip(instruments[n-1][0])
  if(n===position && !exhibits.hidden){guide.close();stopVoice();const d=articles[n-1].querySelector('details');d.open=true;return}
 }
 go(n)
}
function selectInstrument(n,previous){
 players.forEach((b,i)=>b.setAttribute('aria-pressed',n===i+1))
 if(n&&n<=6){
  const item=articles[n-1]
  item.querySelector('.label').textContent=instruments[n-1][0].toUpperCase()+'  /  '+(n<3?instruments[n-1][1]:'Project 0'+(n-2))
 }
 if(!n&&sample&&!sample.src.endsWith('sitar.mp3'))sample.pause()
 mix()
}

const spotBox=$('#spots')
const maps=[[],[[16,52,1],[84,52,2]],[[82,66,2]],[[16,42,3],[14,77,4],[83,45,5],[94,68,6]],[[16,71,4]],[[88,46,5]],[[85,51,6]],[]]
function placeSpots(){
 spotBox.replaceChildren()
 const bounds=hall.getBoundingClientRect()
 for(const [x,y,n] of maps[position]){
  const b=document.createElement('button')
  b.setAttribute('aria-label','Play '+instruments[n-1][0]+' · '+names[n])
  b.textContent='♪'
  b.style.left=x+'%'
  b.style.top=(bounds.top+bounds.height*y/100)+'px'
  b.onclick=()=>visit(n)
  spotBox.append(b)
 }
}
function playClip(key){
 sample?.pause()
 sample=new Audio(key+'.mp3')
 sample.onended=mix
 sample.play().catch(mix)
 mix()
}
// Each rectangle follows one display case, measured as a percentage of the wall.
const cases=[
 [1,8,13,32,2,'horn'],[1,42,16,45,1,'sitar'],
 [38,15,20,26,3,'sitar'],[61,24,19,24,4,'sitar'],
 [82,26,17,22,5,'sitar'],[42,44,24,29,6,'sitar'],
 [68,50,14,24,7,'sitar'],[84,50,15,23,7,'sitar'],
 [33,75,13,12,7,'tabla'],[53,74,13,11,4,'tabla']
]
cases.forEach(([x,y,w,h,n,key],i)=>{
 const button=document.createElement('button')
 Object.assign(button.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
 const label=['Internship','About me','Echoverse','Energy','Traffic','Email','Contact','♪','♪','♪'][i]
 button.innerHTML='<span>'+label+'</span>'
 button.setAttribute('aria-label','Play '+key+' and open '+names[n])
 button.title=names[n]
 button.onclick=()=>{
  if(moving)return
  const box=button.getBoundingClientRect()
  $('#art').style.transformOrigin=(box.left+box.width/2)+'px '+(box.top+box.height/2-$('#art').getBoundingClientRect().top)+'px'
  playClip(key)
  if(!chosen)playMusic()
  go(n)
 }
 $('#indian').append(button)
})
const speak=$('#speak')
speak.hidden=!('speechSynthesis' in window)
function stopVoice(){
 if(voice){voice=null;speechSynthesis.cancel()}
 speak.textContent='▷ Read aloud'
 mix()
}
speak.onclick=()=>{
 if(voice)return stopVoice()
 const item=articles[position-1]
 const line=new SpeechSynthesisUtterance([...item.querySelectorAll('h2,p,a')].map(el=>el.textContent).join('. '))
 line.lang='en-IN'
 line.rate=.95
 line.onend=line.onerror=()=>{if(voice===line)stopVoice()}
 voice=line
 mix()
 speak.textContent='■ Stop reading'
 speechSynthesis.speak(line)
}
