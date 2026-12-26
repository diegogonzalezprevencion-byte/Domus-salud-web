const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('DS74: profile registry is private and creation links interview in one RPC',()=>{
 const sql=read('supabase/FASE74-CANDIDATOS.sql'),js=read('js/interviews.js');
 assert.match(sql,/ds74_candidate_profiles ENABLE ROW LEVEL SECURITY/);
 assert.match(sql,/REVOKE ALL ON public.ds74_candidate_profiles FROM PUBLIC,anon,authenticated/);
 assert.match(sql,/USING \(public.ds73_admin\(\)\)/);
 assert.match(sql,/IF NOT public.ds73_admin\(\)/);
 assert.match(sql,/VALUES\(p_meeting_id,v_candidate.id,p_interview_date,v_answers\)/);
 assert.match(sql,/updated_at IS DISTINCT FROM p_expected_updated_at/);
 assert.match(js,/db.rpc\('ds74_register_candidate'/);
 assert.match(js,/edit\(created.interview,meeting\)/);
});
test('DS74: staged form and compact shift options, prior keys preserved',()=>{
 const js=read('js/interviews.js'),css=read('css/video-preview.css'),html=read('web.html');
 assert.match(js,/Crear nuevo profesional/);assert.match(js,/Crear profesional y continuar/);
 assert.match(js,/creating&&i>0\?'hidden'/);assert.match(js,/Tipo de turno preferido/);
 assert.match(js,/\['day','Turno diurno','checkbox'\]/);assert.match(js,/\['night','Turno nocturno','checkbox'\]/);
 assert.match(css,/width:17px!important;height:17px!important/);
 assert.match(html,/data-ds74-candidates/);assert.match(html,/interviews\.js\?v=74/);
});
test('DS74: pending profiles excluded from clinical registry until explicit habilitation',()=>{
 const js=read('js/interviews.js'),app=read('js/app.js');
 assert.match(js,/active:false,pending:true/);assert.match(js,/f.elements.active.value='false'/);
 assert.match(app,/window.DomusCandidateProfiles\?\.isPending\(id\)/);
 assert.match(app,/await syncStateKeyToSupabase\(DOMUS_STORAGE_KEYS.serviceProfessionals,professionals\)/);
 assert.match(app,/candidate.active !== false/);
});
