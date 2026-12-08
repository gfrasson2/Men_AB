/* Shared engine for all lessons. Each lesson page sets window.LESSON = 'l13' etc. before loading this file. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const norm=s=>(s||'').toLowerCase().replace(/[„“"'‚‘’.,!?:;()–-]/g,' ').replace(/\s+/g,' ').trim();
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const P=()=>(window.LESSON||'app')+':';
const store={get:k=>{try{return JSON.parse(localStorage.getItem(P()+k))}catch(e){return null}},set:(k,v)=>localStorage.setItem(P()+k,JSON.stringify(v)),del:k=>localStorage.removeItem(P()+k)};
function persist(inp,key){const v=store.get(key);if(v!=null)inp.value=v;inp.addEventListener('input',()=>store.set(key,inp.value))}
let voices=[];function loadV(){voices=speechSynthesis.getVoices()}if('speechSynthesis'in window){loadV();speechSynthesis.onvoiceschanged=loadV}
function speak(t,rate=.9){if(!('speechSynthesis'in window))return alert('Sprachausgabe wird nicht unterstützt.');speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=rate;const v=voices.find(v=>v.lang&&v.lang.startsWith('de'));if(v)u.voice=v;speechSynthesis.speak(u)}
function mark(e,ok){e.classList.remove('ok','bad');if(ok!==null)e.classList.add(ok?'ok':'bad')}
function toast(t){const d=el('div','toast',t);document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}

function card(secId,o){
  const c=el('div','ex');
  c.innerHTML=`<div class="side">${o.kb?`<span class="kb">${o.kb}</span>`:''}<span class="lab">${o.lab||''}</span></div>
  <h3>${o.n?`<span class="n">${o.n}</span>`:''}<span>${o.title}</span></h3>`;
  const body=el('div');c.appendChild(body);
  $('#'+secId).appendChild(c);
  return {c,body};
}
function buttons(c,api,opts={}){
  const b=el('div','btns');
  if(api.check){const x=el('button','main','Prüfen');x.onclick=()=>{const r=api.check();res.textContent=r?`${r[0]} / ${r[1]} richtig`:'';if(opts.onScore)opts.onScore(r)};b.appendChild(x)}
  if(api.solve!==false){const s=el('button','','Lösung');s.onclick=()=>{c.classList.toggle('showsol');api.solve&&api.solve()};b.appendChild(s)}
  if(api.reset){const r=el('button','','Zurücksetzen');r.onclick=()=>{c.classList.remove('showsol');api.reset();res.textContent=''};b.appendChild(r)}
  const res=el('span','res');b.appendChild(res);c.appendChild(b);
}

/* ---------- free writing of sentences ---------- */
function writeEx(sec,o){
  const {c,body}=card(sec,o);const inputs=[];
  o.items.forEach((it,i)=>{
    const row=el('div','item');row.appendChild(el('span','l',it.l));
    const b=el('div','b');b.innerHTML=`<div>${it.p}</div>${it.cue?`<div class="cue">${it.cue}</div>`:''}`;
    if(it.ex){b.appendChild(el('div','hand',it.ex))}
    else{
      const group=[];
      (it.pre||Array(it.lines||1).fill('')).forEach((pre,j)=>{
        const w=el('div');w.style.display='flex';w.style.gap='4px';w.style.alignItems='baseline';
        if(pre)w.appendChild(el('span','',pre));
        const inp=el('input','t');inp.autocapitalize='sentences';persist(inp,`${o.id}-${i}-${j}`);w.appendChild(inp);b.appendChild(w);group.push(inp)});
      b.appendChild(el('div','sol','✓ '+it.a[0]));
      inputs.push({group,it,pre:it.pre||[]});
    }
    row.appendChild(b);body.appendChild(row);
  });
  const api={check(){let ok=0;inputs.forEach(({group,it,pre})=>{const v=norm(group.map((g,j)=>(pre[j]||'')+' '+g.value).join(' '));const good=it.a.some(a=>norm(a)===v);group.forEach(g=>mark(g,good));if(good)ok++});return[ok,inputs.length]}};
  api.reset=()=>{inputs.forEach(({group})=>group.forEach(g=>{g.value='';mark(g,null)}));Object.keys(localStorage).filter(k=>k.startsWith(P()+o.id+'-')).forEach(k=>localStorage.removeItem(k))};
  buttons(c,api);
}

