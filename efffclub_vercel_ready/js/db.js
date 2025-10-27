export const DB = {
  key:'efffclub-vB-plus-final',
  data:{
    admins:[{id:'A1001',email:'admin',password:'12345',name:'Super Admin',role:'admin',approved:true}],
    users:[], doctors:[], organizers:[],
    appointments:[], events:[], notifications:[], faqs:[], requests:[],
    audit:[]
  },
  bc:new BroadcastChannel('efff-rt'),
  init(){ const raw=localStorage.getItem(this.key); if(raw){ try{ this.data=JSON.parse(raw) }catch(e){} }
    window.addEventListener('storage',e=>{ if(e.key===this.key){ this.data=JSON.parse(e.newValue); this.emit(); } });
    this.emit();
  },
  subscribe(fn){ this._sub=fn },
  emit(){ this.bc.postMessage({type:'sync',data:this.data}); if(this._sub) this._sub(this.data); },
  persist(){ localStorage.setItem(this.key, JSON.stringify(this.data)); this.emit(); },
  _id(p){ return p + Math.floor(1000+Math.random()*9000) },
  list(entity){ return [...this.data[entity]] },
  byId(entity,id){ return (this.data[entity]||[]).find(x=>x.id===id) },
  upsert(entity,obj, actor='system'){ if(!obj.id) obj.id=this._id(entity[0].toUpperCase());
    const a=this.data[entity]; const i=a.findIndex(x=>x.id===obj.id); const before=i>=0?{...a[i]}:null;
    if(i>=0) a[i]={...a[i],...obj}; else a.unshift(obj);
    this.audit(actor, entity, obj.id, before, obj); this.persist(); return obj; },
  remove(entity,id, actor='system'){ const a=this.data[entity]; const i=a.findIndex(x=>x.id===id); if(i>=0){ const before={...a[i]}; a.splice(i,1); this.audit(actor, entity, id, before, null); this.persist(); } },
  audit(who, entity, id, before, after){ this.data.audit.unshift({id:this._id('T'), who, entity, entityId:id, before, after, at:new Date().toISOString()}); },
  approveAccount(role,id,tempEmail,tempPass, actor='admin'){
    const e = role==='doctor'?'doctors': role==='organizer'?'organizers':'users';
    const o=this.byId(e,id); if(!o) return; o.approved=true; o.email=tempEmail; o.password=tempPass; this.audit(actor,'approval',id,null,{email:tempEmail}); this.persist();
  },
  signup(role,payload){ const e = role==='doctor'?'doctors': role==='organizer'?'organizers':'users';
    const id=this._id(role==='doctor'?'D': role==='organizer'?'O':'U');
    const r={id,role,approved:false,kyc:{videoUrl:payload.videoUrl||'',status:payload.videoUrl?'submitted':'pending'},...payload};
    this.data[e].push(r); this.persist(); return r; },
  login(role,email,pass){
    if(role==='admin'){ const ok=this.data.admins.find(a=>a.email===email&&a.password===pass); return ok?{...ok}:null; }
    const e=role==='doctor'?'doctors': role==='organizer'?'organizers':'users';
    const u=this.data[e].find(u=>u.email===email && u.password===pass);
    return (u && u.approved)? {...u}: null; },
  scheduleAppointment(memberId,doctorId,date,mode,notes, actor='admin'){
    const ap={id:this._id('A'),memberId,doctorId,date,mode:mode||'clinic',duration:30,status:'pending',notes:notes||'',createdAt:new Date().toISOString()};
    this.data.appointments.push(ap); this.audit(actor,'appointments',ap.id,null,ap); this.persist(); return ap; },
  raiseRequest(fromRole, fromId, category, details, actor='role'){
    const r={id:this._id('R'), fromRole, fromId, category, details, status:'open', created:new Date().toISOString(), assignedTo:'', updatedAt:''};
    this.data.requests.unshift(r); this.audit(actor,'requests',r.id,null,r); this.persist(); return r; }
};