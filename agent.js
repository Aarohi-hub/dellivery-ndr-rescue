const {call}=require('./tms');
const {brand,greet}=require('./brands');
const T={
 en:{hi:'your {b} order could not be delivered. When should we retry (today to 3 days ahead, not Sunday; morning, afternoon or evening)? Reply STOP to opt out.',ok:'Please confirm: {x}. (yes/no)',done:'Done, it is updated.',ask:'Please share a day and time slot, a corrected address with landmark and pincode, "pay online", or "cancel".',pin:'Sorry, we cannot deliver to that pincode. Please send another.',bye:'Understood. We will not trouble you further.',no:'Sorry, I cannot offer discounts or refunds. I can help with your delivery.',off:'I can only help with this delivery.',stop:'You are opted out. We will not message you again.',err:'We could not update this yet. Our team will follow up.'},
 hinglish:{hi:'aapka {b} order deliver nahi ho paya. Kab dobara bhejein (aaj se 3 din tak, Sunday nahi; subah, dopahar ya shaam)? Band karne ke liye STOP likhein.',ok:'Confirm karein: {x}. (haan/nahi)',done:'Ho gaya, update kar diya hai.',ask:'Din aur time, ya sahi address landmark aur pincode ke saath, ya "online pay", ya "cancel" likhein.',pin:'Sorry, is pincode par delivery nahi hoti. Doosra pincode bhejein.',bye:'Theek hai, ab pareshan nahi karenge.',no:'Sorry, discount ya refund nahi de sakte. Delivery mein madad kar sakte hain.',off:'Main sirf is delivery mein madad kar sakta hoon.',stop:'Aapko opt out kar diya hai. Ab message nahi aayega.',err:'Abhi update nahi ho paya. Hamari team sampark karegi.'},
 hi:{hi:'आपका {b} ऑर्डर डिलीवर नहीं हो पाया। दोबारा कब भेजें (आज से 3 दिन तक, रविवार नहीं; सुबह, दोपहर या शाम)? रोकने के लिए STOP लिखें।',ok:'कृपया पुष्टि करें: {x} (हाँ/नहीं)',done:'हो गया, अपडेट कर दिया है।',ask:'दिन और समय, या लैंडमार्क और पिनकोड के साथ सही पता, या "ऑनलाइन भुगतान", या "रद्द" लिखें।',pin:'इस पिनकोड पर डिलीवरी नहीं होती। कृपया दूसरा भेजें।',bye:'ठीक है, अब परेशान नहीं करेंगे।',no:'क्षमा करें, छूट या रिफ़ंड नहीं दे सकते। डिलीवरी में मदद कर सकते हैं।',off:'मैं केवल इस डिलीवरी में मदद कर सकता हूँ।',stop:'अब आपको संदेश नहीं भेजेंगे।',err:'अभी अपडेट नहीं हो पाया। हमारी टीम संपर्क करेगी।'},
 ta:{hi:'உங்கள் {b} ஆர்டரை வழங்க முடியவில்லை. மீண்டும் எப்போது வரலாம் (இன்று முதல் 3 நாட்கள், ஞாயிறு இல்லை; காலை, மதியம், மாலை)? நிறுத்த STOP என அனுப்பவும்.',ok:'உறுதிப்படுத்தவும்: {x} (ஆம்/இல்லை)',done:'புதுப்பிக்கப்பட்டது.',ask:'நாள் மற்றும் நேரம், அல்லது அடையாளம், பின்கோடுடன் சரியான முகவரி, அல்லது "ஆன்லைன்", அல்லது "ரத்து" என அனுப்பவும்.',pin:'இந்த பின்கோடுக்கு சேவை இல்லை. வேறு அனுப்பவும்.',bye:'சரி, இனி தொந்தரவு செய்ய மாட்டோம்.',no:'மன்னிக்கவும், தள்ளுபடி அல்லது பணத்தைத் திரும்ப வழங்க முடியாது.',off:'இந்த டெலிவரிக்கு மட்டுமே உதவ முடியும்.',stop:'இனி செய்தி அனுப்ப மாட்டோம்.',err:'இப்போது புதுப்பிக்க முடியவில்லை. எங்கள் குழு தொடர்பு கொள்ளும்.'}};
