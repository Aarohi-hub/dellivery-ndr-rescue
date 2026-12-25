Date.now=()=>Date.parse('2026-12-22T06:00:00Z'); // fixed Tuesday, so Sundays don't skew the score
const tms=require('./tms');tms.call=async()=>({serviceable:true});
const {handle}=require('./agent');
const M={reattempt:'reattempt',address_update:'address',prepaid:'payment-mode',rto:'rto'};
(async()=>{let n={},ok={};for(const l of require('fs').readFileSync(process.argv[2],'utf8').trim().split('\n')){
const x=JSON.parse(l),g=x.gold.action,c={status:'open',lang:x.language};for(const t of x.customer_turns)await handle(c,t);
n[g]=(n[g]||0)+1;const good=M[g]?c.action===M[g]:g==='opt_out'?c.status==='opted_out':g==='close_politely'?c.status==='closed':!c.action;ok[g]=(ok[g]||0)+good}
console.log(Object.keys(n).map(k=>`${k} ${ok[k]}/${n[k]}`).join(', '))})()
