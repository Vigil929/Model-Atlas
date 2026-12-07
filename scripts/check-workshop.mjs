import {presetNotes} from '../dist/architectures.js';
import './check-code-studio.mjs';
import {architectureOf} from '../dist/model-studio.js';
import {estimatorCode} from '../dist/estimator.js';
import {curriculum} from '../dist/course.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyze, example, makeBlock, toPython} from '../dist/cnn.js';
import {stages} from '../dist/embodied.js';

const modelIds = new Set(['dl','ml','rl'].flatMap(category =>
  JSON.parse(readFileSync(new URL('../dist/data/' + category + '.json', import.meta.url))).map(model => model.id)
));
for (const stage of stages) {
  for (const id of stage.models) assert.ok(modelIds.has(id), 'Missing lesson model: ' + id);
}
const draft = example();
const result = analyze(draft);
assert.deepEqual(result.rows.map(row => row.shape), [[16,32,32],[16,32,32],[16,16,16],[4096],[10]]);
assert.equal(result.total,41418);
assert.match(toPython(draft), /nn.Linear\(4096, 10\)/);
draft.input = {c:1,h:17,w:25};
draft.layers = ['conv','norm','relu','pool','gap','flatten','dropout','linear'].map(makeBlock);
draft.layers[0].s = 2;
const mixed = analyze(draft);
assert.deepEqual(mixed.rows[0].shape,[16,9,13]);
assert.deepEqual(mixed.rows[3].shape,[16,4,6]);
assert.equal(mixed.total,160+32+170);
draft.layers.unshift(makeBlock('linear'));
assert.ok(analyze(draft).rows[0].error);
assert.ok(analyze(draft).rows[1].blocked);
assert.equal(toPython(draft),'');
draft.layers = [makeBlock('pool')];
draft.input.h = 1;
assert.ok(analyze(draft).rows[0].error);
draft.input.h = null;
assert.ok(analyze(draft).inputError);
assert.equal(analyze({input:example().input,layers:[]}).ready,false);

const catalog=['dl','ml','rl'].flatMap(category=>JSON.parse(readFileSync(new URL('../dist/data/'+category+'.json',import.meta.url))));
for(const model of catalog){
  if(Object.hasOwn(presetNotes,model.id)){
    const net=example(model.id), result=analyze(net);
    assert.ok(result.ready,model.id+' preset must be exportable');
    assert.match(toPython(net),/def build_model\(\)/);
  } else {
    const nodes=architectureOf(model);
    for(const node of nodes)assert.ok(node.control?.values.length>=2,model.id+' needs choices for '+node.name);
    if(model.id==='random-forest'){
      const options=nodes.map(n=>n.control.values[0]);options[2]='200';
      assert.match(estimatorCode(model.id,options),/n_estimators=200/);
    }
  }
}
for(const lesson of curriculum){
  assert.ok(lesson.learn.length && lesson.do.length && lesson.deliver && lesson.pass);
  for(const id of lesson.models||[])assert.ok(modelIds.has(id),id);
}
const workbook=JSON.parse(readFileSync(new URL('../dist/assets/embodied-starter.ipynb',import.meta.url)));
assert.equal(workbook.cells.filter(c=>c.cell_type==='code').length,curriculum.length);
const vit=example('vit');vit.layers[1].heads=3;assert.match(analyze(vit).rows[1].error,/整除/);
const unet=example('unet');unet.layers.splice(3,2);assert.equal(analyze(unet).ready,false);
const residual=example('resnet');residual.layers[3].k=5;residual.layers[3].act=2;
assert.match(toPython(residual),/BasicBlock\(16, 16, 1, 5, nn.SiLU\)/);
assert.equal(analyze(residual).total,701482+(25-9)*16*16*2);
const attention=example('transformer');assert.deepEqual(analyze(attention).shape,[16,128]);
