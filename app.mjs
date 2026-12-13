import {SCHEMA,STORAGE_KEY,PILLARS,MAX_AUDITS,validateAudit,validateExport,scoreAudit,makeExport,exportCSV} from './core.mjs';

const el=id=>document.getElementById(id);
const form=el('auditForm'),grid=el('reportGrid');
let audits=[],editingId='',storageBroken=false;
const localDate=()=>{
  const d=new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
function status(message,error=false){
  el('status').textContent=message;
  el('status').classList.toggle('error',error);
}
function load(){
  try{
    const saved=localStorage.getItem(STORAGE_KEY);
    if(saved)audits=validateExport(JSON.parse(saved));
    storageBroken=false;
  }catch(error){
    storageBroken=true;
    status('Saved data could not be read: '+error.message+'. Your original browser data has NOT been overwritten. Use Clear all to discard it, or inspect your browser storage first.',true);
    audits=[];
  }
}
function persist(next){
  if(storageBroken)throw new Error('Stored data is invalid. Export or inspect it before using Clear all.');
  if(next.length>MAX_AUDITS)throw new Error('Maximum of '+MAX_AUDITS+' records reached. Export before adding more.');
  const output=makeExport(next);
  localStorage.setItem(STORAGE_KEY,JSON.stringify(output));
  audits=output.audits;render();
}
function make(tag,cls='',value=''){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(value!==undefined)node.textContent=String(value);
  return node;
}
function line(label,value){
  const row=make('div','data-line','');
  row.append(make('span','',label),make('strong','',value));return row;
}
function showCard(audit){
  const result=scoreAudit(audit);
  const card=make('article','report-card','');
  const top=make('div','card-top','');
  const meta=make('div','card-meta','');
  meta.append(make('span','',audit.state+' · '+audit.checkedOn),
    make('span','chip'+(audit.reviewed?'':' draft'),result.status));
  top.append(meta,make('h3','',audit.jurisdiction),make('div','card-task',audit.task));
  const grade=make('div','grade-row','');
  grade.append(make('span','card-grade',result.grade),
    make('span','card-score',result.display+' / 5\nFour equally weighted criteria'));
  const details=make('div','card-data','');
  for(const p of PILLARS)details.append(line(p.name,audit[p.id]+'/5'));
  card.append(top,grade,details);
  if(audit.notes)card.append(make('p','card-notes',audit.notes));
  if(audit.officialUrl){
    const linkBox=make('div','card-link','');
    const link=make('a','','View cited source');
    link.href=audit.officialUrl;link.target='_blank';link.rel='noopener noreferrer';
    linkBox.append(link);card.append(linkBox);
  }
  const controls=make('div','card-controls','');
  const edit=make('button','','Edit');edit.type='button';
  edit.addEventListener('click',()=>startEdit(audit.id));
  const remove=make('button','danger','Delete');remove.type='button';
  remove.addEventListener('click',()=>removeAudit(audit.id));
  controls.append(edit,remove);card.append(controls);return card;
}
function render(){
  el('recordCount').textContent=audits.length;
  el('reviewCount').textContent=audits.filter(a=>a.reviewed).length;
  const query=el('search').value.toLocaleLowerCase().trim(),filter=el('filter').value;
  const rows=audits.filter(a=>(filter==='all'||(a.reviewed?'reviewed':'draft')===filter) &&
    [a.jurisdiction,a.state,a.task,a.notes].some(s=>s.toLocaleLowerCase().includes(query)));
  grid.replaceChildren();
  if(!rows.length){grid.append(make('p','empty',audits.length?'No records match the selected filters.':'No audits saved yet. Your first assessment will appear here.'));return}
  for(const a of rows)grid.append(showCard(a));
}
function resetForm(){
  editingId='';form.reset();
  form.elements.checkedOn.value=localDate();
  el('submit').textContent='Save local audit';el('cancelEdit').hidden=true;el('mode').textContent='NEW RECORD';
}
function startEdit(id){
  const audit=audits.find(a=>a.id===id);
  if(!audit){status('The record is no longer available.',true);return}
  editingId=id;
  for(const [key,value] of Object.entries(audit)){
    if(key==='id')continue;
    if(form.elements.namedItem(key))form.elements.namedItem(key).value=String(value);
  }
  form.elements.reviewed.checked=audit.reviewed;
  el('submit').textContent='Save changes';el('cancelEdit').hidden=false;el('mode').textContent='EDIT RECORD';
  el('audit').scrollIntoView({behavior:'smooth',block:'start'});
  form.elements.jurisdiction.focus({preventScroll:true});
  status('Editing '+audit.jurisdiction+'. Your changes are not saved until submitted.');
}
function removeAudit(id){
  const audit=audits.find(a=>a.id===id);if(!audit)return;
  if(!confirm('Delete the local audit for '+audit.jurisdiction+'? This cannot be undone.'))return;
  try{
    persist(audits.filter(a=>a.id!==id));
    if(editingId===id)resetForm();
    status('Deleted audit for '+audit.jurisdiction+'.');
  }catch(error){status(error.message,true)}
}
form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const values=Object.fromEntries(new FormData(form).entries());
  const record={
    id:editingId || (typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now()+'_'+Math.floor(Math.random()*1e9)),
    jurisdiction:values.jurisdiction,state:values.state,task:values.task,
    checkedOn:values.checkedOn,officialUrl:values.officialUrl||'',notes:values.notes||'',
    registration:Number(values.registration),absentee:Number(values.absentee),
    education:Number(values.education),usability:Number(values.usability),
    reviewed:form.elements.reviewed.checked
  };
  try{
    const audit=validateAudit(record);
    if(audit.checkedOn>localDate())throw new Error('Inspection date cannot be in the future.');
    if(audit.reviewed && (!audit.officialUrl || audit.notes.length<20)){
      throw new Error('A reviewed audit needs an official source URL and at least 20 characters of findings describing what was independently checked.');
    }
    if(editingId && !audits.some(a=>a.id===editingId))throw new Error('The original audit was not found.');
    const next=editingId?audits.map(a=>a.id===editingId?audit:a):[audit,...audits];
    persist(next);
    resetForm();status('Saved locally. '+audit.jurisdiction+' is marked '+(audit.reviewed?'reviewed':'draft')+'.');
    el('records').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(error){status(error.message||'Could not save audit.',true)}
});
el('cancelEdit').addEventListener('click',()=>{resetForm();status('Editing cancelled; saved audits were not changed.')});
el('search').addEventListener('input',render);
el('filter').addEventListener('change',render);
function save(filename,content,type){
  const blob=new Blob([content],{type});
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;
  document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
el('exportJson').addEventListener('click',()=>{
  try{save('firstvote-audits.json',JSON.stringify(makeExport(audits),null,2)+'\n','application/json;charset=utf-8');status('JSON archive downloaded.')}
  catch(error){status(error.message,true)}
});
el('exportCsv').addEventListener('click',()=>{
  try{save('firstvote-audits.csv',exportCSV(audits),'text/csv;charset=utf-8');status('CSV report downloaded. Drafts are labeled.')}
  catch(error){status(error.message,true)}
});
el('importFile').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
    if(file.size>2000000)throw new Error('Import exceeds 2 MB.');
    const incoming=validateExport(JSON.parse(await file.text()));
    if(storageBroken)throw new Error('Local storage is invalid. Clear it explicitly before importing.');
    const known=new Set(audits.map(a=>a.id));
    const unique=incoming.filter(a=>!known.has(a.id));
    if(unique.length+audits.length>MAX_AUDITS)throw new Error('Import would exceed '+MAX_AUDITS+' records.');
    if(unique.length===0){status('Nothing imported: all record IDs already exist.');return}
    if(!confirm('Import '+unique.length+' audits to local browser storage? '+(incoming.length-unique.length)+' duplicates will be skipped.'))return;
    persist([...unique,...audits]);status('Imported '+unique.length+' records; '+(incoming.length-unique.length)+' duplicate IDs skipped.');
  }catch(error){status('Import failed: '+error.message,true)}
  finally{event.target.value=''}
});
el('clearAll').addEventListener('click',()=>{
  if(!audits.length&&!storageBroken){status('There are no saved audits to clear.');return}
  if(!confirm('Permanently clear all FirstVote audits from this browser? Export them first if you need a copy.'))return;
  try{
    localStorage.removeItem(STORAGE_KEY);audits=[];storageBroken=false;resetForm();render();
    status('All local records cleared.');
  }catch(error){status('Could not clear browser storage: '+error.message,true)}
});
el('sample').addEventListener('click',()=>{
  if(editingId || Array.from(form.elements).some(field=>field.name!=='checkedOn' && field.name!=='reviewed' && field.name && field.value && field.type!=='submit')){
    if(!confirm('Replace the current unsaved form with a fictional example? Saved records will not change.'))return;
  }
  resetForm();
  const example={jurisdiction:'Example County (fictional)',state:'Example State',task:'Find registration instructions and voting options',
    officialUrl:'',registration:'4',absentee:'3',education:'4',usability:'3',notes:'Fictional practice audit. The registration instructions are clear, but information about voting options is split across several pages. No official source was verified.'};
  for(const [name,value] of Object.entries(example))form.elements.namedItem(name).value=value;
  form.elements.reviewed.checked=false;
  status('Fictional example loaded. You can edit the ratings or save it as a draft.');
  el('audit').scrollIntoView({block:'start'});
});
form.elements.checkedOn.max=localDate();
load();resetForm();render();
