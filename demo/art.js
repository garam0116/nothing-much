// Original low-resolution summer skyline, drawn at two screen pixels per dot.
function scenery(canvas) {
 const ctx=canvas.getContext('2d')
 let seed=410
 const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
 const dot=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)}
 const oval=(x,y,r,h,c)=>{
  for(let i=-h;i<=h;i++){
   const a=Math.round(r*Math.sqrt(1-i*i/h/h))
   dot(x-a,y+i,2*a+1,1,c)
  }
 }
 const blue='#304f79',cream='#fffde9'
 for(let i=0;i<16;i++)dot(0,i*5,560,5,'hsl('+(204-i)+',89%,'+(65+i*1.7)+'%)')
 for(const [x,y,size] of [[50,59,24],[209,40,11],[285,57,22],[391,35,28],[492,44,38],[146,17,5],[313,12,4]]){
  const puffs=[]
  for(let i=-4;i<=4;i++){
   const r=Math.round(size*(.32+random(6)/20))
   puffs.push([x+Math.round(i*size*.52),y-Math.round((4-Math.abs(i))*size*.12),r])
  }
  for(const [dy,c] of [[4,'#a2dcff'],[1,'#deefff'],[-2,'#fffef5']])
   for(const [a,b,r] of puffs)oval(a,b+dy,r,Math.floor(.78*r),c)
  for(let i=0;i<10;i++)dot(x+random(size*6)-size*3,y+random(7),random(18)+3,1,cream)
 }
 for(let x=0;x<560;x++){
  const y=48+5*Math.sin(x/19)+4*Math.cos(x/39)+random(3)
  dot(x,y,1,40,'#80bade')
 }
 for(let x=0;x<560;x+=5+random(6)){
  const y=42+random(20)
  dot(x,y,9,30,'#699dc9');dot(x,y,6,30,'#b5d9ec')
  dot(x+2,y-2,3,2,'#93bedb')
  for(let j=y+2;j<66;j+=4)dot(x,j,4,2,'#84afd4')
 }
 function leaves(x,y,r){
  for(let j=0;j<16;j++){
   let a=x+random(r*2)-r,b=y+random(r)-r
   for(const [i,c] of ['#316980','#348885','#60ad78','#a1d777'].entries())
    oval(a,b-i*2,3+random(4),3,c)
  }
 }
 for(let x=0;x<560;x+=13)leaves(x,70,11)
 // Viaduct and two commuter cars
 dot(0,66,560,14,blue);dot(0,68,560,3,'#88a7bf')
 for(let x=0;x<560;x+=28)dot(x,71,23,8,'#54839e')
 for(let a of [277,329,381]){
  dot(a,53,51,13,blue);dot(a+6,51,12,2,'#8296ac')
  dot(a+1,53,49,12,'#f96644');dot(a+1,53,49,2,cream)
  dot(a+1,62,49,2,'#ffdf90')
  for(let i=2;i<50;i+=6){
   dot(a+i,56,5,5,blue);dot(a+i,56,4,3,'#83d3ee')
   if(i%18===8)dot(a+i-1,61,6,4,'#cb4941')
  }
 }
 for(const x of [237,347,447,544]){
  dot(x,31,2,36,blue);dot(x-6,34,13,1,blue)
  for(let j=0;j<110;j++)dot(x+j,34+Math.sin(Math.PI*j/110)*6,1,1,blue)
 }
 for(let x=0;x<560;x+=15)if(x<266||x>435||random(4)===0)leaves(x,86,11)
 for(let [x,y] of [[29,10],[503,6]]){
  dot(x,y,3,80,blue)
  for(let i of [3,9]){
   dot(x-9,y+i,21,2,blue)
   for(let j of [-7,-3,4,9])dot(x+j,y+i-3,2,4,blue)
   for(let j=-100;j<103;j++)dot(x+j,y+i-2+(x>300?-.23:.23)*j-.0012*j*j,1,1,blue)
  }
 }
 for(let [x,y] of [[251,16],[261,13],[273,20]]){
  dot(x,y,2,1,blue);dot(x+2,y+1,2,1,blue);dot(x+4,y,2,1,blue)
 }
}
// Portrait swatches for the example cast. Custom photos replace these entirely.
function portrait(i){
 const c=document.createElement('canvas')
 c.width=c.height=28
 const g=c.getContext('2d')
 const [bg,hair,lit,shirt,skin]=[
 ['#ffdb99','#61383a','#995245','#ee7452','#ffd5af'],
 ['#a8dfeb','#995331','#ea973f','#50769c','#ffdbb2'],
 ['#fac5ce','#30304b','#4e4869','#f9edcf','#ffcca3'],
 ['#b8e5bf','#333949','#596170','#499989','#f8bd92'],
 ['#d2cbff','#59393b','#89564a','#8078ca','#dc9769']
 ][i]
 const ink='#302739'
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const disk=(x,y,w,h,col)=>{
  for(let j=-h;j<=h;j++){
   let d=Math.round(w*Math.sqrt(1-j*j/h/h))
   box(x-d,y+j,d*2+1,1,col)
  }
 }
 box(0,0,28,28,bg)
 if(!i)disk(8,5,5,5,hair)
 if(i===2||i===0)box(4,12,21,16,hair)
 disk(14,12,10,10,ink);disk(14,12,9,9,hair)
 disk(14,29,10,6,ink);disk(14,29,9,5,shirt)
 box(12,20,5,5,skin);box(13,25,3,1,skin)
 disk(14,15,8,7,skin);box(5,15,19,3,skin)
 for(let j=0;j<5;j++){
  let h=[[4,6,5,3,4],[5,4,3,5,4],[6,5,5,5,6],[4,5,3,4,4],[4,3,2,3,5]][i][j]
  disk(6+j*4,7,2,h,hair)
  box(5+j*4,6+j%2,3,1,lit)
 }
 for(let x of [10,18]){
  box(x,14,2,3,ink);box(x,14,1,1,'white')
  box(x===10?8:19,18,3,1,'#ef8c76')
  if(i===1||i===3){
   box(x-3,12,7,1,ink);box(x-3,18,7,1,ink)
   box(x-3,13,1,5,ink);box(x+3,13,1,5,ink);box(14,14,1,1,ink)
  }
 }
 box(14,19,2,1,ink)
 if(i===2){box(5,10,5,1,'#ffad67');box(5,8,5,1,'#ffad67')}
 if(i===4){box(4,5,21,5,shirt);box(7,2,14,4,shirt);box(11,9,16,2,ink)}
 return c.toDataURL()
}
