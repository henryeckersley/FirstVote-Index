import {validate,ranked,score,groupScore,POINTS,LABELS,csv} from './index-core.mjs';
const $=id=>document.getElementById(id),el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
let data,selected='';
function show(c){const box=$('detail');box.replaceChildren();if(!c){box.append(el('p','No matching county.','loading'));return}const top=el('div','','detail-top'),name=el('div'),a=el('a','View official source','source');a.href=c.entry;a.target='_blank';a.rel='noopener noreferrer';name.append(el('h2',c.name+' County'),a);const total=el('div','','total');total.append(el('strong',String(score(c))),el('small','/100'));top.append(name,total);box.append(top,el('p','Entry-page findability score','subhead'));for(const group of data.groups){const details=el('details','','group'),head=el('summary'),name=el('span',group.label),value=el('strong',groupScore(data,c,group.id)+'/25');head.append(name,value);details.append(head);for(let i=0;i<data.tasks.length;i++){if(data.tasks[i].group!==group.id)continue;const x=c.items[i],row=el('div','','task');row.append(el('h3',data.tasks[i].label),el('span',POINTS[x.status]===1?'Full':POINTS[x.status]===.5?'Half':'None','points '+x.status));const evidence=el('p',LABELS[x.status]+(x.label?' — '+x.label:''));if(x.support){const a=el('a','Supporting page');a.href=x.support;a.target='_blank';a.rel='noopener noreferrer';evidence.append(document.createTextNode(' '),a)}row.append(evidence);details.append(row)}box.append(details)} const gaps=c.items.map((x,i)=>({x,t:data.tasks[i]})).filter(x=>x.x.status!=='named');const fix=el('p','','advice');fix.append(el('strong',gaps.length?'What could improve: ':'All 12 checkpoints are clearly addressed. '),document.createTextNode(gaps.length?gaps.length+' of 12 checkpoints could be clearer. Open a category for the evidence.':'This does not establish actual task completion.'));box.append(fix)
const panel=el('div','','audit')
const label=el('label','Review a task with Civic Optics')
label.htmlFor='checkpoint'
const select=el('select')
select.id='checkpoint'
for(const task of data.tasks)select.add(new Option(task.label,task.label))
select.value=(gaps[0]?.t||data.tasks[0]).label
const link=el('a','Start a page audit ↗')
link.target='_blank'
link.rel='noopener noreferrer'
function update(){
 link.href='https://henryeckersley.github.io/civic-optics-protocol/#'+new URLSearchParams({page:c.entry,task:select.value})
}
select.addEventListener('change',update)
update()
panel.append(label,select,link,el('small','Review the current page separately. Your audit won’t change the pilot data.'))
box.append(panel)}
function render(focus=false){const list=ranked(data,$('search').value,$('sort').value),host=$('ranks');if(!list.some(c=>c.id===selected))selected=list[0]?.id||'';host.replaceChildren();if(!list.length)host.append(el('p','No county matches your search.','loading'));for(const c of list){const b=el('button','','rank');b.type='button';b.dataset.county=c.id;b.setAttribute('aria-pressed',String(c.id===selected));const bar=el('span','','bar'),fill=el('span');fill.style.width=score(c)+'%';bar.append(fill);bar.setAttribute('aria-hidden','true');b.append(el('span',c.name),bar,el('span',String(score(c)),'number'));b.addEventListener('click',()=>{history.replaceState(null,'','?county='+encodeURIComponent(c.id));selected=c.id;render(true);if(matchMedia('(max-width:740px)').matches)$('detail').scrollIntoView({block:'start'})});host.append(b)}show(list.find(c=>c.id===selected));if(focus)host.querySelector('[data-county="'+selected+'"]')?.focus({preventScroll:true})}
try{const r=await fetch('index-data.json');if(!r.ok)throw Error();data=validate(await r.json());selected=new URLSearchParams(location.search).get('county')||'';$('coverage').textContent=data.counties.length+' counties assessed';$('search').addEventListener('input',()=>render());$('sort').addEventListener('change',()=>render());$('download').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([csv(data)],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download='firstvote-'+data.version+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)});render()}catch(e){$('ranks').replaceChildren(el('p','The dataset could not load. Reload the page or use the JSON download.','loading'));$('download').disabled=true;$('detail').textContent='County details unavailable.'}

document.querySelector('a[href="#method"]').addEventListener('click',()=>{ $('method').open=true; });
