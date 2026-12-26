const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const zones=require('../DS88-comunas.json');
const services=Object.keys(require('../DS86-imagenes.json'));
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const expected='Alhué|Buin|Calera de Tango|Cerrillos|Cerro Navia|Colina|Conchalí|Curacaví|El Bosque|El Monte|Estación Central|Huechuraba|Independencia|Isla de Maipo|La Cisterna|La Florida|La Granja|Lampa|La Pintana|La Reina|Las Condes|Lo Barnechea|Lo Espejo|Lo Prado|Macul|Maipú|María Pinto|Melipilla|Ñuñoa|Padre Hurtado|Paine|Pedro Aguirre Cerda|Peñaflor|Peñalolén|Pirque|Providencia|Pudahuel|Puente Alto|Quilicura|Quinta Normal|Recoleta|Renca|San Bernardo|San Joaquín|San José de Maipo|San Miguel|San Pedro|San Ramón|Santiago|Talagante|Til Til|Vitacura'.split('|');
const base='https://www.domusalud.cl';
const index=read('zonas.html'), sitemap=read('sitemap.xml');
const jsonLd=h=>[...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]));
test('DS88: lista de cobertura exacta, enlaces indexables y sitemap sin duplicados',()=>{
 assert.deepEqual(zones.map(x=>x.name).sort(),expected.sort());
 assert.equal(new Set(zones.map(x=>x.slug)).size,52);
 assert.equal((index.match(/data-zone-name=/g)||[]).length,52);
 assert.equal((index.match(/class="z-card"/g)||[]).length,11);
 const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 assert.equal(urls.length,67);
 assert.equal(new Set(urls).size,urls.length);
 assert.ok(urls.includes(base+'/zonas'));
 for(const f of ['administracion','profesionales','invitado','encuesta'])assert.ok(!urls.includes(base+'/'+f));
 for(const route of urls){const suffix=route.slice(base.length);assert.ok(fs.existsSync(path.join(__dirname,'..',suffix==='/'?'index.html':suffix.slice(1)+'.html')),route);}
});
for(const z of zones)test('DS88: página completa, SEO, 11 servicios y contacto: '+z.name,()=>{
 const file=read('zonas/'+z.slug+'.html');
 assert.ok(index.includes('href="/zonas/'+z.slug+'"'));
 assert.ok(sitemap.includes(base+'/zonas/'+z.slug+'</loc>'));
 assert.equal((file.match(/<h1>/g)||[]).length,1);
 assert.ok(file.includes('<h1>Atención de salud a domicilio en '+z.name+'</h1>'));
 assert.ok(file.includes('rel="canonical" href="'+base+'/zonas/'+z.slug+'"'));
 assert.ok(file.includes('name="description"'));
 assert.equal((file.match(/class="z-card"/g)||[]).length,11);
 assert.ok(file.includes('comuna='+z.slug+'#contacto'));
 assert.ok(file.includes(encodeURIComponent(z.name).replace(/!/g,'%21')));
 for(const s of services){
  assert.ok(file.includes('href="/servicios/'+s+'"'));
  assert.ok(file.includes('assets/images/ds86-'+s+'.webp'));
  assert.ok(file.includes('comuna='+z.slug+'&amp;servicio='+s+'#contacto'));
 }
 const graph=jsonLd(file)[0]['@graph'],schema=graph.find(x=>x['@type']==='WebPage').mainEntity;
 assert.ok(schema.areaServed.name.startsWith(z.name+','));
 assert.equal(schema.hasOfferCatalog.itemListElement.length,11);
 assert.doesNotMatch(file,/noindex/);
});
test('DS88: selección de servicio, región y comuna con validación de las 52 alternativas',()=>{
 const old=read('js/app.js');
 const match=old.match(/"Metropolitana de Santiago":\s*(\[[\s\S]*?\])/);
 const CHILE_LOCATION_DATA={'Metropolitana de Santiago':JSON.parse(match[1])};
 for(const z of zones){
  const service={value:''},regionInput={value:''},communeInput={value:'',disabled:true};
  vm.runInNewContext(read('js/service-contact81.js'),{URLSearchParams,location:{search:'?comuna='+z.slug+'&servicio=cuidadores-a-domicilio'},document:{querySelector:()=>service},CHILE_LOCATION_DATA,regionInput,communeInput,enableCommuneField:()=>{communeInput.disabled=false;}});
  assert.equal(service.value,'Cuidadores a domicilio');
  assert.equal(regionInput.value,'Metropolitana de Santiago');
  assert.equal(communeInput.value,z.name==='Til Til'?'Tiltil':z.name);
  assert.equal(communeInput.disabled,false);
 }
 const regionInput={value:''},communeInput={value:''};
 vm.runInNewContext(read('js/service-contact81.js'),{URLSearchParams,location:{search:'?comuna=desconocida'},document:{querySelector:()=>null},CHILE_LOCATION_DATA,regionInput,communeInput,enableCommuneField:()=>assert.fail('invalid')});
 assert.equal(regionInput.value,'');
});
test('DS88: filtro sin tildes ni espacios, contador, estado vacío y navegación',()=>{
 const listeners={};const select={value:'',addEventListener:(n,fn)=>listeners.select=fn};
 const go={addEventListener:(n,fn)=>listeners.go=fn};
 const search={value:'',addEventListener:(n,fn)=>listeners.search=fn};
 const count={},empty={};
 const links=zones.map(z=>({dataset:{zoneName:z.name}}));
 const group={querySelectorAll:()=>links};
 const els={'z-select':select,'z-go':go,'z-search':search,'z-count':count,'z-empty':empty};
 let assigned='';
 vm.runInNewContext(read('js/zones88.js'),{document:{getElementById:id=>els[id],querySelectorAll:()=>[group]},location:{assign:x=>assigned=x}});
 assert.equal(go.disabled,true);
 for(const [term,result] of [['nunoa','Ñuñoa'],['Tiltil','Til Til'],['penalolen','Peñalolén']]){
  search.value=term;listeners.search();
  assert.deepEqual(links.filter(x=>!x.hidden).map(x=>x.dataset.zoneName),[result]);
  assert.equal(count.textContent,'1 comuna con cobertura');
 }
 search.value='no existe';listeners.search();assert.equal(empty.hidden,false);assert.equal(group.hidden,true);
 search.value='';listeners.search();assert.equal(links.filter(x=>!x.hidden).length,52);assert.equal(empty.hidden,true);
 select.value='/zonas/las-condes';listeners.select();assert.equal(go.disabled,false);listeners.go();assert.equal(assigned,select.value);
 select.value='https://example.org';listeners.go();assert.equal(assigned,'/zonas/las-condes');
});
test('DS88: navegación pública y datos estructurados; portales privados no enlazan al directorio',()=>{
 for(const f of ['index.html','web.html','staff-domus.html',...services.map(x=>'servicios/'+x+'.html')])assert.ok(read(f).includes('href="/zonas"'),f);
 for(const f of ['web.html','zonas.html',...services.map(x=>'servicios/'+x+'.html')])assert.ok(jsonLd(read(f)).length,f);
 for(const f of ['administracion.html','profesionales.html'])assert.doesNotMatch(read(f),/zones88\.css|href="\/zonas"/);
});
