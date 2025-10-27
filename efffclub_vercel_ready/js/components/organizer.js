import { el, table, tile, row, modal, field, toast } from './ui.js';
export function renderOrganizer(root, DB, session){
  document.getElementById('crum').textContent = 'Organizer';
  root.appendChild(el('h1',{},'Organizer Dashboard'));
  const me = DB.byId('organizers', session.id) || session;
  const k=el('div',{class:'kpis'});
  const kpi=(l,v)=> el('div',{class:'kpi'},[el('b',{},String(v)), el('div',{},l)]);
  k.append(kpi('Corporates onboarded', Number(me.employees||0)), kpi('Engagement', me.engagement||'—'), kpi('Events', DB.data.events.length), kpi('My Requests', DB.data.requests.filter(r=>r.fromRole==='organizer'&&r.fromId===session.id).length));
  root.appendChild(k);
  const grid=el('div',{class:'grid'}); root.appendChild(grid);
  const overview = el('ul',{class:'clean'});
  const fields=['name','company','industry','region','admins','employees','city','website','billingEmail','paymentTerms','contractStatus','renewalDate','highlights','whatsNew','email','phone','activityLog','brandColor','logoUrl'];
  fields.forEach(f=> overview.appendChild(el('li',{},`${f}: ${me[f]??'-'}`)));
  const edit=el('button',{class:'btn min',onclick:()=>editSelf()},'Edit profile');
  grid.appendChild(tile('Organizer Profile & KPIs', el('div',{},[overview,row(edit)]), 'span-6'));
  function editSelf(){ const content=el('div',{}); content.append(el('h2',{},'Edit Organizer Profile'));
    const inputs={}; fields.forEach(k=>{ const i=el('input',{class:'input',value:me[k]??'',placeholder:k}); inputs[k]=i; content.append(field(k,i)); });
    const save=el('button',{class:'btn',onclick:()=>{ const next={...me}; for(const k in inputs){ next[k]=inputs[k].value; } DB.upsert('organizers',next, me.name||'organizer'); toast('Saved'); m.close(); location.reload(); }},'Save');
    const m=modal(content); content.append(row(save, el('button',{class:'btn ghost',onclick:()=>m.close()},'Close')));
  }
  const comp = DB.data.users.map(u=>[u.name||u.id,u.city||'-',u.membership||'-',u.renewalDate||'-']); 
  grid.appendChild(tile('Company Users', table(['User','City','Membership','Renewal'], comp), 'span-6'));
  const hl=el('ul',{class:'clean'}); (me.highlights||'').split(',').filter(Boolean).forEach(v=> hl.appendChild(el('li',{},v.trim())));
  const wn=el('ul',{class:'clean'}); (me.whatsNew||'').split(',').filter(Boolean).forEach(v=> wn.appendChild(el('li',{},v.trim())));
  grid.appendChild(tile('Highlights', hl, 'span-6')); grid.appendChild(tile('What’s New', wn, 'span-6'));
  const noti = DB.data.notifications.filter(n=> n.audience==='all'||n.audience==='organizers').map(n=>[n.id,n.priority,n.message,new Date(n.created).toLocaleString()]);
  grid.appendChild(tile('Notifications', table(['ID','Priority','Message','Created'], noti), 'span-12'));
  const reqCat=el('select',{class:'select'}, ['Corporate onboarding','Event collaboration','Billing','Technical support','Other'].map(x=> el('option',{value:x},x)));
  const reqDet=el('input',{class:'input',placeholder:'Describe your request…'});
  const send=el('button',{class:'btn min', onclick:()=>{ DB.raiseRequest('organizer', session.id, reqCat.value, reqDet.value, 'organizer'); reqDet.value=''; drawMine(); toast('Request submitted'); }}, 'Request');
  const myTbl=el('div');
  function drawMine(){ const mine=DB.data.requests.filter(r=>r.fromRole==='organizer'&&r.fromId===session.id).map(r=>[r.id,r.category,r.details,r.status,new Date(r.created).toLocaleString()]); myTbl.innerHTML=''; myTbl.appendChild(table(['ID','Category','Details','Status','Created'], mine)); }
  drawMine();
  grid.appendChild(tile('Request a Service', el('div',{},[row(reqCat,reqDet,send), myTbl]), 'span-12'));
}