/* ---------- word bank -> slots ---------- */
function bankEx(sec,o,onScore){
  const {c,body}=card(sec,o);
  if(o.note)body.appendChild(el('div','',o.note));
  const bank=el('div','bank');body.appendChild(bank);
  const story=el('div','story');body.appendChild(story);
  const slots=[];let active=null;
  story.innerHTML=o.text.replace(/\[\[(\w+):([^\]]+)\]\]/g,(m,l,a)=>{const ex=a.endsWith('*');a=a.replace('*','');slots.push({l,a,ex});return `<span class="slot${ex?' hand':''}" data-i="${slots.length-1}">${ex?a:'&nbsp;'}</span>`+(o.noL?'':` (${l})`)});
  const chips=o.words.map(w=>{const ch=el('span','chip'+(slots.some(s=>s.ex&&norm(s.a)===norm(w))?' ex':''),w);bank.appendChild(ch);return ch});
  const sEls=$$('.slot',story);
  sEls.forEach((s,i)=>{if(slots[i].ex)return;s.onclick=()=>{if(s.dataset.v){const ch=chips[+s.dataset.c];ch.classList.remove('used');s.dataset.v='';s.innerHTML='&nbsp;';mark(s,null)}sEls.forEach(x=>x.classList.remove('act'));s.classList.add('act');active=s}});
  chips.forEach((ch,ci)=>ch.onclick=()=>{if(ch.classList.contains('used')||ch.classList.contains('ex'))return;let t=active&&!active.dataset.v?active:sEls.find((s,i)=>!slots[i].ex&&!s.dataset.v);if(!t)return;t.dataset.v=ch.textContent;t.dataset.c=ci;t.textContent=ch.textContent;ch.classList.add('used');t.classList.remove('act');active=sEls.find((s,i)=>!slots[i].ex&&!s.dataset.v);if(active)active.classList.add('act')});
  const api={check(){let ok=0,n=0;sEls.forEach((s,i)=>{if(slots[i].ex)return;n++;const g=norm(s.dataset.v)===norm(slots[i].a);if(g){ok++;s.textContent=slots[i].a}mark(s,g)});return[ok,n]},
    solve(){if(c.classList.contains('showsol')){sEls.forEach((s,i)=>{if(!slots[i].ex&&!s.dataset.v){s.innerHTML=`<span style="color:var(--ok)">${slots[i].a}</span>`}})}else api.reset()},
    reset(){sEls.forEach((s,i)=>{if(slots[i].ex)return;s.dataset.v='';s.innerHTML='&nbsp;';mark(s,null)});chips.forEach(ch=>ch.classList.remove('used'));active=null}};
  buttons(c,api,{onScore});
  if(o.points)c.insertBefore(el('div','points',`_ / ${o.points} Punkte`),$('.btns',c));
}

/* ---------- typed gaps in running text: [[ans]] or [[pre|ans]], * = example, § = alternatives ---------- */
function gapEx(sec,o,onScore){
  const {c,body}=card(sec,o);
  if(o.bank)body.appendChild(el('div','bank',o.bank));
  const t=el('div',o.box?'adbox':'story');
  t.innerHTML=o.text.replace(/\[\[([^\]|]*\|)?([^\]]+)\]\]/g,(m,pre,a)=>{pre=pre?pre.slice(0,-1):'';const ex=a.endsWith('*');a=a.replace('*','');const first=a.split('§')[0];
    if(ex)return `${pre}<span class="hand" style="border-bottom:1px solid #999">${first}</span>`;
    return `${pre}<input class="gap" data-a="${a}" autocapitalize="off" autocomplete="off" spellcheck="false" style="width:${Math.max(2.2,first.length*.62+1)}em">`});
  body.appendChild(t);
  const gaps=$$('input.gap',t);gaps.forEach((g,i)=>persist(g,`${o.id}-${i}`));
  const api={check(){let ok=0;gaps.forEach(g=>{const good=g.dataset.a.split('§').some(a=>g.value.trim().toLowerCase()===a.toLowerCase());mark(g,good);if(good)ok++});return[ok,gaps.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();gaps.forEach(g=>{g.value=g.dataset.a.split('§')[0];mark(g,null)})},
    reset(){gaps.forEach((g,i)=>{g.value='';mark(g,null);store.del(`${o.id}-${i}`)})}};
  buttons(c,api,{onScore});
  if(o.points)c.insertBefore(el('div','points',`_ / ${o.points} Punkte`),$('.btns',c));
}

