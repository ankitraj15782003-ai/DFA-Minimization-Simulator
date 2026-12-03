const $ = id => document.getElementById(id);
let currentResult = null;
const example = {
  states: ['A','B','C','D','E','F','U'], alphabet: ['0','1'], start: 'A', finals: ['C','F'],
  transitions: { A:{'0':'B','1':'D'}, B:{'0':'B','1':'C'}, C:{'0':'B','1':'A'}, D:{'0':'E','1':'A'}, E:{'0':'E','1':'F'}, F:{'0':'E','1':'D'}, U:{'0':'U','1':'U'} }
};
function csv(value){ return value.split(',').map(x=>x.trim()).filter(Boolean); }
function setExample(){
  $('states').value=example.states.join(', '); $('alphabet').value=example.alphabet.join(', '); $('finals').value=example.finals.join(', '); renderTransitionInputs(example.transitions); $('start').value=example.start; $('inputHint').textContent='Example loaded: the DFA accepts strings ending in 01; redundant and unreachable states are included.'; $('error').textContent=''; $('results').classList.add('hidden');
}
function renderTransitionInputs(prefill={}){
  const states=csv($('states').value), alphabet=csv($('alphabet').value); const body=$('transitionTable').querySelector('tbody'); body.innerHTML='';
  const head=$('transitionTable').querySelector('thead tr'); head.innerHTML='<th>State</th>'+alphabet.map(a=>`<th>On ${escapeHtml(a)}</th>`).join('');
  states.forEach(s=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${escapeHtml(s)}</td>`+alphabet.map(a=>`<td><select class="transition-select" data-state="${escapeAttr(s)}" data-symbol="${escapeAttr(a)}"><option value="">Choose state</option>${states.map(t=>`<option value="${escapeAttr(t)}" ${prefill[s]?.[a]===t?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></td>`).join('');body.appendChild(tr);});
  const start=$('start'),old=start.value;start.innerHTML=states.map(s=>`<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`).join('');start.value=states.includes(old)?old:(states[0]||'');
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function escapeAttr(s){return escapeHtml(s);}
function readDFA(){
 const states=csv($('states').value),alphabet=csv($('alphabet').value),finals=csv($('finals').value),start=$('start').value,transitions={};
 if(!states.length||!alphabet.length)throw Error('Enter at least one state and one input symbol.');
 if(new Set(states).size!==states.length)throw Error('State names must be unique.');
 if(new Set(alphabet).size!==alphabet.length)throw Error('Alphabet symbols must be unique.');
 if(!states.includes(start))throw Error('The initial state must be one of the defined states.');
 for(const f of finals)if(!states.includes(f))throw Error(`Final state “${f}” is not in the state list.`);
 states.forEach(s=>{transitions[s]={};alphabet.forEach(a=>{const el=document.querySelector(`[data-state="${CSS.escape(s)}"][data-symbol="${CSS.escape(a)}"]`);const dest=el?.value;if(!dest)throw Error(`Missing transition for state ${s} on symbol ${a}.`);if(!states.includes(dest))throw Error(`Invalid destination ${dest}.`);transitions[s][a]=dest;});});
 return {states,alphabet,finals,start,transitions};
}
function reachableDFA(d){const seen=new Set([d.start]),queue=[d.start];for(let i=0;i<queue.length;i++)for(const a of d.alphabet){const t=d.transitions[queue[i]][a];if(!seen.has(t)){seen.add(t);queue.push(t);}}return { ...d, states:d.states.filter(s=>seen.has(s)), finals:d.finals.filter(s=>seen.has(s)), unreachable:d.states.filter(s=>!seen.has(s)) };}
function partitionDFA(d){
 const nonfinal=d.states.filter(s=>!d.finals.includes(s));let parts=[d.finals.slice(),nonfinal].filter(g=>g.length);const steps=[{title:'Initial partition',desc:`Separate final and non-final states: ${parts.map(g=>`{${g.join(', ')}}`).join(' and ')}.`,parts:parts.map(g=>g.slice())}];
 let changed=true,round=0;
 while(changed){changed=false;round++;const index={};parts.forEach((g,i)=>g.forEach(s=>index[s]=i));const next=[];
  for(const group of parts){const buckets=new Map();for(const s of group){const signature=d.alphabet.map(a=>index[d.transitions[s][a]]).join('|');if(!buckets.has(signature))buckets.set(signature,[]);buckets.get(signature).push(s);}if(buckets.size>1)changed=true;next.push(...buckets.values());}
  if(changed){parts=next;steps.push({title:`Refinement round ${round}`,desc:'Split states whose transitions lead to different partitions for at least one input symbol.',parts:parts.map(g=>g.slice())});}
 }
 steps.push({title:'Stable partition reached',desc:'No further group can be split. Each group becomes one state in the minimized DFA.',parts:parts.map(g=>g.slice())});
 return {parts,steps};
}
function buildMinimized(d,parts){const groupOf={};parts.forEach((g,i)=>g.forEach(s=>groupOf[s]=i));const names=parts.map(g=>g.join(''));const transitions={};parts.forEach((g,i)=>{const representative=g[0];transitions[names[i]]={};d.alphabet.forEach(a=>transitions[names[i]][a]=names[groupOf[d.transitions[representative][a]]]);});return {states:names,alphabet:d.alphabet,start:names[groupOf[d.start]],finals:parts.filter(g=>g.some(s=>d.finals.includes(s))).map(g=>g.join('')),transitions,parts};}
function tableHTML(d){return `<thead><tr><th>State</th>${d.alphabet.map(a=>`<th>${escapeHtml(a)}</th>`).join('')}<th>Type</th></tr></thead><tbody>${d.states.map(s=>`<tr><td>${s===d.start?'→ ':''}${escapeHtml(s)}</td>${d.alphabet.map(a=>`<td>${escapeHtml(d.transitions[s][a])}</td>`).join('')}<td>${d.finals.includes(s)?'<span class="accepted">Final</span>':'—'}</td></tr>`).join('')}</tbody>`;}
function renderResults(original,reachable,parts,steps,minimized){
 $('stats').innerHTML=[['Original states',original.states.length],['Unreachable removed',reachable.unreachable.length],['Minimized states',minimized.states.length],['States reduced',reachable.states.length-minimized.states.length]].map(([l,v])=>`<div class="stat"><span>${l}</span><strong>${v}</strong></div>`).join('');
 $('unreachable').innerHTML=reachable.unreachable.length?reachable.unreachable.map(s=>`<span class="chip">${escapeHtml(s)} removed</span>`).join(''):'<span class="chip neutral">None — all states are reachable</span>';
 $('groups').innerHTML=parts.map((g,i)=>`<div class="group-card"><b>${escapeHtml(g.join(''))}</b><br>{ ${g.map(escapeHtml).join(', ')} }</div>`).join('');
 $('steps').innerHTML=steps.map((st,i)=>`<div class="step"><div class="step-num">${i+1}</div><div><strong>${st.title}</strong><p>${st.desc}</p><p class="path">${st.parts.map(g=>`{ ${g.map(escapeHtml).join(', ')} }`).join('　')}</p></div></div>`).join('');
 $('originalResult').innerHTML=tableHTML(reachable);$('minimizedResult').innerHTML=tableHTML(minimized);$('results').classList.remove('hidden');$('results').scrollIntoView({behavior:'smooth',block:'start'});
}
function run(d,input){let state=d.start,path=[state];for(const symbol of input){if(!d.alphabet.includes(symbol))return {valid:false,path,reason:`Symbol “${symbol}” is not in the alphabet.`};state=d.transitions[state][symbol];path.push(state);}return {valid:true,path,accepted:d.finals.includes(state)};}
$('states').addEventListener('change',()=>renderTransitionInputs());$('alphabet').addEventListener('change',()=>renderTransitionInputs());$('loadExample').addEventListener('click',setExample);
$('minimizeBtn').addEventListener('click',()=>{try{$('error').textContent='';const original=readDFA(),reachable=reachableDFA(original),{parts,steps}=partitionDFA(reachable),minimized=buildMinimized(reachable,parts);currentResult={original,reachable,minimized};renderResults(original,reachable,parts,steps,minimized);$('testResults').innerHTML='';}catch(e){$('error').textContent=e.message;}});
$('testBtn').addEventListener('click',()=>{if(!currentResult){$('testResults').textContent='Minimize a DFA first.';return;}const input=$('testString').value.trim(),a=run(currentResult.original,input),b=run(currentResult.minimized,input);if(!a.valid||!b.valid){$('testResults').innerHTML=`<div class="test-card rejected">${escapeHtml(a.reason||b.reason)}</div>`;return;}const card=(name,r)=>`<div class="test-card"><strong>${name}: <span class="${r.accepted?'accepted':'rejected'}">${r.accepted?'ACCEPTED':'REJECTED'}</span></strong><div class="path">State path: ${r.path.map(escapeHtml).join(' → ')}</div></div>`;$('testResults').innerHTML=card('Original DFA',a)+card('Minimized DFA',b);});
setExample();