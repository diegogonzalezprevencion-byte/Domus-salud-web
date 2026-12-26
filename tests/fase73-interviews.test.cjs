const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('Fase 73: agenda, ficha profesional y privacidad de candidatos',()=>{
 const sql=read('supabase/FASE73-ENTREVISTAS.sql'),html=read('web.html'),js=read('js/interviews.js'),calendar=read('js/video-calendar.js');
 assert.match(html,/name="meeting_type"/);assert.match(calendar,/ds73_create_meeting/);assert.match(calendar,/DomusInterviews.openMeeting/);
 assert.match(sql,/ALTER TABLE public.ds73_interviews ENABLE ROW LEVEL SECURITY/);assert.match(sql,/public.ds73_admin\(\)/);assert.match(sql,/false,10485760/);assert.match(sql,/ds73_guard_minutes/);
 assert.match(js,/\['expectations'.*500\]/);assert.match(js,/\['other'.*1000\]/);assert.match(js,/range\(start,start\+499\)/);assert.match(js,/updated_at',row.updated_at/);
});
test('Excel OOXML local: archivo ZIP y textos no ejecutables como fórmulas',async()=>{
 const {makeXlsx}=require('../js/interview-xlsx.js');const file=makeXlsx([['Nombre'],['=1+1 & <texto>']]);const bytes=Buffer.from(await file.arrayBuffer());assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.match(bytes.toString(),/xl\/worksheets\/sheet1.xml/);assert.match(bytes.toString(),/t="inlineStr"/);assert.match(bytes.toString(),/=1\+1 &amp; &lt;texto&gt;/);assert.doesNotMatch(bytes.toString(),/<f>/);
});
