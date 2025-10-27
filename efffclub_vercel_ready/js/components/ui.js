export function el(t,a={},c){
  const n=document.createElement(t);
  if(a&&typeof a==='object'){
    for(const k in a){
      if(k==='class') n.className=a[k];
      else if(k==='onclick') n.addEventListener('click',a[k]);
      else if(k==='style') n.setAttribute('style',a[k]);
      else n.setAttribute(k,a[k]);
    }
  }
  if(Array.isArray(c)) c.forEach(x=>append(n,x));
  else if(c!==undefined&&c!==null) append(n,c);
  return n;
}
function append(p,c){ if(c instanceof Node){ p.appendChild(c); } else { p.appendChild(document.createTextNode(String(c))); } }
export function table(h,rows){
  const t=el('table',{class:'table'});
  const thead=el('thead'); const tr=el('tr'); h.forEach(x=> tr.appendChild(el('th',{},x))); thead.appendChild(tr); t.appendChild(thead);
  const tb=el('tbody');
  rows.forEach(r=>{const row=el('tr'); r.forEach(c=>{const td=el('td',{}); if(c instanceof Node){ td.appendChild(c) } else { td.textContent=String(c) } row.appendChild(td) }); tb.appendChild(row);});
  t.appendChild(tb); return t;
}
export function tile(title, body, span='span-6'){ return el('div',{class:'tile '+span},[ el('div',{class:'title'},title), body ]); }
export function notice(msg){return el('div',{class:'notice'},msg);}
export function modal(content){
  const o=el('div',{class:'modal'}); const card=el('div',{class:'modal-card'}); card.appendChild(content); o.appendChild(card); document.getElementById('modalRoot').appendChild(o); return {close:()=>o.remove()};
}
export function toast(msg){ const t=el('div',{class:'notice'},msg); t.style.position='fixed'; t.style.right='16px'; t.style.bottom='80px'; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }
export function field(label, inputEl){ const w=el('div',{}); w.appendChild(el('div',{style:'font-size:12px;color:#a8b4c7;margin:6px 0 4px'},label)); w.appendChild(inputEl); return w; }
export function row(...items){ const r=el('div',{class:'row'}); items.forEach(i=> r.appendChild(i)); return r; }
