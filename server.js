const http=require('http'),crypto=require('crypto');
const {call,list}=require('./tms'),{T,handle}=require('./agent');
const convs=new Map(),optOut=new Set();
const mask=s=>s.replace(/\d{6,}/g,'[num]');
const log=(c,who,text)=>{c.timeline.push({at:new Date().toISOString(),who,text});console.log(c.id,who,c.status)};
async function start({awb,tms_api_key:key}){
  const n=list(await call(key,`/v1/ndr?awb=${encodeURIComponent(awb)}`))[0];
  if(!n)throw Object.assign(new Error('NDR not found'),{status:404});
  const who=crypto.createHash('sha256').update(key+n.customer.phone).digest('hex');
  const c={id:crypto.randomUUID(),created:Date.now(),reason:n.reason_code,key,awb,ndr:n.ndr_id,who,brand:n.brand,city:n.address.city,
    lang:T[n.customer.preferred_language]?n.customer.preferred_language:'en',status:optOut.has(who)?'opted_out':'open',timeline:[],queue:Promise.resolve()};
  convs.set(c.id,c);
  const first=c.status==='open'?T[c.lang].hi.replace('{b}',c.brand):null;
  if(first)log(c,'agent',first);
  return {conversation_id:c.id,messages:first?[{text:first}]:[]};
}
function message(c,text){ // one message at a time per conversation
  const run=c.queue.then(async()=>{
    log(c,'customer',mask(text));
    let r; try{r=await handle(c,text)}catch(e){console.error(c.id,e.message);c.status='needs_human';r=T[c.lang].err}
    if(c.action&&!c.resolvedAt){c.resolvedAt=Date.now();log(c,'system','TMS updated: '+c.action)}
    if(c.optedOut)optOut.add(c.who);
    if(r)log(c,'agent',r);
    return {messages:r?[{text:r}]:[]};
  });
  c.queue=run.catch(()=>{}); return run;
}
http.createServer(async(req,res)=>{
  const send=(s,o)=>{res.writeHead(s,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
  try{
    let raw='';for await(const d of req){raw+=d;if(raw.length>1e5)throw new Error('too large')}
    const b=raw?JSON.parse(raw):{};
    const path=req.url.split('?')[0];
    if(req.method==='GET'&&path==='/'){const page=require('fs').readFileSync(__dirname+'/index.html');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(page)}
    const chat=path.match(/^\/api\/chat\/([\w-]+)$/),cc=chat&&convs.get(chat[1]);
    if(cc){
      if(req.method==='POST'&&typeof b.text==='string')await message(cc,b.text.slice(0,500));
      return send(200,{brand:cc.brand,timeline:cc.timeline.filter(e=>e.who!=='system')});
    }
    if(path.startsWith('/api/ops/')){
      const pass=process.env.OPS_PASSWORD;
      if(!pass||req.headers['x-pass']!==pass)return send(401,{error:'wrong password'});
      if(path==='/api/ops/list')return send(200,[...convs.values()].map(({key,queue,who,pending,...c})=>c));
      if(path==='/api/ops/load'){
        const key=process.env.TMS_API_KEY;
        const rows=list(await call(key,'/v1/ndr?status=open&per_page=50'));
        const have=new Set([...convs.values()].map(c=>c.awb));
        for(const n of rows.filter(n=>!have.has(n.awb)).slice(0,5))await start({awb:n.awb,tms_api_key:key});
        return send(200,{ok:true});
      }
      const c=convs.get(b.id);
      if(!c||c.status==='opted_out')return send(400,{error:'not allowed'});
      if(path==='/api/ops/takeover'){c.status='human';c.pending=null;log(c,'system','Human took over')}
      if(path==='/api/ops/reply'&&c.status==='human'&&b.text)log(c,'agent',mask(String(b.text)));
      return send(200,{ok:true});
    }
    if(process.env.EVAL_HOOKS!=='true')return send(404,{error:'disabled'});
    if(req.method==='POST'&&req.url==='/api/eval/conversations')return send(200,await start(b));
    const m=req.url.match(/^\/api\/eval\/conversations\/([\w-]+)\/messages$/);
    if(req.method==='POST'&&m&&convs.has(m[1])&&typeof b.text==='string')return send(200,await message(convs.get(m[1]),b.text));
    send(404,{error:'not found'});
  }catch(e){console.error(e.message);send(e.status||500,{error:'request failed'})}
}).listen(process.env.PORT||3000);
// one reminder, then hand over to the desk
const WAIT=(+process.env.REMIND_MIN||30)*60000;
setInterval(()=>{for(const c of convs.values()){
  if(c.status!=='open'||c.timeline.some(e=>e.who==='customer'))continue;
  const age=Date.now()-c.created;
  if(!c.reminded&&age>WAIT){c.reminded=true;log(c,'agent',T[c.lang].hi.replace('{b}',c.brand))}
  else if(age>2*WAIT){c.status='needs_human';log(c,'system','No reply, sent to desk')}
}},15000);