/* ---------- mark phrase + rule (wegen) ---------- */
function markEx(sec,o){
  const {c,body}=card(sec,o);const sets=[];
  o.items.forEach((it,i)=>{
    const row=el('div','item');row.appendChild(el('span','l',it.l));const b=el('div','b');
    const toks=it.s.split(' ');const tgt=it.t.split(' ');let start=toks.findIndex((t,k)=>tgt.every((x,j)=>(toks[k+j]||'').replace(/[.,]/g,'')===x));
    const target=new Set(tgt.map((_,j)=>start+j));const spans=[];
    toks.forEach((t,k)=>{const s=el('span','tok',t);if(it.ex&&target.has(k))s.classList.add('m');else if(!it.ex)s.onclick=()=>s.classList.toggle('m');b.appendChild(s);b.appendChild(document.createTextNode(' '));spans.push(s)});
    row.appendChild(b);body.appendChild(row);if(!it.ex)sets.push({spans,target,b});
  });
  const rule=el('div','rule');
  rule.innerHTML=`<div>Die Präposition <i>wegen</i> steht zusammen mit</div>
  <div style="margin:4px 0 10px">${['Akkusativ.','Dativ.','Genitiv.'].map((x,i)=>`<label class="opt"><input type="radio" name="${o.id}r" value="${i}">${x}</label>`).join('')}</div>
  <div style="display:flex;gap:8px"><span class="gh" style="writing-mode:vertical-rl;transform:rotate(180deg)">GRAMMATIK</span><div>`+
  o.table.map((r,i)=>`<div style="margin:3px 0"><span style="display:inline-block;width:60px">${i==0?'wegen':''}</span><span class="dot" style="background:${r.c}"></span>${r.ex?`<span class="hand" style="display:inline-block;width:70px;border-bottom:1px solid #999">${r.art}</span> ${r.noun}<span class="hand">${r.end}</span>`:`<input class="gap" style="width:70px" data-a="${r.art}"> ${r.noun}<input class="gap" style="width:34px" data-a="${r.end}">`}</div>`).join('')+`</div></div>`;
  body.appendChild(rule);
  const api={check(){let ok=0,n=0;sets.forEach(({spans,target})=>{n++;const sel=new Set(spans.map((s,k)=>s.classList.contains('m')?k:-1).filter(k=>k>=0));const g=sel.size===target.size&&[...target].every(k=>sel.has(k));spans.forEach((s,k)=>{s.style.outline=target.has(k)||sel.has(k)?`2px solid ${g?'var(--ok)':'var(--bad)'}`:''});if(g)ok++});
      const r=$(`input[name=${o.id}r]:checked`,c);n++;if(r&&r.value=='2')ok++;$$(`label.opt`,rule).forEach((l,i)=>l.style.color=i==2?'var(--ok)':(r&&r.value==i?'var(--bad)':''));
      $$('input.gap',rule).forEach(g=>{n++;const a=g.dataset.a;const v=g.value.trim();const good=a==='/'?['','/','-','–'].includes(v):v.toLowerCase()===a.toLowerCase();mark(g,good);if(good)ok++});return[ok,n]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();sets.forEach(({spans,target})=>spans.forEach((s,k)=>s.classList.toggle('m',target.has(k))));$$('input.gap',rule).forEach(g=>g.value=g.dataset.a);$$(`input[name=${o.id}r]`,c)[2].checked=true},
    reset(){sets.forEach(({spans})=>spans.forEach(s=>{s.classList.remove('m');s.style.outline=''}));$$('input.gap',rule).forEach(g=>{g.value='';mark(g,null)});$$(`input[name=${o.id}r]`,c).forEach(r=>r.checked=false);$$('label.opt',rule).forEach(l=>l.style.color='')}};
  buttons(c,api);
}

