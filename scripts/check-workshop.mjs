import {presetNotes} from '../dist/architectures.js';
import './check-code-studio.mjs';
import {architectureOf} from '../dist/model-studio.js';
import {estimatorCode} from '../dist/estimator.js';
import {curriculum} from '../dist/course.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyze, example, makeBlock, toPython} from '../dist/cnn.js';
import {replaceAttention,expandTransformerLayer} from '../dist/attention.js';
import {inspectPython} from '../dist/python-model.js';
import {designPorts,designConnection,designFit,portNames,standardParts} from '../dist/design-ports.js';
import {networkFit,networkTypes} from '../dist/network-fit.js';
import {stages} from '../dist/embodied.js';
import {catalogUnits} from '../dist/lab-units.js';
import {networkFigure,designFigure} from '../dist/structure-figure.js';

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
const units=catalogUnits(new Map(catalog.map(m=>[m.id,m])));
for(const [key,unit] of units){
  assert.ok(unit.name&&unit.about,key);
  assert.equal(unit.notes.length,4,key);
  assert.ok(unit.notes.every(note=>typeof note==='string'&&note.trim().length>0),key);
}
for(const model of catalog){
  if(Object.hasOwn(presetNotes,model.id)){
    const net=example(model.id), result=analyze(net);
    const figure=networkFigure(net,result,l=>l.type);
    assert.equal(figure.nodes.length,net.layers.length,model.id);
    for(const layer of net.layers)assert.ok(units.has('net/'+layer.type));
    if(model.id==='unet')assert.equal(figure.edges.filter(e=>e.branch).length,2);
    if(model.id==='transformer')assert.ok(figure.edges.some(e=>e.label==='K/V'));
    assert.ok(result.ready,model.id+' preset must be exportable');
    assert.match(toPython(net),/def build_model\(\)/);
  } else {
    const nodes=architectureOf(model);
    for(const node of nodes)assert.ok(node.control?.values.length>=2,model.id+' needs choices for '+node.name);
    assert.ok(nodes.every(n=>units.has(n.key)));
    const figure=designFigure(model,nodes.map(n=>({key:n.key,value:n.control.values[0]})),new Map(nodes.map(n=>[n.key,n])));
    assert.equal(figure.nodes.length,nodes.length,model.id);
    assert.ok(figure.edges.every(e=>e.from>=0&&e.to<nodes.length&&e.from<e.to),model.id);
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
assert.equal(analyze(attention).total,38528);
assert.deepEqual(attention.layers.filter(l=>l.type==='mha').map(l=>l.role),[0,1,2]);
assert.deepEqual(expandTransformerLayer({...makeBlock('decoder'),heads:8,ff:64},makeBlock).map(l=>[l.type,l.heads??l.ff]),[['mha',8],['mha',8],['ffn',64],['targetSequence',undefined]]);
for(const [type,count] of [['mha',38528],['mqa',36944],['gqa',37472],['sliding',38528]]){
  const model=example('transformer');
  model.layers[3]=replaceAttention(model.layers[3],type,makeBlock);
  assert.equal(model.layers[3].role,1);
  const result=analyze(model);assert.equal(result.total,count);assert.deepEqual(result.shape,[16,128]);
  const core=inspectPython(toPython(model)).root.children[3].children.find(c=>c.name==='attention');
  assert.equal(core.type,['gqa','mqa'].includes(type)?'GroupedQueryAttention':'MultiheadAttention');
}
attention.layers[4]=replaceAttention(attention.layers[4],'gqa',makeBlock);attention.layers[4].kvHeads=3;
assert.equal(analyze(attention).ready,false);
attention.layers[4]=replaceAttention(attention.layers[4],'sliding',makeBlock);
assert.equal(analyze(attention).ready,false);

// Every mechanism in the catalog declares its own principal interface, including training-only steps.
for(const model of catalog){
  if(Object.hasOwn(presetNotes,model.id))continue;
  const base=architectureOf(model);
  for(const n of base){
    const p=designPorts(n);
    assert.ok(p.output!=='unknown'&&portNames[p.output]&&p.input.every(t=>portNames[t]),n.key);
  }
}
for(const n of standardParts)assert.ok(n.input.every(t=>portNames[t])&&(n.output==='same'||portNames[n.output]),n.key);
const cnn=example('cnn');
for(const type of networkTypes)assert.ok(['ok','adjust','no'].includes(networkFit(cnn,1,type).state));
assert.equal(networkFit(cnn,1,'cbam').state,'ok');
assert.equal(networkFit(cnn,cnn.layers.length,'cbam').state,'no');
assert.equal(networkFit(cnn,1,'flatten').state,'adjust');
assert.equal(networkFit(example('unet'),0,'up').state,'no');
assert.equal(networkFit(example('transformer'),4,'sliding',true).state,'no');
const forest=architectureOf(catalog.find(m=>m.id==='random-forest')), parts=new Map([...forest,...standardParts].map(n=>[n.key,n]));
const firstPort=designConnection(forest,forest,parts,0),votePort=designConnection(forest,forest,parts,3);
assert.equal(designFit(parts.get('std/standard'),firstPort).state,'ok');
assert.equal(designFit(parts.get('std/conv'),firstPort).state,'no');
assert.equal(designFit(parts.get('std/vote'),votePort).state,'adjust');
const pipeline=estimatorCode('random-forest',forest.map(n=>n.control.values[0]),[{key:'std/standard',value:'仅中心化'},{key:'std/pca',value:'95%'}]);
assert.match(pipeline,/StandardScaler\(with_std=False\),\s*PCA\(n_components=0.95/);
