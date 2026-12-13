// FirstVote Index — portable, deterministic audit records.
export const SCHEMA = 'firstvote-index/2';
export const STORAGE_KEY = 'firstvote-index-audits-v2';
export const PILLARS = Object.freeze([
  {id:'registration', name:'Registration clarity'},
  {id:'absentee', name:'Absentee and early-voting guidance'},
  {id:'education', name:'First-time voter education'},
  {id:'usability', name:'Overall usability'}
]);
export const MAX_AUDITS = 200;
const stringValue = (value, label, max, required=false) => {
  if (typeof value !== 'string') throw new Error(label+' must be text');
  const text=value.trim();
  if (text.length>max || (required && !text)) throw new Error(label+' must contain '+(required?'1–':'0–')+max+' characters');
  return text;
};
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value+'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value;
};
const validUrl = url => {
  if (!url) return true;
  try {
    const parsed=new URL(url);
    return ['https:','http:'].includes(parsed.protocol) && Boolean(parsed.hostname) &&
      !parsed.username && !parsed.password && url.length <= 2000;
  } catch {return false}
};
export function validateAudit(source) {
  if (!source || typeof source!=='object' || Array.isArray(source)) throw new Error('Invalid audit record');
  const jurisdiction=stringValue(source.jurisdiction,'Jurisdiction',120,true);
  const state=stringValue(source.state,'State',80,true);
  const officialUrl=stringValue(source.officialUrl,'Official source URL',2000);
  const checkedOn=stringValue(source.checkedOn,'Inspection date',10,true);
  const notes=stringValue(source.notes,'Findings',5000);
  const task=stringValue(source.task,'Voter task',200,true);
  if (!validUrl(officialUrl)) throw new Error('Source must be a valid HTTP(S) URL without credentials');
  if (!validDate(checkedOn)) throw new Error('Inspection date must be a real date in YYYY-MM-DD format');
  if (typeof source.reviewed!=='boolean') throw new Error('Review status must be true or false');
  if (source.reviewed && (!officialUrl || notes.length < 20)) throw new Error('Reviewed audits require a cited source and documented findings');
  const scores={};
  for(const p of PILLARS) {
    const n=source[p.id];
    if (!Number.isInteger(n) || n<1 || n>5) throw new Error(p.name+' must be an integer from 1 to 5');
    scores[p.id]=n;
  }
  const id=stringValue(source.id,'Record ID',100);
  if (id && !/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('Invalid record ID');
  return {id, jurisdiction,state,officialUrl,checkedOn,task,notes,
    reviewed:source.reviewed,...scores};
}
export function scoreAudit(record) {
  const audit=validateAudit(record);
  const average=PILLARS.reduce((sum,p)=>sum+audit[p.id],0)/PILLARS.length;
  return {average,display:average.toFixed(2),grade:average>=4.5?'A':average>=3.8?'B':average>=3?'C':'D',
    status:audit.reviewed?'Reviewed':'Draft'};
}
export function validateExport(value) {
  if (!value || typeof value!=='object' || Array.isArray(value) || value.schema!==SCHEMA ||
      !Array.isArray(value.audits)) throw new Error('Unsupported export format');
  if(value.audits.length>MAX_AUDITS)throw new Error('Maximum of '+MAX_AUDITS+' audit records');
  const records=value.audits.map(validateAudit);
  const ids=new Set();
  for(const audit of records){
    if (!audit.id) throw new Error('Imported records must include IDs');
    if(ids.has(audit.id)) throw new Error('Duplicate record ID in export');
    ids.add(audit.id);
  }
  return records;
}
export function makeExport(records) {
  if (!Array.isArray(records)) throw new Error('Expected audit records');
  return {schema:SCHEMA,exportedAt:new Date().toISOString(),audits:validateExport({schema:SCHEMA,audits:records})};
}
export const CSV_COLUMNS=Object.freeze(['jurisdiction','state','task','checkedOn','officialUrl',
  'registration','absentee','education','usability','average','grade','status','notes']);
export function csvCell(input) {
  let text=String(input ?? '');
  // Spreadsheet applications may evaluate imported cells as formulas, even inside quotes.
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
export function exportCSV(records) {
  const valid=validateExport({schema:SCHEMA,audits:records});
  const lines=[CSV_COLUMNS.map(csvCell).join(',')];
  for(const audit of valid){
    const computed=scoreAudit(audit);
    const values={...audit,average:computed.display,grade:computed.grade,status:computed.status};
    lines.push(CSV_COLUMNS.map(key=>csvCell(values[key])).join(','));
  }
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