/* ---------- choose one of two inline: [[l:x/y:correctIndex]] ---------- */
function chooseEx(sec,o,onScore){
  const {c,body}=card(sec,o);const p=el('div','choose story');const groups=[];
  p.innerHTML=o.text.replace(/\[\[(\w):([^\]]+)\]\]/g,(m,l,a)=>{const ex=a.endsWith('*');a=a.replace('*','');const [opts,ci]=a.split(':');const os=opts.split('/');groups.push({ci:+ci,ex});const gi=groups.length-1;
    return os.map((x,k)=>`<span data-g="${gi}" data-k="${k}" class="${ex&&k==ci?'sel':''}">${x}</span>`).join(' / ')+(o.noL?'':` (${l})`)});
  body.appendChild(p);
  $$('span[data-g]',p).forEach(s=>{const g=groups[s.dataset.g];if(g.ex)return;s.onclick=()=>{$$(`span[data-g="${s.dataset.g}"]`,p).forEach(x=>{x.classList.remove('sel');x.style.color=''});s.classList.add('sel')}});
  const api={check(){let ok=0,n=0;groups.forEach((g,gi)=>{if(g.ex)return;n++;$$(`span[data-g="${gi}"]`,p).forEach(x=>{x.style.color='';if(x.classList.contains('sel')){const good=+x.dataset.k===g.ci;x.style.color=good?'var(--ok)':'var(--bad)';if(good)ok++}})});return[ok,n]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();groups.forEach((g,gi)=>$$(`span[data-g="${gi}"]`,p).forEach(x=>x.classList.toggle('sel',+x.dataset.k===g.ci)))},
    reset(){groups.forEach((g,gi)=>{if(g.ex)return;$$(`span[data-g="${gi}"]`,p).forEach(x=>{x.classList.remove('sel');x.style.color=''})})}};
  buttons(c,api,{onScore});
  if(o.points)c.insertBefore(el('div','points',`_ / ${o.points} Punkte`),$('.btns',c));
}

/* ---------- riddle ---------- */
function riddleEx(sec,o){
  const {c,body}=card(sec,o);const wrap=el('div','riddle');body.appendChild(wrap);const rows=[];
  o.items.forEach(it=>{const r=el('div','row');r.innerHTML=`<span class="l" style="width:16px;color:var(--mut)">${it.l}</span><span style="flex:1;min-width:220px">${it.c}</span>`;
    const bx=el('span');bx.style.whiteSpace='nowrap';const boxes=[];[...it.w].forEach((ch,k)=>{const i=el('input','box'+(k==it.h?' hl':''));i.maxLength=1;i.oninput=()=>{if(i.value&&boxes[k+1])boxes[k+1].focus();sync()};i.onkeydown=e=>{if(e.key==='Backspace'&&!i.value&&boxes[k-1])boxes[k-1].focus()};boxes.push(i);bx.appendChild(i)});
    r.appendChild(bx);wrap.appendChild(r);rows.push({it,boxes})});
  const sr=el('div','row solrow');sr.innerHTML='<b style="font-family:Arial;font-size:13px">Lösung:</b> ';const sol=[...o.solution].map(()=>{const i=el('input','box');i.readOnly=true;sr.appendChild(i);return i});wrap.appendChild(sr);
  if(o.after)wrap.appendChild(el('div','sol',o.after));
  function sync(){rows.forEach((r,i)=>sol[i].value=r.boxes[r.it.h].value)}
  const api={check(){let ok=0;rows.forEach(r=>{const g=r.boxes.map(b=>b.value).join('').toLowerCase()===r.it.w.toLowerCase();r.boxes.forEach(b=>mark(b,g));if(g)ok++});return[ok,rows.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();rows.forEach(r=>r.boxes.forEach((b,k)=>b.value=r.it.w[k]));sync()},
    reset(){rows.forEach(r=>r.boxes.forEach(b=>{b.value='';mark(b,null)}));sync()}};
  buttons(c,api);
}

/* ---------- dialogue with word starts ---------- */
function prefixEx(sec,o){
  const {c,body}=card(sec,o);const gaps=[];
  o.items.forEach(it=>{const row=el('div','item');row.appendChild(el('span','l',it.l));const b=el('div','b');
    it.lines.forEach(([sp,t])=>{const d=el('div');d.style.margin='3px 0';
      d.innerHTML=`<span style="color:${sp=='■'?'var(--blue)':'#c79a00'}">${sp}</span> `+t.replace(/\[\[([^|\]]*)\|([^\]]+)\]\]/g,(m,pre,rest)=>{const ex=rest.endsWith('*');rest=rest.replace('*','');return ex?`<span class="hand" style="border-bottom:1px solid #999">${pre}${rest}</span>`:`${pre}<input class="gap" data-a="${rest}" style="width:${Math.max(3,rest.length)*0.62+1}em">`});
      b.appendChild(d)});row.appendChild(b);body.appendChild(row)});
  $$('input.gap',body).forEach(g=>gaps.push(g));
  const api={check(){let ok=0;gaps.forEach(g=>{const good=g.value.trim().toLowerCase()===g.dataset.a.toLowerCase();mark(g,good);if(good)ok++});return[ok,gaps.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();gaps.forEach(g=>g.value=g.dataset.a)},
    reset(){gaps.forEach(g=>{g.value='';mark(g,null)})}};
  buttons(c,api);
}

