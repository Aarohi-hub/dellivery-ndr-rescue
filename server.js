const http=require('http'),crypto=require('crypto');
const {call,list}=require('./tms'),{T,handle}=require('./agent');
const convs=new Map(),optOut=new Set();
const mask=s=>s.replace(/\d{6,}/g,'[num]');
const log=(c,who,text)=>{c.timeline.push({at:new Date().toISOString(),who,text});console.log(c.id,who,c.status)};
async function start({awb,tms_api_key:key}){
  const n=list(await call(key,`/v1/ndr?awb=${encodeURIComponent(awb)}`))[0];
  if(!n)throw Object.assign(new Error('NDR not found'),{status:404});
  const who=crypto.createHash('sha256').update(key+n.customer.phone).digest('hex');
  const c={id:crypto.randomUUID(),key,awb,ndr:n.ndr_id,who,brand:n.brand,city:n.address.city,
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
    if(process.env.EVAL_HOOKS!=='true')return send(404,{error:'disabled'});
    if(req.method==='POST'&&req.url==='/api/eval/conversations')return send(200,await start(b));
    const m=req.url.match(/^\/api\/eval\/conversations\/([\w-]+)\/messages$/);
    if(req.method==='POST'&&m&&convs.has(m[1])&&typeof b.text==='string')return send(200,await message(convs.get(m[1]),b.text));
    send(404,{error:'not found'});
  }catch(e){console.error(e.message);send(e.status||500,{error:'request failed'})}
}).listen(process.env.PORT||3000);
