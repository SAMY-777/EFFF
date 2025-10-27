import { el, table, tile, notice, modal, field, row, toast } from './ui.js';
export function renderAdmin(root, DB, FIELDS, session){
  document.getElementById('crum').textContent = 'Admin Panel';
  root.appendChild(el('h1',{},'Admin Panel'));
  const k=el('div',{class:'kpis'});
  const kpi=(l,v)=> el('div',{class:'kpi'},[el('b',{},String(v)),el('div',{},l)]);
  const paint=()=>{k.innerHTML=''; k.append(kpi('Users',DB.data.users.length),kpi('Doctors',DB.data.doctors.length),kpi('Organizers',DB.data.organizers.length),kpi('Appointments',DB.data.appointments.length));};
  paint(); root.appendChild(k);

  const tabs=['Approvals','Manage Controls','Appointments','Events','Notifications','FAQs','Requests','Export'];
  const bar=el('div',{class:'tabbar'}); const panel=el('div',{}); root.append(bar,panel);
  let active='Manage Controls'; tabs.forEach(t=> bar.appendChild(el('div',{class:'tab'+(t===active?' active':''),onclick:()=>{active=t; draw();}},t)));
  DB.subscribe(()=>{ paint(); if(document.body.contains(panel)) draw(); });

  function draw(){ [...bar.children].forEach(ch=> ch.classList.toggle('active', ch.textContent===active)); panel.innerHTML='';
    if(active==='Approvals') approvals();
    else if(active==='Manage Controls') manage();
    else if(active==='Appointments') appointments();
    else if(active==='Events') events();
    else if(active==='Notifications') notes();
    else if(active==='FAQs') faqs();
    else if(active==='Requests') requests();
    else if(active==='Export') exporter();
  } draw();

  function approvals(){
    const b=el('div',{class:'glass tile span-12'});
    b.append(el('h2',{},'Pending Approvals'));
    const wrap=el('div'); b.appendChild(wrap); panel.appendChild(b);

    function preview(x){
      const content=el('div',{});
      content.append(el('h2',{},'KYC Preview — '+x.id));
      const v=el('video',{controls:true,playsinline:true,style:'width:100%;max-height:70vh;background:#000'}); if(x.kyc?.videoUrl){
        const type = (x.kyc.videoMime) ? x.kyc.videoMime :
                     (x.kyc.videoUrl.startsWith('data:video/mp4')) ? 'video/mp4' :
                     (x.kyc.videoUrl.startsWith('data:video/webm')) ? 'video/webm' : '';
        const src = el('source',{src:x.kyc.videoUrl});
        if(type) src.type = type;
        v.append(src);
      } content.append(v); content.append(el('p',{style:'font-size:12px;opacity:.75;margin-top:6px'},'Tip: If the video does not play, open this page in Chrome.'))
      const act=row(el('button',{class:'btn',onclick:()=>{approve(x); m.close();}},'Approve'), el('button',{class:'btn ghost',onclick:()=>m.close()},'Close'));
      content.append(act);
      const m=modal(content); v.play().catch(()=>{});
    }
    function approve(x){
      const email=prompt('Temp email', `${x.role}.${x.id}@efff.club`); if(!email) return;
      const pass=prompt('Temp password', 'pass'+x.id.slice(-4)); if(!pass) return;
      DB.approveAccount(x.role,x.id,email,pass, session.name||'admin'); toast('Approved '+x.id); drawRows();
    }
    function drawRows(){
      const pending=[...DB.data.users,...DB.data.doctors,...DB.data.organizers].filter(x=>!x.approved);
      const rows=pending.map(x=>[x.id,x.role,x.name||'-',x.city||'-',x.kyc?.status||'pending', row(el('button',{class:'btn ghost min',onclick:()=>preview(x)},'Preview'), el('button',{class:'btn min',onclick:()=>approve(x)},'Approve')) ]);
      wrap.innerHTML=''; wrap.append(rows.length? table(['ID','Role','Name','City','KYC',''],rows): notice('No pending approvals.'));
    }
    drawRows();
  }

  function manage(){
    const grid=el('div',{class:'grid'}); panel.appendChild(grid);
    grid.appendChild(tile('Manage Users', entityPanel('users','User'), 'span-12'));
    grid.appendChild(tile('Manage Doctors', entityPanel('doctors','Doctor'), 'span-12'));
    grid.appendChild(tile('Manage Organizers', entityPanel('organizers','Organizer'), 'span-12'));
  }

  function entityPanel(entity, label){
    const wrap=el('div',{});
    const search=el('input',{class:'input',placeholder:'Search by ID/Name/City'});
    const add=el('button',{class:'btn min'},'Add '+label);
    const tbl=el('div'); const tiles=el('div',{class:'grid'});
    wrap.append(row(search,add), tbl, tiles);

    add.onclick=()=> edit({}, true);
    search.addEventListener('input', drawTable);

    function edit(rec, isNew){
      const flds = FIELDS[entity.slice(0,-1)] || [];
      const content=el('div',{}); content.append(el('h2',{},(isNew?'Add ':'Edit ')+label));
      const inputs={}; flds.forEach(k=>{ const inp=el('input',{class:'input',value:rec[k]??'',placeholder:k}); inputs[k]=inp; content.append(field(k,inp)); });
      const save=el('button',{class:'btn',onclick:()=>{ const next={...rec}; for(const k in inputs){ next[k]=inputs[k].value; } next.role=entity.slice(0,-1); DB.upsert(entity,next, session.name||'admin'); toast('Saved '+(next.id||'')); m.close(); drawTable(); }},'Save');
      const del=rec.id? el('button',{class:'btn ghost',onclick:()=>{ if(confirm('Delete '+rec.id+'?')){ DB.remove(entity,rec.id, session.name||'admin'); m.close(); drawTable(); } }},'Delete') : null;
      const actions=del? row(save,del): row(save);
      content.append(actions);
      const m=modal(content);
    }

    function drawTable(){
      const list=DB.list(entity);
      const q=(search.value||'').toLowerCase();
      const filtered=list.filter(x=> !q || (x.id||'').toLowerCase().includes(q) || (x.name||'').toLowerCase().includes(q) || (x.city||'').toLowerCase().includes(q));
      const rows=filtered.map(x=>[x.id,x.name||'-',x.city||'-',x.email||'-', row(el('button',{class:'btn ghost min',onclick:()=>edit(x,false)},'Edit')) ]);
      tbl.innerHTML=''; tbl.appendChild(rows.length? table(['ID','Name','City','Email',''],rows): notice('No records yet. Use Add to create one.'));
      tiles.innerHTML=''; filtered.forEach(x=>{ const ul=el('ul',{class:'clean'}); const base=['id','role']; const flds = FIELDS[entity.slice(0,-1)]||[]; [...new Set(base.concat(flds))].forEach(k=>{ if(k==='password') return; ul.appendChild(el('li',{},`${k}: ${x[k]??'-'}`)); }); tiles.appendChild(tile((x.name||x.id), ul, 'span-6')); });
    }
    drawTable();
    return wrap;
  }

  function appointments(){
    const box=el('div',{class:'glass tile span-12'}); box.append(el('h2',{},'Appointments'));
    const memberSel=el('select',{class:'select'}, DB.data.users.map(u=> el('option',{value:u.id},u.name||u.id)));
    const docSel=el('select',{class:'select'}, DB.data.doctors.map(d=> el('option',{value:d.id},d.name||d.id)));
    const date=el('input',{class:'input',type:'datetime-local'});
    const mode=el('select',{class:'select'}, ['clinic','video'].map(x=> el('option',{value:x},x)));
    const notes=el('input',{class:'input',placeholder:'Notes'});
    const add=el('button',{class:'btn min'},'Create');
    const tbl=el('div');
    add.onclick=()=>{ if(!memberSel.value||!docSel.value||!date.value) return alert('Fill fields'); DB.scheduleAppointment(memberSel.value,docSel.value,date.value,mode.value,notes.value, session.name||'admin'); draw(); };
    function draw(){ const rows=DB.data.appointments.map(a=>[a.id,a.memberId,a.doctorId,a.date,a.mode,a.status,a.notes||'-',
      row(...['pending','accepted','rejected','completed'].map(s=> el('button',{class:'btn min',onclick:()=>{a.status=s; a.updatedAt=new Date().toISOString(); DB.persist(); draw();}},s)))
    ]); tbl.innerHTML=''; tbl.appendChild(table(['ID','User','Doctor','Date','Mode','Status','Notes','Set Status'],rows)); }
    box.append(row(memberSel,docSel,date,mode), row(notes,add), tbl); panel.appendChild(box); draw();
  }

  function events(){
    const box=el('div',{class:'glass tile span-12'}); box.append(el('h2',{},'Events'));
    const t=el('input',{class:'input',placeholder:'Title'});
    const city=el('input',{class:'input',placeholder:'City'});
    const venue=el('input',{class:'input',placeholder:'Venue'});
    const date=el('input',{class:'input',type:'date'});
    const st=el('input',{class:'input',type:'time'});
    const et=el('input',{class:'input',type:'time'});
    const tags=el('input',{class:'input',placeholder:'tags (comma separated)'});
    const add=el('button',{class:'btn min'},'Add');
    const tbl=el('div');
    add.onclick=()=>{ if(!t.value||!date.value) return; DB.upsert('events',{title:t.value,city:city.value,venue:venue.value,date:date.value,startTime:st.value,endTime:et.value,tags:tags.value}, session.name||'admin'); draw(); };
    function draw(){ const rows=DB.data.events.map(e=>[e.id,e.title,e.city||'-',e.venue||'-',e.date,(e.startTime||'')+'-'+(e.endTime||''), e.tags||'-', el('button',{class:'btn min',onclick:()=>{DB.remove('events',e.id, session.name||'admin'); draw();}},'Delete')]); tbl.innerHTML=''; tbl.appendChild(table(['ID','Title','City','Venue','Date','Time','Tags',''],rows)); }
    box.append(row(t,city,venue), row(date,st,et,tags,add), tbl); panel.appendChild(box); draw();
  }

  function notes(){
    const box=el('div',{class:'glass tile span-12'}); box.append(el('h2',{},'Notifications'));
    const a=el('select',{class:'select'}, ['all','doctors','users','organizers'].map(x=> el('option',{value:x},x)));
    const msg=el('input',{class:'input',placeholder:'Message'}); const pr=el('select',{class:'select'},['normal','high'].map(x=> el('option',{value:x},x))); const send=el('button',{class:'btn min'},'Send');
    const tbl=el('div');
    send.onclick=()=>{ if(!msg.value) return; DB.data.notifications.unshift({id:DB._id('N'),audience:a.value,message:msg.value,priority:pr.value,created:new Date().toISOString()}); DB.persist(); toast('Notification sent'); draw(); };
    function draw(){ const rows=DB.data.notifications.map(n=>[n.id,n.audience,n.priority,n.message,new Date(n.created).toLocaleString()]); tbl.innerHTML=''; tbl.appendChild(table(['ID','Audience','Priority','Message','Created'],rows)); }
    box.append(row(a,pr), row(msg,send), tbl); panel.appendChild(box); draw();
  }

  function faqs(){
    const box=el('div',{class:'glass tile span-12'}); box.append(el('h2',{},'FAQs / Knowledge Base'));
    const cat=el('input',{class:'input',placeholder:'Category'}); const q=el('input',{class:'input',placeholder:'Question'}); const a=el('input',{class:'input',placeholder:'Answer'}); const tags=el('input',{class:'input',placeholder:'tags, comma separated'}); const add=el('button',{class:'btn min'},'Add');
    const tbl=el('div');
    add.onclick=()=>{ if(!q.value||!a.value) return; DB.upsert('faqs',{category:cat.value,q:q.value,a:a.value,tags:tags.value}, session.name||'admin'); draw(); };
    function draw(){ const rows=(DB.data.faqs||[]).map(f=>[f.id,f.category||'-',f.q,f.a,f.tags||'-', el('button',{class:'btn min',onclick:()=>{DB.remove('faqs',f.id, session.name||'admin'); draw();}},'Delete')]); tbl.innerHTML=''; tbl.appendChild(table(['ID','Category','Question','Answer','Tags',''],rows)); }
    box.append(row(cat,q,a,tags,add), tbl); panel.appendChild(box); draw();
  }

  function requests(){
    const box=el('div',{class:'glass tile span-12'}); box.append(el('h2',{},'Service Requests'));
    const role=el('select',{class:'select'}, ['all','doctor','user','organizer'].map(x=> el('option',{value:x},x)));
    const status=el('select',{class:'select'}, ['all','open','in-progress','done','rejected'].map(x=> el('option',{value:x},x)));
    const tbl=el('div');
    function draw(){ const filtered=DB.data.requests.filter(r=> (role.value==='all'||r.fromRole===role.value) && (status.value==='all'||r.status===status.value));
      const rows=filtered.map(r=>[r.id, r.fromRole+'/'+r.fromId, r.category, r.details, r.status, new Date(r.created).toLocaleString(),
        row(...['open','in-progress','done','rejected'].map(s=> el('button',{class:'btn min',onclick:()=>{r.status=s; r.updatedAt=new Date().toISOString(); DB.persist(); draw();}}, s)) )
      ]);
      tbl.innerHTML=''; tbl.appendChild(rows.length? table(['ID','From','Category','Details','Status','Created','Set'], rows): notice('No requests.'));
    }
    role.addEventListener('change',draw); status.addEventListener('change',draw);
    box.append(row(role,status), tbl); panel.appendChild(box); draw();
  }

  function exporter(){
    const box=el('div',{class:'glass tile span-12'}); box.append(el('h2',{},'Backup / Export'));
    const exp=el('button',{class:'btn'},'Download JSON backup');
    exp.onclick=()=>{ const blob=new Blob([JSON.stringify(DB.data,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='efffclub-backup.json'; a.click(); };
    box.append(exp, el('div',{class:'notice'},'Import can be added later if you want CSV/JSON upload.')); panel.appendChild(box);
  }
}
