import { DB } from './db.js';
import { renderAdmin } from './components/admin.js';
import { renderDoctor } from './components/doctor.js';
import { renderUser } from './components/user.js';
import { renderOrganizer } from './components/organizer.js';
import { el } from './components/ui.js';

const app=document.getElementById('app'); document.getElementById('year').textContent=new Date().getFullYear();
const themeBtn=document.getElementById('themeBtn'); themeBtn?.addEventListener('click', ()=> document.body.classList.toggle('theme-light'));
DB.init();
let session=JSON.parse(sessionStorage.getItem('efffclub-session')||'null');
DB.subscribe(()=>{ if(session) router(); });
function saveSession(s){session=s; sessionStorage.setItem('efffclub-session', JSON.stringify(s||null)); document.getElementById('roleBadge').textContent = s? (s.role+' • '+(s.id||'')) : '';}
saveSession(session);
document.getElementById('logoutBtn').onclick=()=>{ saveSession(null); router(); };

async function router(){ 
  app.innerHTML=''; 
  if(!session) return renderAuth();
  const fields = await fetch('./js/role_fields.json').then(r=>r.json());
  if(session.role==='admin'){ renderAdmin(app, DB, fields, session); }
  else if(session.role==='doctor'){ renderDoctor(app, DB, session); }
  else if(session.role==='user'){ renderUser(app, DB, session); }
  else if(session.role==='organizer'){ renderOrganizer(app, DB, session); }
}

function renderAuth(){
  document.getElementById('crum').textContent = '';
  const card=el('div',{class:'glass login-card'});
  const togg=el('div',{class:'toggle'}); const b1=el('button',{class:'active'},'Login'); const b2=el('button',{},'Sign up'); togg.append(b1,b2);
  const area=el('div',{});
  card.append(el('div',{style:'display:flex;align-items:center;gap:10px;justify-content:center;margin-bottom:8px'},[el('img',{src:'./assets/logo.svg',style:'width:140px;height:26px'})]), togg, area);
  app.appendChild(card);

  function showLogin(){
    b1.classList.add('active'); b2.classList.remove('active'); area.innerHTML='';
    const role=sel(['admin','doctor','user','organizer']);
    const email=inp('text'); const pass=inp('password');
    area.append(el('h1',{},'Login'), label('Role'), role, label('Email/ID'), email, label('Password'), pass, el('div',{style:'margin-top:8px'}, el('button',{class:'btn',onclick:()=>{
      const r=role.value; const u=DB.login(r,email.value.trim(),pass.value.trim()); if(!u){alert('Invalid credentials or not approved.'); return;} saveSession(u); router();
    }},'Login')));
  }
  function showSignup(){
    b2.classList.add('active'); b1.classList.remove('active'); area.innerHTML='';
    const role=sel(['doctor','user','organizer']);
    const name=inp('text'); const phone=inp('text'); const city=inp('text'); const bio=inp('text'); const spec=inp('text');
    const kyc=inp('file'); kyc.accept='video/*';
    let kycUrl='';
    const preview=el('video',{controls:true,style:'width:100%;display:none;background:#000'});
    kyc.addEventListener('change', ()=>{ const f=kyc.files?.[0]; if(f){ kycUrl=URL.createObjectURL(f); preview.src=kycUrl; preview.style.display='block'; }});
    area.append(el('h1',{},'Sign up'), label('Role'), role, label('Full name'), name, label('Phone'), phone, label('City'), city, label('Short bio'), bio, label('Specialization (if doctor)'), spec, label('KYC video (optional)'), kyc, preview, el('div',{style:'margin-top:8px'}, el('button',{class:'btn',onclick:()=>{
      const rec=DB.signup(role.value,{name:name.value,phone:phone.value,city:city.value,bio:bio.value,specialization:spec.value,videoUrl:kycUrl}); alert('Submitted. Your ID is '+rec.id+'. Await admin approval (admin will set your temp email & password).'); showLogin();
    }},'Submit for approval')));
  }
  b1.onclick=showLogin; b2.onclick=showSignup; showLogin();

  function label(t){const d=document.createElement('div'); d.style="font-size:12px;color:#a8b4c7;margin:6px 0 4px"; d.textContent=t; return d;}
  function inp(type){const i=document.createElement('input'); i.className='input'; i.type=type; return i;}
  function sel(opts){const s=document.createElement('select'); s.className='select'; opts.forEach(o=>{const op=document.createElement('option'); op.value=o; op.textContent=o; s.appendChild(op);}); return s;}
}

router();
