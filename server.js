const http=require('http'),fs=require('fs'),path=require('path');
const players=new Map(); // id -> {res,p}
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),id=u.searchParams.get('id');
  if(u.pathname==='/events'&&id){
    if(players.size>=4){res.writeHead(503);return res.end()}
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
    res.write(':ok\n\n');
    const me={res,p:{solo:true}};players.set(id,me);
    req.on('close',()=>{if(players.get(id)===me)players.delete(id)});
  }else if(u.pathname==='/state'&&req.method==='POST'){
    let body='';
    req.on('data',d=>{body+=d;if(body.length>1000)req.destroy()});
    req.on('end',()=>{
      try{const p=JSON.parse(body),me=players.get(id);if(me&&p&&typeof p==='object')me.p=p}catch(e){}
      res.writeHead(204);res.end();
    });
  }else if(u.pathname==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    fs.createReadStream(path.join(__dirname,'index.html')).pipe(res);
  }else{res.writeHead(404);res.end()}
}).listen(process.env.PORT||3000,()=>console.log('Trapdoor Dash is running'));
setInterval(()=>{
  const msg='data: '+JSON.stringify([...players].map(([id,v])=>({id,p:v.p})))+'\n\n';
  for(const v of players.values())v.res.write(msg);
},60);
