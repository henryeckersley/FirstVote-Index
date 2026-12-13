import test from 'node:test';
import assert from 'node:assert/strict';
import {SCHEMA,MAX_AUDITS,PILLARS,validateAudit,validateExport,scoreAudit,makeExport,csvCell,exportCSV} from '../core.mjs';

const sample={id:'a1',jurisdiction:'Example County',state:'Georgia',task:'Find registration instructions',
  checkedOn:'2026-01-10',officialUrl:'https://example.gov/vote',notes:'I checked the current rules and all linked steps.',reviewed:true,
  registration:4,absentee:3,education:5,usability:4};
test('the four criteria remain equally weighted',()=>{
 assert.equal(PILLARS.length,4);
 assert.equal(scoreAudit(sample).average,4);
 assert.equal(scoreAudit(sample).grade,'B');
 assert.equal(scoreAudit({...sample,reviewed:false}).status,'Draft');
});
test('grades preserve the project original thresholds',()=>{
 const grades=[
  [[5,5,4,4],'A'],[[4,4,4,4],'B'],[[3,3,3,3],'C'],[[1,2,2,2],'D']
 ];
 for(const [nums,letter] of grades){
  const o={...sample,registration:nums[0],absentee:nums[1],education:nums[2],usability:nums[3]};
  assert.equal(scoreAudit(o).grade,letter);
 }
});
test('score format retains hundredths without hidden rounding',()=>{
 assert.equal(scoreAudit({...sample,registration:2,absentee:3,education:4,usability:4}).display,'3.25');
});
test('invalid score values cannot enter an audit',()=>{
 for(const bad of [0,6,3.2,NaN,Infinity,'5',true,null]){
  assert.throws(()=>validateAudit({...sample,registration:bad}),/Registration clarity/);
 }
});
test('date validation rules out invented days and freeform dates',()=>{
 for(const bad of ['2026-02-30','2026-13-01','December 12, 2026','2026-01-00','']){
  assert.throws(()=>validateAudit({...sample,checkedOn:bad}),/date/i);
 }
 assert.equal(validateAudit({...sample,checkedOn:'2024-02-29'}).checkedOn,'2024-02-29');
});
test('unsafe or malformed sources are refused',()=>{
 for(const url of ['javascript:alert(1)','data:text/html,hello','https://user:pass@host.test','/relative','https://']){
  assert.throws(()=>validateAudit({...sample,officialUrl:url}),/Source/);
 }
});
test('reviewed audits cannot pass without documented sources',()=>{
 assert.throws(()=>validateAudit({...sample,officialUrl:''}),/Reviewed audits/);
 assert.throws(()=>validateAudit({...sample,notes:'Fine.'}),/Reviewed audits/);
 assert.equal(validateAudit({...sample,officialUrl:'',notes:'',reviewed:false}).reviewed,false);
});
test('form text limits prevent unbounded records',()=>{
 assert.throws(()=>validateAudit({...sample,jurisdiction:'A'.repeat(121)}),/Jurisdiction/);
 assert.throws(()=>validateAudit({...sample,notes:'A'.repeat(5001)}),/Findings/);
 assert.throws(()=>validateAudit({...sample,task:''}),/Voter task/);
});
test('exports round trip and reject wrong schema',()=>{
 const exported=makeExport([sample]);
 assert.equal(exported.schema,SCHEMA);
 assert.deepEqual(validateExport(JSON.parse(JSON.stringify(exported))),[validateAudit(sample)]);
 assert.throws(()=>validateExport({schema:'old',audits:[sample]}),/format/);
 assert.throws(()=>validateExport({schema:SCHEMA,audits:{}}),/format/);
});
test('duplicate identifiers and excessive records cannot be imported',()=>{
 assert.throws(()=>validateExport({schema:SCHEMA,audits:[sample,sample]}),/Duplicate/);
 assert.throws(()=>validateExport({schema:SCHEMA,audits:Array(MAX_AUDITS+1).fill(sample)}),/Maximum/);
 assert.throws(()=>validateExport({schema:SCHEMA,audits:[{...sample,id:'bad/id'}]}),/ID/);
});
test('CSV neutralizes formula injection, escapes quotes and labels drafts',()=>{
 for(const text of ['=2+2','+SUM(A1:A2)','-5+6','@import','\t=1','  =HYPERLINK("https://x")']){
  assert.ok(csvCell(text).startsWith('"\\u0027'.replace('\\u0027',"'")),'Unsafe CSV cell: '+text);
 }
 assert.equal(csvCell('Hi "there"'),'"Hi ""there"""');
 const csv=exportCSV([{...sample,jurisdiction:'=HYPERLINK("https://evil")',reviewed:false}]);
 assert.match(csv,/Draft/);
 assert.match(csv,/'=HYPERLINK/);
 assert.equal(csv.split('\r\n').filter(Boolean).length,2);
});
test('prototype or special property values cannot bypass schema',()=>{
 assert.throws(()=>validateAudit(null));
 assert.throws(()=>validateAudit([]));
 assert.throws(()=>validateAudit({...sample,reviewed:'true'}),/Review status/);
 assert.throws(()=>validateAudit({...sample,id:'\u0000'}),/ID/);
});
