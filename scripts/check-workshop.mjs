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
