import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadChanges,applyRows,mergeForPublish,modelDefaults} from '../dist/content-store.js';
import {catalogUnits} from '../dist/lab-units.js';
import {blocks} from '../dist/cnn.js';
import '../dist/content-editor.js';

const read=name=>JSON.parse(readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)));
const publicEdits=read('content-edits');
loadChanges(publicEdits);
const models=applyRows('models',['ml','dl','rl'].flatMap(read),modelDefaults);
for(const model of models){
  assert.ok(model.name&&['dl','ml','rl'].includes(model.category),model.id);
  assert.ok(Array.isArray(model.architecture)&&Array.isArray(model.references),model.id);
}
const units=catalogUnits(new Map(models.map(m=>[m.id,m])));
for(const [id,u] of units){
  assert.equal(u.notes.length,4,id);
  assert.ok((u.recipe||[]).every(item=>Object.hasOwn(blocks,item.type||item)),id);
}

// Merging a local change must preserve independent revisions made on GitHub.
const remote={version:1,models:{existing:{summary:'另一项已有修订'}},units:{},topics:{},lessons:{},paths:{}};
const batch=[{table:'units',id:'net/conv',value:{about:'更正卷积说明'}}];
const merged=mergeForPublish(remote,batch);
assert.deepEqual(merged.models,remote.models);
assert.deepEqual(remote.units,{});
assert.deepEqual(mergeForPublish(merged,batch),merged);
assert.throws(()=>mergeForPublish({...remote,units:{'net/conv':{about:'同时修订'}}},batch),/已有更新/);
const removed=mergeForPublish(remote,[{table:'models',id:'existing',before:remote.models.existing,value:null}]);
assert.equal(removed.models.existing,null);