/* ---------- speaking with picture story ---------- */
function speakEx(sec,o){
  const {c,body}=card(sec,o);body.appendChild(el('div','',o.intro));
  const g=el('div','scenes');g.style.marginTop='8px';o.scenes.forEach(s=>g.appendChild(el('div','scene',`<b>${s.l}</b><div class="e">${s.e}</div>${s.t}`)));body.appendChild(g);
  const ta=el('textarea');ta.placeholder='Ihre Notizen: a) … b) …';ta.style.marginTop='10px';persist(ta,o.id+'-notes');body.appendChild(ta);
  const m=el('div','sol',`<b>Beispiel:</b> ${o.model} <br><button class="btn" style="margin-top:6px">🔊 Vorlesen</button>`);body.appendChild(m);$('button',m).onclick=()=>speak(o.model);
  buttons(c,{solve:null,reset(){ta.value='';store.set(o.id+'-notes','')}});
}

/* ---------- pick one option per item (radio list) ---------- */
function pairsEx(sec,o){
  const {c,body}=card(sec,o);const qs=[];
  if(o.intro)body.appendChild(el('div','situ',o.intro));
  o.items.forEach((it,i)=>{const row=el('div','item');row.appendChild(el('span','l',it.l));const b=el('div','b');
    if(it.q)b.appendChild(el('div','',it.q));
    it.o.forEach((x,k)=>{const lb=el('label','mc');lb.innerHTML=`<input type="radio" name="${o.id}${i}" ${it.ex&&k==it.a?'checked':''} ${it.ex?'disabled':''}>${x}`;b.appendChild(lb)});
    row.appendChild(b);body.appendChild(row);if(!it.ex)qs.push({i,it,b})});
  if(o.tipp)body.appendChild(el('div','tipp','<b>TIPP</b>'+o.tipp));
  const api={check(){let ok=0;qs.forEach(({i,it,b})=>{const r=$$(`input[name=${o.id}${i}]`,b);const k=r.findIndex(x=>x.checked);$$('label',b).forEach((l,j)=>l.style.color=j==it.a?'var(--ok)':(j==k?'var(--bad)':''));if(k==it.a)ok++});return[ok,qs.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();qs.forEach(({i,it,b})=>$$(`input[name=${o.id}${i}]`,b)[it.a].checked=true)},
    reset(){qs.forEach(({i,b})=>{$$(`input[name=${o.id}${i}]`,b).forEach(x=>x.checked=false);$$('label',b).forEach(l=>l.style.color='')})}};
  buttons(c,api);
}

/* ---------- dropdown answer per item ---------- */
function selEx(sec,o){
  const {c,body}=card(sec,o);const sels=[];
  if(o.intro)body.appendChild(el('div','',o.intro));
  o.items.forEach((it,i)=>{const row=el('div','item');row.appendChild(el('span','l',it.l));const b=el('div','b',it.p+' ');
    if(it.ex)b.appendChild(el('span','hand',it.a));
    else{const s=el('select','sel-l');s.innerHTML='<option value="">…</option>'+o.opts.map(x=>`<option>${x}</option>`).join('');persist(s,`${o.id}-${i}`);b.appendChild(s);sels.push({s,it})}
    row.appendChild(b);body.appendChild(row)});
  const api={check(){let ok=0;sels.forEach(({s,it})=>{const g=s.value===it.a;mark(s,g);if(g)ok++});return[ok,sels.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();sels.forEach(({s,it})=>{s.value=it.a;mark(s,null)})},
    reset(){sels.forEach(({s},i)=>{s.value='';mark(s,null)});Object.keys(localStorage).filter(k=>k.startsWith(P()+o.id+'-')).forEach(k=>localStorage.removeItem(k))}};
  buttons(c,api);
}

/* ---------- table: given column + answer column + free column ---------- */
function gridEx(sec,o){
  const {c,body}=card(sec,o);const t=el('table','grid');
  t.innerHTML=`<tr>${o.head.map(h=>`<th>${h}</th>`).join('')}</tr>`;const ins=[];
  o.rows.forEach((r,i)=>{const tr=el('tr');const td1=el('td');td1.innerHTML=`<span style="color:var(--mut)">${r.l}</span> `;
    if(r.ex)td1.appendChild(el('span','hand',r.a.split('§')[0]));else{const x=el('input','t');x.style.width='80%';x.dataset.a=r.a;persist(x,`${o.id}-${i}`);td1.appendChild(x);ins.push(x)}
    tr.appendChild(td1);tr.appendChild(el('td','',r.g));const td3=el('td');const f=el('input','t');persist(f,`${o.id}-own-${i}`);td3.appendChild(f);tr.appendChild(td3);t.appendChild(tr)});
  body.appendChild(t);
  const api={check(){let ok=0;ins.forEach(x=>{const g=x.dataset.a.split('§').some(a=>norm(a)===norm(x.value));mark(x,g);if(g)ok++});return[ok,ins.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();ins.forEach(x=>{x.value=x.dataset.a.split('§')[0];mark(x,null)})},
    reset(){ins.forEach(x=>{x.value='';mark(x,null)})}};
  buttons(c,api);
}

/* ---------- free text writing task + copy for Copilot correction ---------- */
const COPILOT_URL='https://m365.cloud.microsoft/chat';
function writeTask(sec,o){
  const {c,body}=card(sec,o);
  body.appendChild(el('div','situ',o.task));
  const ta=el('textarea','mail');ta.placeholder=o.placeholder||'';const saved=store.get(o.id+'-text');ta.value=saved!=null?saved:(o.start||'');
  const cnt=el('div','count');const upd=()=>{const w=ta.value.trim().split(/\s+/).filter(Boolean).length;cnt.textContent=`${w} Wörter`};
  ta.addEventListener('input',()=>{store.set(o.id+'-text',ta.value);upd()});upd();
  body.appendChild(ta);body.appendChild(cnt);
  if(o.check){const cl=el('div','rule');cl.innerHTML='<b style="font:bold 12px Arial">Checkliste</b>'+o.check.map((x,i)=>`<label class="mc"><input type="checkbox" data-i="${i}">${x}</label>`).join('');
    $$('input',cl).forEach(x=>{x.checked=!!store.get(`${o.id}-cl-${x.dataset.i}`);x.onchange=()=>store.set(`${o.id}-cl-${x.dataset.i}`,x.checked)});body.appendChild(cl)}
  const b=el('div','btns');
  const cp=el('button','main','📋 Für Korrektur kopieren');
  cp.onclick=async()=>{const prompt=`Bitte korrigiere meinen deutschen Text (Niveau B1). Aufgabe: ${o.task.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()}\n\nMein Text:\n${ta.value}\n\nBitte: 1) korrigierte Version, 2) Liste der Fehler mit kurzer Erklärung auf Englisch, 3) Bewertung: Erfüllt der Text alle Punkte der Aufgabe? Ist der Ton (formell/halbformell) passend?`;
    try{await navigator.clipboard.writeText(prompt);toast('Kopiert! Jetzt Copilot öffnen und einfügen.')}catch(e){const t=el('textarea');t.value=prompt;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();toast('Kopiert!')}};
  const op=el('a','btn','🤖 Copilot öffnen');op.href=COPILOT_URL;op.target='_blank';op.rel='noopener';op.style.textDecoration='none';op.style.color='inherit';
  const mo=el('button','','Musterlösung');
  b.append(cp,op);if(o.model)b.appendChild(mo);c.appendChild(b);
  if(o.model){const m=el('div','trans',`<b style="font:bold 12px Arial">Eine mögliche Lösung</b><br>${o.model.replace(/\n/g,'<br>')}`);c.appendChild(m);mo.onclick=()=>m.classList.toggle('on')}
  const cor=el('details');cor.style.marginTop='10px';cor.innerHTML='<summary style="font:13px Arial;cursor:pointer">✍️ Korrigierte Version speichern</summary>';
  const ct=el('textarea');ct.placeholder='Korrektur von Copilot hier einfügen …';persist(ct,o.id+'-corr');cor.appendChild(ct);c.appendChild(cor);
}

/* ---------- listening ---------- */
function listenEx(sec,o){
  const {c,body}=card(sec,o);
  const pl=el('div');pl.style.cssText='display:flex;gap:8px;align-items:center;margin-bottom:10px;font:13px Arial';
  pl.innerHTML=`<button class="play">▶</button><span>Hörtext abspielen</span><button class="btn">Langsamer</button><button class="btn">■ Stopp</button>`;
  const bs=$$('button',pl);bs[0].onclick=()=>speak(o.script,.95);bs[1].onclick=()=>speak(o.script,.75);bs[2].onclick=()=>speechSynthesis.cancel();body.appendChild(pl);
  const cols=el('div','cols');body.appendChild(cols);const qs=[];let num=1;
  o.items.forEach((it,i)=>{const d=el('div');d.innerHTML=`<div><span style="color:var(--mut)">${it.l}</span> ${it.q}</div>`;
    it.o.forEach((x,k)=>{const lb=el('label','mc');lb.innerHTML=`<input type="radio" name="${o.id}${i}"><span style="color:var(--mut);font-size:12px">${num++}</span> ${x}`;d.appendChild(lb)});cols.appendChild(d);qs.push({i,it,d})});
  const tr=el('div','trans',`<b style="font:bold 12px Arial">Transkript</b><br>${o.script}`);
  const api={check(){let ok=0;qs.forEach(({i,it,d})=>{const r=$$('input',d);const k=r.findIndex(x=>x.checked);$$('label',d).forEach((l,j)=>l.style.color=j==it.a?'var(--ok)':(j==k?'var(--bad)':''));if(k==it.a)ok++});return[ok,qs.length]},
    solve(){tr.classList.toggle('on',c.classList.contains('showsol'));if(!c.classList.contains('showsol'))return api.reset();qs.forEach(({it,d})=>$$('input',d)[it.a].checked=true)},
    reset(){tr.classList.remove('on');qs.forEach(({d})=>{$$('input',d).forEach(x=>x.checked=false);$$('label',d).forEach(l=>l.style.color='')})}};
  buttons(c,api);c.appendChild(tr);
}

/* ---------- word stress ---------- */
function stressEx(sec,o){
  const {c,body}=card(sec,o);const all=[];
  o.rows.forEach(r=>{const row=el('div','item');row.style.alignItems='center';row.appendChild(el('span','l',r.l));const b=el('div','b');
    r.w.forEach((w,wi)=>{const [art,word,s]=w;const sy=el('span','syl');if(art)sy.appendChild(document.createTextNode(art+' '));const parts=word.split('|');const spans=parts.map((p,k)=>{const x=el('span','s',p);if(r.ex&&k==s)x.classList.add('u');if(!r.ex)x.onclick=()=>{spans.forEach(y=>y.classList.remove('u'));x.classList.add('u')};sy.appendChild(x);return x});
      b.appendChild(sy);if(wi<r.w.length-1)b.appendChild(document.createTextNode('– '));if(!r.ex)all.push({spans,s})});
    const p=el('button','play','🔊');p.onclick=()=>speak(r.w.map(w=>(w[0]?w[0]+' ':'')+w[1].replace(/\|/g,'')).join(' … '),.8);
    row.appendChild(b);row.appendChild(p);body.appendChild(row)});
  if(o.rule)body.appendChild(el('div','sol',o.rule));
  const api={check(){let ok=0;all.forEach(({spans,s})=>{const k=spans.findIndex(x=>x.classList.contains('u'));spans.forEach(x=>x.style.background='');if(k>=0)spans[k].style.background=k==s?'#e5f6ea':'#fde8e8';if(k==s)ok++});return[ok,all.length]},
    solve(){if(!c.classList.contains('showsol'))return api.reset();all.forEach(({spans,s})=>spans.forEach((x,k)=>{x.classList.toggle('u',k==s);x.style.background=''}))},
    reset(){all.forEach(({spans})=>spans.forEach(x=>{x.classList.remove('u');x.style.background=''}))}};
  buttons(c,api);
}

/* ---------- test score table ---------- */
const scores={};
function scoreBox(cfg){ /* cfg: [[name,id,red,yellow,legend],...] */
  const d=el('div','ex');d.innerHTML='<b style="font:bold 14px Arial">Auswertung</b><table class="score"></table>';$('#test').appendChild(d);
  const t=$('table',d);
  window.updScore=()=>{t.innerHTML='<tr>'+cfg.map(x=>`<th>${x[0]}</th>`).join('')+'</tr><tr>'+cfg.map(([n,k,r,y])=>{const s=scores[k];if(s==null)return'<td>—</td>';return `<td>${s<=r?'🔴':s<=y?'🟡':'🟢'} ${s} Punkte</td>`}).join('')+'</tr><tr style="color:#777;font-size:11px">'+cfg.map(x=>`<td>${x[4]}</td>`).join('')+'</tr>'};
  updScore();
}
const sc=k=>r=>{scores[k]=r[0];window.updScore&&updScore()};

/* ---------- vocabulary ---------- */
function vocab(VOC){
 const {c,body}=card('wort',{n:1,title:'Wie heißen die Wörter in Ihrer Sprache? Übersetzen Sie.'});
 const tg=el('div','btns');tg.style.marginTop='0';tg.innerHTML='<button class="main">Liste</button><button>Karteikarten</button><button>Englisch einsetzen</button>';body.appendChild(tg);
 const list=el('div');body.appendChild(list);const fcw=el('div');fcw.style.display='none';body.appendChild(fcw);const all=[];
 VOC.forEach(([h,ws])=>{const g=el('div','vgroup');g.appendChild(el('h4','',h));ws.forEach(([de,en])=>{const r=el('div','vrow');r.innerHTML=`<span class="w">${de}</span>`;const i=el('input','t');i.placeholder='…';persist(i,'voc-'+de);r.appendChild(i);g.appendChild(r);all.push({de,en,i})});list.appendChild(g)});
 const [bL,bF,bE]=$$('button',tg);let idx=0,flip=false,order=[];
 function showFC(){const w=all[order[idx]];fcw.innerHTML=`<div class="fc">${flip?`<div>${w.i.value||w.en}<small>${w.de}</small></div>`:`<div>${w.de}<small>tippen zum Umdrehen · ${idx+1}/${all.length}</small></div>`}</div><div class="btns" style="justify-content:center"><button>◀</button><button class="main">🔊</button><button>▶</button></div>`;
  $('.fc',fcw).onclick=()=>{flip=!flip;showFC()};const [p,s,n]=$$('button',fcw);p.onclick=()=>{idx=(idx-1+all.length)%all.length;flip=false;showFC()};n.onclick=()=>{idx=(idx+1)%all.length;flip=false;showFC()};s.onclick=()=>speak(w.de.split(/[,·(]/)[0])}
 bL.onclick=()=>{list.style.display='';fcw.style.display='none';bL.className='main';bF.className=''};
 bF.onclick=()=>{order=all.map((_,i)=>i).sort(()=>Math.random()-.5);idx=0;flip=false;list.style.display='none';fcw.style.display='';bF.className='main';bL.className='';showFC()};
 bE.onclick=()=>{all.forEach(w=>{if(!w.i.value){w.i.value=w.en;store.set('voc-'+w.de,w.en)}})};
 const c2=card('wort',{n:2,title:'Welche Wörter möchten Sie noch lernen? Notieren Sie.'});const t=el('textarea');t.style.minHeight='160px';t.placeholder='z. B. das Teekesselchen – word with two meanings';persist(t,'mywords');c2.body.appendChild(t);
}

/* ---------- nav + SW ---------- */
function initNav(){
 $$('#nav button').forEach(b=>b.onclick=()=>{$$('#nav button').forEach(x=>x.classList.remove('on'));b.classList.add('on');$$('.sec').forEach(s=>s.classList.toggle('on',s.id===b.dataset.s));scrollTo(0,0);window.speechSynthesis&&speechSynthesis.cancel()});
 if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}));
}