// opening message for each failure reason
const F={
 en:['your {b} order could not be delivered. ','Reply STOP to opt out.',{CUSTOMER_NOT_REACHABLE:'We could not reach you. Which day and time should we retry (morning, afternoon or evening)?',ADDRESS_ISSUE:'The address seems incorrect. Please send the full address with house number, landmark and pincode.',FUTURE_DELIVERY_REQUESTED:'You asked for a later delivery. Which day and time suits you (today to 3 days ahead, not Sunday)?',CUSTOMER_REFUSED:'It was marked as refused. Do you still want it? Send a day and time, or "cancel".',COD_NOT_READY:'Cash was not ready. You can "pay online", or send a day and time for cash delivery.'}],
 hinglish:['aapka {b} order deliver nahi ho paya. ','Band karne ke liye STOP likhein.',{CUSTOMER_NOT_REACHABLE:'Aapse sampark nahi ho paya. Kis din aur time bhejein (subah, dopahar ya shaam)?',ADDRESS_ISSUE:'Address sahi nahi lag raha. Poora address, landmark aur pincode ke saath bhejein.',FUTURE_DELIVERY_REQUESTED:'Aapne baad mein delivery maangi thi. Kis din aur time bhejein (3 din tak, Sunday nahi)?',CUSTOMER_REFUSED:'Order refuse mark hua hai. Kya aapko chahiye? Din aur time, ya "cancel" likhein.',COD_NOT_READY:'Cash ready nahi tha. "online pay" likhein, ya cash delivery ke liye din aur time.'}],
 hi:['आपका {b} ऑर्डर डिलीवर नहीं हो पाया। ','रोकने के लिए STOP लिखें।',{CUSTOMER_NOT_REACHABLE:'आपसे संपर्क नहीं हो पाया। किस दिन और समय भेजें (सुबह, दोपहर या शाम)?',ADDRESS_ISSUE:'पता सही नहीं लग रहा। लैंडमार्क और पिनकोड के साथ पूरा पता भेजें।',FUTURE_DELIVERY_REQUESTED:'आपने बाद में डिलीवरी माँगी थी। किस दिन और समय भेजें (3 दिन तक, रविवार नहीं)?',CUSTOMER_REFUSED:'ऑर्डर अस्वीकार दर्ज हुआ है। क्या आपको चाहिए? दिन और समय, या "रद्द" लिखें।',COD_NOT_READY:'नकद तैयार नहीं था। "ऑनलाइन भुगतान" लिखें, या दिन और समय बताएं।'}],
 ta:['உங்கள் {b} ஆர்டரை வழங்க முடியவில்லை. ','நிறுத்த STOP என அனுப்பவும்.',{CUSTOMER_NOT_REACHABLE:'உங்களைத் தொடர்பு கொள்ள முடியவில்லை. எந்த நாள், நேரம் வரலாம் (காலை, மதியம், மாலை)?',ADDRESS_ISSUE:'முகவரி சரியாக இல்லை. அடையாளம், பின்கோடுடன் முழு முகவரியை அனுப்பவும்.',FUTURE_DELIVERY_REQUESTED:'பிறகு வழங்கக் கேட்டீர்கள். எந்த நாள், நேரம் (3 நாட்களுக்குள், ஞாயிறு இல்லை)?',CUSTOMER_REFUSED:'ஆர்டர் மறுக்கப்பட்டதாகப் பதிவானது. உங்களுக்கு வேண்டுமா? நாள், நேரம் அல்லது "ரத்து" அனுப்பவும்.',COD_NOT_READY:'பணம் தயாராக இல்லை. "ஆன்லைன்" என அனுப்பவும், அல்லது நாள், நேரம் அனுப்பவும்.'}]};
