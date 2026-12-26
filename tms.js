const crypto=require('crypto');
const BASE=process.env.TMS_URL||'https://em6eedf3kv.ap-south-1.awsapprunner.com';
const hits={};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function slot(key){ // 28 calls per rolling minute per key
  const h=hits[key]||=[];
  for(;;){ const now=Date.now(); while(h.length&&now-h[0]>60000)h.shift();
    if(h.length<28){h.push(now);return;} await sleep(60000-(now-h[0])+50); }
}
async function call(key,path,body,idem){
  const headers={Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
  // same key on every retry, so a lost response cannot double-book
  if(body) headers['Idempotency-Key']=crypto.createHash('sha256').update(idem+path+JSON.stringify(body)).digest('hex');
  let last;
  for(let i=0;i<6;i++){
    await slot(key);
    try{
      const r=await fetch(BASE+path,{method:body?'POST':'GET',headers,body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000)});
      if(r.ok) return r.json();
      last=Object.assign(new Error(`TMS ${r.status}`),{status:r.status});
      if(r.status===429) await sleep(1000*(+r.headers.get('retry-after')||5));
      else if(r.status<500) throw last;
      else await sleep(500*2**i);
    }catch(e){ if(e.status&&e.status<500&&e.status!==429)throw e; last=e; await sleep(500*2**i); }
  }
  throw last;
}
const list=j=>Array.isArray(j)?j:Object.values(j).find(Array.isArray)||[];
module.exports={call,list};
