// per-brand settings: tone, languages, allowed actions
const all=require('./brands.json');
const brand=name=>({...all._default,...all[name]});
const HELLO={formal:{en:'Dear customer, ',hinglish:'Namaskar, ',hi:'प्रिय ग्राहक, ',ta:'அன்புள்ள வாடிக்கையாளரே, '},friendly:{en:'Hi! ',hinglish:'Hi! ',hi:'नमस्ते! ',ta:'வணக்கம்! '}};
module.exports={brand,greet:(name,lang)=>HELLO[brand(name).tone][lang]};
