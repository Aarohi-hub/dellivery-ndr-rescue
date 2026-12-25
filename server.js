const http=require('http'),crypto=require('crypto');
const {brand}=require('./brands');
const {call,list}=require('./tms'),{T,handle,opening}=require('./agent');
const convs=new Map(),optOut=new Set();
const mask=s=>s.replace(/\d{6,}/g,'[num]');
const log=(c,who,text)=>{c.timeline.push({at:new Date().toISOString(),who,text});console.log(c.id,who,c.status)};
async function start({awb,tms_api_key:key}){
  const n=list(await call(key,`/v1/ndr?awb=${encodeURIComponent(awb)}`))[0];
  if(!n)throw Object.assign(new Error('NDR not found'),{status:404});
  return create(n,key);
}
function create(n,key){
  const awb=n.awb;
  const who=crypto.createHash('sha256').update(key+n.customer.phone).digest('hex');
  const c={id:crypto.randomUUID(),created:Date.now(),reason:n.reason_code,key,awb,ndr:n.ndr_id,who,brand:n.brand,city:n.address.city,
    lang:brand(n.brand).languages.includes(n.customer.preferred_language)?n.customer.preferred_language:brand(n.brand).languages[0],status:optOut.has(who)?'opted_out':'open',timeline:[],queue:Promise.resolve()};
  convs.set(c.id,c);
  const first=c.status==='open'?opening(c.lang,c.reason,c.brand):null;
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
    if(req.method==='POST'&&path==='/api/webhook/ndr'){
      const secret=process.env.WEBHOOK_SECRET;
      if(!secret||new URL(req.url,'http://x').searchParams.get('token')!==secret)return send(401,{error:'wrong token'});
      send(200,{ok:true}); // answer at once, then work
      return onWebhook(raw).catch(e=>console.error('webhook failed',e.message));
    }
    if(path.startsWith('/api/ops/')){
      const pass=process.env.OPS_PASSWORD;
      if(!pass||req.headers['x-pass']!==pass)return send(401,{error:'wrong password'});
      if(path==='/api/ops/list')return send(200,[...convs.values()].map(({key,queue,who,pending,...c})=>c));
      if(path==='/api/ops/load'){
        poll(); // runs in the background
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
  if(!c.reminded&&age>WAIT){c.reminded=true;log(c,'agent',opening(c.lang,c.reason,c.brand))}
  else if(age>2*WAIT){c.status='needs_human';log(c,'system','No reply, sent to desk')}
}},15000);
// find new failed deliveries: walk every page of open NDRs
const LIMIT=+process.env.POLL_LIMIT||200;
let polling=false;
async function poll(){
  const key=process.env.TMS_API_KEY;
  if(!key||polling)return; polling=true;
  try{
    const seen=new Set([...convs.values()].filter(c=>c.key===key).map(c=>c.ndr));
    for(let page=1;page&&seen.size<LIMIT;){
      const j=await call(key,`/v1/ndr?status=open&page=${page}&per_page=50`);
      for(const n of list(j)){
        if(seen.size>=LIMIT)break;
        if(!seen.has(n.ndr_id)){seen.add(n.ndr_id);create(n,key)}
      }
      page=j.next_page;
    }
  }catch(e){console.error('poll failed',e.message)}
  finally{polling=false}
}
poll(); setInterval(poll,5*60000);
// the payload is only a hint: the order is always read again from the TMS
async function onWebhook(raw){
  const key=process.env.TMS_API_KEY, awb=raw.match(/"awb"\s*:\s*"([\w-]+)"/)?.[1];
  if(!key||!awb)return poll();
  const n=list(await call(key,`/v1/ndr?awb=${awb}`))[0];
  if(n&&![...convs.values()].some(c=>c.key===key&&c.ndr===n.ndr_id))create(n,key);
}
