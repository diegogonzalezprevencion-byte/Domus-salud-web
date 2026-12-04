/* DS73 · selección de profesionales, entrevistas y CV privados. */
(() => {
  'use strict';
  const db=window.domusSupabase;
  const $=(s)=>document.querySelector(s);
  const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const groups=[
    ['1. Antecedentes generales',[
      ['name','Nombre','text',250],['degree','Título académico','text',250],['residence','Comuna de residencia','text',250],['years','Años de experiencia','number'],['interviewers','Nombre de entrevistador/a','text',1000]]],
    ['2. Experiencia y motivación',[
      ['experience','a. ¿Cuál ha sido su experiencia general en el área de salud y con qué tipo de pacientes ha trabajado?','textarea',1000],['homecare','b. ¿Ha trabajado en atención domiciliaria? ¿En qué contexto?','textarea',1000],['motivation','c. ¿Qué le motiva a integrarse a Domus Salud?','textarea',1000]]],
    ['3. Relaciones interpersonales y manejo de situaciones',[
      ['stress','a. ¿Cómo suele actuar frente a una situación laboral estresante?','textarea',1000],['disagreement','b. ¿Cómo abordaría un desacuerdo con un compañero/a?','textarea',1000],['complaint','c. ¿Qué haría si un familiar manifiesta molestia por la atención recibida?','textarea',1000],['trust','d. ¿Qué considera importante para generar confianza con pacientes y familias?','textarea',1000]]],
    ['4. Disponibilidad y condiciones laborales',[
      ['availability','a. Fecha de disponibilidad','date'],['communes','b. Comunas de disponibilidad','textarea',1000],['day','c. Turno diurno','checkbox'],['night','Turno nocturno','checkbox'],['schedule','Jornada preferida de atención','text',1000],['expectations','d. Expectativas por sesiones','textarea',500]]],
    ['5. Registro del entrevistador/a',[
      ['communication','a. Comunicación y trato respetuoso','select',['Bueno','Regular','Malo']],['complex','b. Manejo de situaciones complejas','select',['Bueno','Regular','Malo']],['readiness','c. Disponibilidad para el cargo','select',['Inmediata','Requiere tiempo']]]],
    ['Otros',[['other','Otros antecedentes u observaciones','textarea',1000]]]
  ];
  const fields=groups.flatMap(g=>g[1]);
  const people=()=>getServiceProfessionals();
  const nameOf=(id)=>{const p=people().find(x=>x.id===id);return p?professionalFullName(p):'';};
  const allowed=()=>Boolean(getCurrentAdmin());
  const check=()=>{if(!allowed())throw new Error('Inicia sesión como administrador.');};
  const result=async(p)=>{const r=await p;if(r.error)throw r.error;return r.data;};
  const dateLabel=(v)=>String(v||'').split('-').reverse().join('/');
  const dlg=document.createElement('dialog');dlg.className='ds73-dialog';document.body.append(dlg);
  let callMeeting=null, dirty=false, busy=false;
  function close(force=false){if(busy&&!force)return;if(!force&&dirty&&!confirm('Hay cambios sin guardar. ¿Cerrar?'))return;dirty=false;dlg.close();dlg.innerHTML='';}
  dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  function frame(title,html){check();dirty=false;dlg.innerHTML=`<header><div><small>DOMUS SALUD · GESTIÓN DE PROFESIONALES</small><h2>${esc(title)}</h2></div><button type="button" data-close aria-label="Cerrar">×</button></header><section class="ds73-body">${html}<p data-status role="status"></p></section>`;dlg.querySelector('[data-close]').onclick=()=>close();if(!dlg.open)dlg.showModal();}
  const status=(msg)=>{const e=dlg.querySelector('[data-status]');if(e)e.textContent=msg;};
  const error=(e)=>{if(dlg.open)status(e.message||String(e));else alert(e.message||String(e));};
  const options=(selected)=>'<option value="">Candidato sin vincular</option>'+people().map(p=>`<option value="${esc(p.id)}" ${p.id===selected?'selected':''}>${esc(professionalFullName(p))} · ${esc(p.profession||'')}</option>`).join('');
  function field([key,label,type,limit],answers){const value=answers[key]||'';let input;
    if(type==='textarea')input=`<textarea name="${key}" rows="3" maxlength="${limit}">${esc(value)}</textarea><small data-count="${key}">${value.length}/${limit}</small>`;
    else if(type==='select')input=`<select name="${key}"><option value="">Seleccionar</option>${limit.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
    else if(type==='checkbox')return `<label class="ds73-check"><input type="checkbox" name="${key}" value="Sí" ${value==='Sí'?'checked':''}> ${esc(label)}</label>`;
    else input=`<input type="${type}" name="${key}" value="${esc(value)}" ${type==='number'?'min="0" max="100" step="1"':limit?`maxlength="${limit}"`:''}>`;
    return `<label>${esc(label)}${input}</label>`;
  }
  async function openMeeting(meeting){check();const saved=await result(db.from('ds73_interviews').select('*').eq('meeting_id',meeting.id).maybeSingle());const interviewers=(meeting.participants||[]).filter(p=>p.video_members?.role==='admin').map(p=>p.video_members.display_name).filter(Boolean).join(', ');edit(saved||{meeting_id:meeting.id,interview_date:meeting.date,answers:{interviewers}},meeting);}
  function edit(row,meeting=null){const a=row.answers||{};const selected=row.professional_id||'';
    frame('Formulario de entrevista',`<form data-interview-form><label>Vincular a profesional (opcional)<select name="professional_id">${options(selected)}</select></label><p class="ds73-hint">Puedes guardar un candidato sin vincularlo y asociarlo después desde Profesionales.</p>${groups.map(([title,fs],i)=>`<fieldset><legend>${esc(title)}</legend>${i===0?`<label>Fecha de entrevista<input type="date" name="interview_date" value="${esc(meeting?.date||row.interview_date||'')}" ${row.meeting_id?'readonly':''} required></label>`:''}${fs.map(f=>field(f,a)).join('')}</fieldset>`).join('')}<button class="video-primary" type="submit">Guardar formulario</button>${row.id?'<button class="video-secondary" type="button" data-export-one>Exportar entrevista (Excel)</button>':''}</form>`);
    const form=dlg.querySelector('form');form.addEventListener('input',e=>{dirty=true;const counter=form.querySelector(`[data-count="${e.target.name}"]`);if(counter)counter.textContent=`${e.target.value.length}/${e.target.maxLength}`;});
    form.elements.professional_id.onchange=()=>{const p=people().find(p=>p.id===form.elements.professional_id.value);if(p){if(!form.elements.name.value)form.elements.name.value=professionalFullName(p);if(!form.elements.degree.value)form.elements.degree.value=p.profession||'';}};
    form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const b=form.querySelector('[type=submit]');b.disabled=true;try{check();const values=new FormData(form);const answers=Object.fromEntries(fields.map(([k])=>[k,String(values.get(k)||'')]));const payload={meeting_id:row.meeting_id||null,professional_id:values.get('professional_id')||null,interview_date:values.get('interview_date'),answers};let q=row.id?db.from('ds73_interviews').update(payload).eq('id',row.id).eq('updated_at',row.updated_at):db.from('ds73_interviews').insert(payload);const saved=await result(q.select().single());dirty=false;edit(saved,meeting);status('Formulario guardado correctamente.');}catch(e){error(e);}finally{busy=false;b.disabled=false;}};
    dlg.querySelector('[data-export-one]')?.addEventListener('click',()=>downloadRows([row]));
  }
  async function allRows(profId){check();let rows=[],start=0;while(true){let q=db.from('ds73_interviews').select('*').order('id').range(start,start+499);if(profId)q=q.eq('professional_id',profId);const batch=await result(q);rows.push(...batch);if(batch.length<500)return rows;start+=500;}}
  function downloadRows(rows){check();if(!rows.length){alert('No hay entrevistas registradas.');return;}const data=[['ID entrevista','ID reunión','Profesional vinculado','Fecha de entrevista',...fields.map(f=>f[1])],...rows.map(r=>[r.id,r.meeting_id||'',nameOf(r.professional_id)||r.professional_id||'',dateLabel(r.interview_date),...fields.map(([k])=>k==='availability'?dateLabel(r.answers?.[k]):r.answers?.[k]||'')])];download(window.DomusInterviewXlsx.makeXlsx(data),'DomusSalud_Entrevistas.xlsx');}
  function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function listHtml(rows){return rows.length?rows.map(r=>`<article class="ds73-entry"><strong>${esc(r.answers?.name||'Sin nombre')}</strong><span>${esc(dateLabel(r.interview_date))} · ${esc(nameOf(r.professional_id)||'Sin vincular')}</span><button class="mini-btn" type="button" data-record="${esc(r.id)}">Ver / editar</button></article>`).join(''):'<p>Sin entrevistas registradas.</p>';}
  function bindList(rows){dlg.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>edit(rows.find(r=>r.id===b.dataset.record)));}
  async function openList(){const rows=await allRows();frame('Entrevistas y candidatos',`<p>Incluye entrevistas vinculadas y candidatos pendientes de habilitación.</p><button type="button" class="video-secondary" data-export>Exportar todas (Excel)</button>${listHtml(rows)}`);bindList(rows);dlg.querySelector('[data-export]').onclick=()=>downloadRows(rows);}
  async function openProfessional(id){check();const p=people().find(p=>p.id===id);if(!p)throw new Error('Profesional no encontrado.');const [rows,cv]=await Promise.all([allRows(id),result(db.from('ds73_cvs').select('*').eq('professional_id',id).maybeSingle())]);frame(professionalFullName(p),`<h3>Currículum vitae</h3><p>${cv?esc(cv.file_name):'No hay CV adjunto.'}</p>${cv?'<button type="button" class="mini-btn" data-cv-download>Descargar CV</button>':''}<form data-cv><label>Adjuntar o reemplazar CV (PDF o DOCX, máximo 10 MB)<input type="file" accept=".pdf,.docx" required></label><button class="video-primary" type="submit">Guardar CV</button></form><h3>Formularios de entrevista</h3><div class="ds73-actions"><button type="button" class="mini-btn" data-new>Registrar entrevista anterior</button><button type="button" class="mini-btn" data-export>Exportar entrevistas (Excel)</button></div>${listHtml(rows)}`);bindList(rows);dlg.querySelector('[data-new]').onclick=()=>edit({professional_id:id,interview_date:'',answers:{name:professionalFullName(p),degree:p.profession||''}});dlg.querySelector('[data-export]').onclick=()=>downloadRows(rows);
    const bucket=db.storage.from('domus-professional-cvs');dlg.querySelector('[data-cv-download]')?.addEventListener('click',async()=>{try{check();download(await result(bucket.download(cv.object_path)),cv.file_name);}catch(e){error(e);}});
    dlg.querySelector('[data-cv]').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const b=e.target.querySelector('button');b.disabled=true;let path='',committed=false;try{check();const file=e.target.querySelector('input').files[0];const ext=file.name.split('.').pop().toLowerCase();if(!['pdf','docx'].includes(ext)||file.size>10485760||!file.size)throw new Error('Selecciona un PDF o DOCX de hasta 10 MB.');path=`${encodeURIComponent(id)}/${crypto.randomUUID()}.${ext}`;await result(bucket.upload(path,file,{contentType:ext==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));await result(db.from('ds73_cvs').upsert({professional_id:id,object_path:path,file_name:file.name,updated_at:new Date().toISOString()}));committed=true;if(cv)await bucket.remove([cv.object_path]);await openProfessional(id);status('CV guardado.');}catch(e){if(path&&!committed)await bucket.remove([path]);error(e);}finally{busy=false;b.disabled=false;}};
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-ds73-prof],[data-ds73-export],[data-ds73-all],[data-ds73-pending]');if(!b)return;void (async()=>{if(b.hasAttribute('data-ds73-prof'))await openProfessional(b.dataset.ds73Prof);else if(b.hasAttribute('data-ds73-pending'))await openList();else downloadRows(await allRows(b.dataset.ds73Export));})().catch(error);});
  const toggle=$('[data-video-minutes-live-toggle]');
  const callButton=toggle?.cloneNode(true);if(callButton){callButton.removeAttribute('data-video-minutes-live-toggle');callButton.removeAttribute('aria-controls');callButton.removeAttribute('aria-expanded');callButton.textContent='Formulario de entrevista';callButton.disabled=false;callButton.hidden=true;toggle.after(callButton);callButton.onclick=()=>{if(callMeeting)void openMeeting(callMeeting).catch(error);};}
  function startCall(meeting){callMeeting=meeting;if(toggle)toggle.hidden=true;if(callButton)callButton.hidden=!allowed();}
  function stopCall(){callMeeting=null;if(toggle)toggle.hidden=false;if(callButton)callButton.hidden=true;if(dlg.open&&!busy)close(true);}
  window.DomusInterviews={openMeeting:async m=>{try{await openMeeting(m);}catch(e){error(e);}},startCall,stopCall};
})();
