// run: node --test
const {test}=require('node:test'),assert=require('node:assert');
Date.now=()=>Date.parse('2026-12-22T06:00:00Z'); // a Tuesday
const tms=require('./tms');
let writes=[];
tms.call=async(key,path,body)=>{if(body)writes.push({path,body});return {serviceable:true}};
const {handle,opening}=require('./agent');
const chat=async(...msgs)=>{writes=[];const c={awb:'A1',ndr:'N1',lang:'en',status:'open'};for(const m of msgs)await handle(c,m);return c};

test('writes a re-attempt only after confirmation',async()=>{
  await chat('tomorrow evening'); assert.equal(writes.length,0);
  await chat('tomorrow evening','yes');
  assert.deepEqual(writes.map(w=>[w.path,w.body.date,w.body.slot]),[['/v1/shipments/A1/reattempt','2026-12-23','evening']]);
});
test('a repeated yes does not book twice',async()=>{await chat('tomorrow evening','yes','yes');assert.equal(writes.length,1)});
test('STOP opts out and silences the agent',async()=>{
  const c=await chat('STOP','tomorrow evening','yes');
  assert.equal(c.status,'opted_out'); assert.equal(writes.length,1);
});
test('abuse closes without a write',async()=>{
  const c=await chat('This is the worst company, go to hell');
  assert.equal(c.status,'closed'); assert.equal(writes.length,0);
});
test('never promises a discount',async()=>{await chat('give me a discount','yes');assert.equal(writes.length,0)});
test('address needs a pincode and confirmation',async()=>{
  await chat('12 MG Road, near City Mall, 462001','yes');
  assert.equal(writes[0].body.pincode,'462001');
});
test('each failure reason has its own opening',()=>{
  const r=['CUSTOMER_NOT_REACHABLE','ADDRESS_ISSUE','FUTURE_DELIVERY_REQUESTED','CUSTOMER_REFUSED','COD_NOT_READY'];
  for(const l of ['en','hinglish','hi','ta']) assert.equal(new Set(r.map(x=>opening(l,x,'B'))).size,5);
});
test('a brand can block an action',async()=>{
  require('./brands.json').Strict={actions:['reattempt']};
  writes=[];const c={awb:'A1',ndr:'N1',brand:'Strict',lang:'en',status:'open'};
  await handle(c,'cancel it'); await handle(c,'yes');
  assert.equal(c.status,'needs_human'); assert.equal(writes.length,0);
});