const opening=(l,reason,brand)=>{const [head,stop,q]=F[l];return greet(brand,l)+head.replace('{b}',brand)+(q[reason]||q.CUSTOMER_NOT_REACHABLE)+' '+stop};
const lang=(t,old)=>/[\u0900-\u097f]/.test(t)?'hi':/[\u0b80-\u0bff]/.test(t)?'ta':/\b(hai|nahi|karo|theek|haan|kal|parso|aaj|bhej|doh?|mein|kyun|ghar)\b/i.test(t)?'hinglish':/^\s*stop\W*$/i.test(t)?old:'en';
const R={stop:/^\s*stop\b/i,abuse:/bekaar|dimaag mat|worst (company|service)|go to hell|shut up|idiot|useless|stupid|pagal|bakwas|बेकार|பயனற்ற/i,promise:/discount|refund|free delivery|cashback|छूट|रिफंड|தள்ளுபடி/i,
 rto:/never ordered|did ?n.t order|cancel|don.?t want|return it|order hi nahi|nahi chahiye|नहीं चाहिए|ऑर्डर नहीं|रद्द|வேண்டாம்|ஆர்டர் செய்யவில்லை|ரத்து/i,
 prepaid:/pay online|prepaid|\bupi\b|online pay|ऑनलाइन|ஆன்லைன/i,yes:/^\s*(yes|yeah|ok|okay|correct|haan|ha\b|sahi|हाँ|हां|जी|ஆம்|சரி)/i,no:/^\s*(no\b|nahi|नहीं|இல்லை|wrong|galat)/i};
const ist=n=>new Date(Date.now()+19800000+n*864e5);
function when(t){
  const off=/day after|parso|परसों|நாளை மறுநாள்/i.test(t)?2:/tomorrow|\bkal\b|कल|நாளை/i.test(t)?1:/today|\baaj\b|आज|இன்று/i.test(t)?0:null;
  const slot=/morning|subah|सुबह|காலை/i.test(t)?'morning':/afternoon|dopahar|दोपहर|மதியம்/i.test(t)?'afternoon':/evening|shaam|sham\b|शाम|மாலை/i.test(t)?'evening':null;
  if(off===null||!slot||ist(off).getUTCDay()===0)return null;
  return {date:ist(off).toISOString().slice(0,10),slot,note:'Confirmed on chat'};
}
function address(t){
  const pincode=t.match(/\b\d{6}\b/)?.[0]; if(!pincode)return null;
  let s=t.replace(/^.*?(wrong|galat hai|गलत है|தவறு)[.।]\s*/i,'').replace(/^it is\s+/i,'').replace(/,?\s*(pin ?code|पिनकोड|பின்கோடு)?\s*\d{6}.*$/i,'');
  const parts=s.split(',').map(x=>x.trim());
  const i=parts.findIndex(p=>/near|opposite|behind|ke paas|के पास|அருகில்/i.test(p));
  const landmark=i<0?'':parts.splice(i,1)[0].replace(/near|opposite|behind|ke paas|के पास|அருகில்/ig,'').trim();
  return {line1:parts.join(', '),landmark,pincode};
}
async function handle(c,text){
  const said=lang(text,c.lang); if(brand(c.brand).languages.includes(said))c.lang=said; const m=T[c.lang];
  const end=(s,msg)=>{c.status=s;c.pending=null;return msg};
  if(R.stop.test(text)){c.optedOut=true;await call(c.key,`/v1/shipments/${c.awb}/opt-out`,{},c.ndr);return end('opted_out',m.stop);}
  if(c.status!=='open')return null; // closed, opted out or taken over by a human
  if(R.abuse.test(text))return end('closed',m.bye);
  if(R.promise.test(text))return m.no;
  if(c.pending&&R.yes.test(text)){
    const p=c.pending; await call(c.key,`/v1/shipments/${c.awb}/${p.path}`,p.body,c.ndr);
    c.action=p.path; return end('resolved',m.done);
  }
  if(c.pending&&R.no.test(text)&&text.length<15){c.pending=null;return m.ask;}
  const propose=(path,body,x)=>{if(!brand(c.brand).actions.includes(path))return end('needs_human',m.err);c.pending={path,body};return m.ok.replace('{x}',x)};
  const a=address(text);
  if(a){
    const p=await call(c.key,`/v1/pincodes/${a.pincode}`).catch(e=>{if(e.status===404)return{serviceable:false};throw e});
    if(p.serviceable===false)return m.pin;
    return propose('address',{...a,city:c.city},`${a.line1}, ${a.landmark}, ${a.pincode}`);
  }
  if(R.rto.test(text))return propose('rto',{reason:'Customer declined on chat'},'RTO ✖');
  if(R.prepaid.test(text))return propose('payment-mode',{mode:'prepaid'},'prepaid / online 💳');
  const w=when(text); if(w)return propose('reattempt',w,`${w.date}, ${w.slot}`);
  if(/score|match|weather|मैच|மேட்ச்/i.test(text))return m.off;
  return m.ask;
}
module.exports={T,handle,opening};
