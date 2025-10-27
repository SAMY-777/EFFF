import { el, table, tile, row, modal, field, toast } from './ui.js';
export function renderDoctor(root, DB, session){
  document.getElementById('crum').textContent = 'Doctor';
  root.appendChild(el('h1',{},'Doctor Dashboard'));
  const me = DB.byId('doctors', session.id) || session;
  const apps=DB.data.appointments.filter(a=>a.doctorId===session.id);
  const upcoming = apps.filter(a=> new Date(a.date) > new Date());
  const k=el('div',{class:'kpis'});
  const kpi=(l,v)=> el('div',{class:'kpi'},[el('b',{},String(v)), el('div',{},l)]);
  k.append(kpi('Total appointments', apps.length), kpi('Upcoming', upcoming.length), kpi('Membership', me.membership||'—'), kpi('My Requests', DB.data.requests.filter(r=>r.fromRole==='doctor'&&r.fromId===session.id).length));
  root.appendChild(k);
  const grid=el('div',{class:'grid'}); root.appendChild(grid);
  const profileList = el('ul',{class:'clean'});
  const fields=['name','specialization','experience','availabilityHours','vacationDates','membership','clinic','licenseNo','licenseExpiry','languages','membershipExpiry','phone','email','city','bio','certifications','website','socialHandle','consultationFee','teleconsultation'];
  fields.forEach(f=> profileList.appendChild(el('li',{},`${f}: ${me[f]??'-'}`)));
  const editBtn=el('button',{class:'btn min',onclick:()=>editSelf()},'Edit profile');
  grid.appendChild(tile('Profile & Credentials', el('div',{},[profileList, row(editBtn)]), 'span-6'));
  function editSelf(){ const content=el('div',{}); content.append(el('h2',{},'Edit Profile'));
    const inputs={}; fields.forEach(k=>{ const inp=el('input',{class:'input',value:me[k]??'',placeholder:k}); inputs[k]=inp; content.append(field(k,inp)); });
    const save=el('button',{class:'btn',onclick:()=>{ const next={...me}; for(const k in inputs){ next[k]=inputs[k].value; } DB.upsert('doctors',next, me.name||'doctor'); toast('Saved'); m.close(); location.reload(); }},'Save');
    const m=modal(content); content.append(row(save, el('button',{class:'btn ghost',onclick:()=>m.close()},'Close')));
  }
  const rows = apps.map(a=>[a.id,a.memberId,a.date,a.mode||'-',a.status,a.notes||'-']);
  grid.appendChild(tile('Appointment History / Status', table(['ID','Patient','Date','Mode','Status','Notes'], rows), 'span-6'));
  const ev = DB.data.events.slice(0,8).map(e=>[e.date,e.title,e.city||'-',e.venue||'-',(e.startTime||'')+'-'+(e.endTime||'')]);
  grid.appendChild(tile('Upcoming Events', table(['Date','Title','City','Venue','Time'], ev), 'span-6'));
  const noti = DB.data.notifications.filter(n=> n.audience==='all'||n.audience==='doctors').map(n=>[n.id,n.priority,n.message,new Date(n.created).toLocaleString()]);
  grid.appendChild(tile('Notifications', table(['ID','Priority','Message','Created'], noti), 'span-6'));
  const reqCat=el('select',{class:'select'}, ['Profile update','Membership','Event signup','Technical support','Other'].map(x=> el('option',{value:x},x)));
  const reqDet=el('input',{class:'input',placeholder:'Describe your request…'});
  const send=el('button',{class:'btn min', onclick:()=>{ DB.raiseRequest('doctor', session.id, reqCat.value, reqDet.value, 'doctor'); reqDet.value=''; drawMine(); toast('Request submitted'); }}, 'Request');
  const myTbl=el('div');
  function drawMine(){ const mine=DB.data.requests.filter(r=>r.fromRole==='doctor'&&r.fromId===session.id).map(r=>[r.id,r.category,r.details,r.status,new Date(r.created).toLocaleString()]); myTbl.innerHTML=''; myTbl.appendChild(table(['ID','Category','Details','Status','Created'], mine)); }
  drawMine();
  grid.appendChild(tile('Request a Service', el('div',{},[row(reqCat,reqDet,send), myTbl]), 'span-12'));
}