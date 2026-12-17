(()=>{'use strict';
const categories=['TENS','Enfermería','Kinesiología','Medicina','Psicología','Terapia ocupacional','Fonoaudiología','Nutrición','Masoterapia','Educación','Cuidados','Otro'];
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function card(p){const a=el('article',null,'staff84-card');const img=el('img');img.alt='Fotografía de '+p.display_name;img.loading='lazy';if(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.photo||''))img.src=p.photo;else img.hidden=true;a.append(img);const b=el('div',null,'staff84-info');b.append(el('span',p.category,'staff84-category'),el('h3',p.display_name),el('p',p.profession));for(const [key,label] of [['masters','Magísteres'],['diplomas','Diplomados'],['specialties','Especializaciones']])if(p[key]?.trim()){b.append(el('h4',label),el('p',p[key]));}a.append(b);return a;}
window.DomusStaff84Common={categories,el,card};
})();
