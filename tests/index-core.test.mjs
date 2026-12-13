import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {validate,score,ranked,groupScore,csv} from '../index-core.mjs';const d=validate(JSON.parse(await readFile(new URL('../index-data.json',import.meta.url),'utf8')));test('four equal categories and 12 observable checkpoints',()=>{assert.equal(d.counties.length,6);assert.equal(d.tasks.length,12);for(const c of d.counties){assert.ok(score(c)>=0&&score(c)<=100);assert.ok(Math.abs(d.groups.reduce((n,g)=>n+groupScore(d,c,g.id),0)-score(c))<=.3)}assert.equal(score({items:Array(12).fill({status:'named'})}),100);assert.equal(score({items:Array(12).fill({status:'general'})}),50);assert.equal(score({items:Array(12).fill({status:'missing'})}),0);assert.equal(ranked(d,'Henry').length,1);assert.equal(csv(d).trim().split('\n').length,73);assert.throws(()=>validate({...d,counties:[{...d.counties[0],items:[{}]}]}))})
test('reject duplicate checkpoints and unsupported evidence links',()=>{
 const copy=structuredClone(d)
 copy.tasks[1].id=copy.tasks[0].id
 assert.throws(()=>validate(copy))
 const other=structuredClone(d)
 other.counties[0].items[0].support='https://example.com/'
 assert.throws(()=>validate(other))
})
