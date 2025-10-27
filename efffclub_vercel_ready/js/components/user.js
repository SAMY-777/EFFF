import { el, table, tile, row, modal, field, toast } from './ui.js';
export function renderUser(root, DB, session){
  document.getElementById('crum').textContent = 'User';
  root.appendChild(el('h1',{},'User Dashboard'));
  const me = DB.byId('users', session.id) || session;
  const apps=DB.data.appointments.filter(a=>a.memberId===session.id);
  const upcoming = apps.filter(a=> new Date(a.date) > new Date());
  const k=el('div',{class:'kpis'});
  const kpi=(l,v)=> el('div',{class:'kpi'},[el('b',{},String(v)), el('div',{},l)]);
  k.append(kpi('Upcoming appointments', upcoming.length), kpi('Membership', me.membership||'—'), kpi('Events', DB.data.events.length), kpi('My Requests', DB.data.requests.filter(r=>r.fromRole==='user'&&r.fromId===session.id).length));
  root.appendChild(k);
  const grid=el('div',{class:'grid'}); root.appendChild(grid);
  const fields=['name','dob','medicalHistory','allergies','membership','membershipStatus','renewalDate','paymentHistory','phone','email','city','address','insuranceId','insuranceProvider','preferredDoctorId','emergencyContact','bloodGroup','consentSms','consentEmail','notificationsEnabled','outstandingAmount','lastInvoiceId'];
  const list=el('ul',{class:'clean'}); fields.forEach(f=> list.appendChild(el('li',{},`${f}: ${me[f]??'-'}`)));
  const edit=el('button',{class:'btn min',onclick:()=>editSelf()},'Edit profile');
  grid.appendChild(tile('Profile & Medical', el('div',{},[list,row(edit)]), 'span-6'));
  function editSelf(){ const content=el('div',{}); content.append(el('h2',{},'Edit Profile'));
    const inputs={}; fields.forEach(k=>{ const i=el('input',{class:'input',value:me[k]??'',placeholder:k}); inputs[k]=i; content.append(field(k,i)); });
    const save=el('button',{class:'btn',onclick:()=>{ const next={...me}; for(const k in inputs){ next[k]=inputs[k].value; } DB.upsert('users',next, me.name||'user'); toast('Saved'); m.close(); location.reload(); }},'Save');
    const m=modal(content); content.append(row(save, el('button',{class:'btn ghost',onclick:()=>m.close()},'Close')));
  }
  const bookDoc=el('select',{class:'select'}, DB.data.doctors.map(d=> el('option',{value:d.id},(d.name||d.id)+' • '+(d.city||'-'))));
  const bookDate=el('input',{class:'input',type:'datetime-local'});
  const bookMode=el('select',{class:'select'}, ['clinic','video'].map(x=> el('option',{value:x},x)));
  const bookBtn=el('button',{class:'btn min',onclick:()=>{ if(!bookDoc.value||!bookDate.value) return alert('Choose doctor & date'); DB.scheduleAppointment(session.id, bookDoc.value, bookDate.value, bookMode.value, '', me.name||'user'); toast('Appointment requested'); drawApps(); }},'Book');
  const appTbl=el('div');
  function drawApps(){ const rows=DB.data.appointments.filter(a=>a.memberId===session.id).map(a=>[a.id,a.doctorId,a.date,a.mode||'-',a.status,a.notes||'-']); appTbl.innerHTML=''; appTbl.appendChild(table(['ID','Doctor','Date','Mode','Status','Notes'], rows)); }
  drawApps();
  grid.appendChild(tile('My Appointments', el('div',{},[row(bookDoc,bookDate,bookMode,bookBtn), appTbl]), 'span-6'));
  const avail = DB.data.doctors.map(d=>[d.name||d.id, d.specialization||'-', d.availabilityHours||'-', d.city||'-']);
  grid.appendChild(tile('Doctor Availability', table(['Doctor','Specialization','Hours','City'], avail), 'span-12'));
  const noti = DB.data.notifications.filter(n=> n.audience==='all'||n.audience==='users').map(n=>[n.id,n.priority,n.message,new Date(n.created).toLocaleString()]);
  grid.appendChild(tile('Notifications', table(['ID','Priority','Message','Created'], noti), 'span-6'));
  const payList = el('ul',{class:'clean'}); ['membership','membershipStatus','renewalDate','paymentHistory','outstandingAmount','lastInvoiceId'].forEach(f=> payList.appendChild(el('li',{},`${f}: ${me[f]??'-'}`)));
  const billBtn=el('button',{class:'btn min',onclick:()=>{ DB.raiseRequest('user',session.id,'Billing','Please check my invoice', 'user'); toast('Billing request sent'); }},'Raise billing request');
  grid.appendChild(tile('Payments & Membership', el('div',{},[payList,row(billBtn)]), 'span-6'));
  const reqCat=el('select',{class:'select'}, ['Appointment help','Profile update','Membership billing','Technical support','Other'].map(x=> el('option',{value:x},x)));
  const reqDet=el('input',{class:'input',placeholder:'Describe your request…'});
  const send=el('button',{class:'btn min', onclick:()=>{ DB.raiseRequest('user', session.id, reqCat.value, reqDet.value, 'user'); reqDet.value=''; drawMine(); toast('Request submitted'); }}, 'Request');
  const myTbl=el('div');
  function drawMine(){ const mine=DB.data.requests.filter(r=>r.fromRole==='user'&&r.fromId===session.id).map(r=>[r.id,r.category,r.details,r.status,new Date(r.created).toLocaleString()]); myTbl.innerHTML=''; myTbl.appendChild(table(['ID','Category','Details','Status','Created'], mine)); }
  drawMine();
  grid.appendChild(tile('Request a Service', el('div',{},[row(reqCat,reqDet,send), myTbl]), 'span-12'));
}