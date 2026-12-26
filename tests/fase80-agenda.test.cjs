const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const js=fs.readFileSync('js/agenda79.js','utf8'), html=fs.readFileSync('web.html','utf8'), sql=fs.readFileSync('supabase/FASE80-AGENDA.sql','utf8');
test('DS80 financial helpers distinguish null from zero and add transport',()=>{
 const start=js.indexOf('const total=r=>'), end=js.indexOf('let base=');
 const context={Intl,Date}; vm.createContext(context);vm.runInContext(js.slice(start,end)+';this.helpers={total,hasAmount,amountLabel,totalLabel,words,timeLabel};',context);
 const h=context.helpers;assert.equal(h.total({amount:35000,transport_amount:5000}),40000);assert.equal(h.hasAmount({amount:null,transport_amount:null}),false);assert.equal(h.hasAmount({amount:0,transport_amount:null}),true);assert.match(h.totalLabel({amount:35000,transport_amount:null}),/parcial/);assert.equal(h.words(' uno\n dos  tres '),3);assert.equal(h.words('a '.repeat(501)),501);assert.equal(h.timeLabel(null),'Por definir');
});
test('DS80 forms, global permissions, and owner mapping',()=>{
 assert.match(html,/name="transport_amount"/);assert.match(html,/name="comments"/);assert.doesNotMatch(html,/name="amount"[^>]*required/);assert.doesNotMatch(html,/name="visit_time"[^>]*required/);assert.match(js,/mode==='shared'\|\|responsibleOwner\(p\)===owner\(\)/);assert.match(js,/mode==='shared'\|\|isProfessionalAssignedToPatient/);assert.match(js,/insert\(values\)/);assert.match(sql,/WITH CHECK \(public.ds79_owner\(\) IS NOT NULL\)/);assert.match(sql,/NEW.updated_by := auth.uid\(\)/);assert.match(sql,/Máximo 500 palabras/);assert.match(sql,/ALTER COLUMN amount DROP NOT NULL/);assert.match(js,/month\(base,1\)/);assert.match(js,/ds80-legend/);assert.match(html,/<th>Monto por servicio<\/th><th>Monto transporte<\/th><th>Monto total<\/th>/);
});
