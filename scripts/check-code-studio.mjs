import assert from 'node:assert/strict';
import {inspectPython,validLiteral,unwrapPython} from '../dist/python-model.js';
import {draftFromPlan,importPlan} from '../dist/import-network.js';
import {example,toPython,analyze} from '../dist/cnn.js';
import {networkParts} from '../dist/module-parts.js';

const src=`import torch.nn as layers
from torch import cat
class Block(layers.Module):
    def __init__(self, c=8):
        self.shared = layers.Conv2d(c, c, 3, padding=1)
        self.act = layers.ReLU()
    def forward(self, x):
        a = self.shared(x)
        b = self.shared(a)
        return self.act(b + x)
net = Block(16)
`;
const result=inspectPython(src);
assert.equal(result.entry,'var:net');
assert.deepEqual(result.root.children.map(c=>c.type),['Conv2d','ReLU']);
assert.equal(result.root.children[0].args[0].shown,'16');
const flow=result.flow(result.root);
assert.deepEqual(flow.map(n=>n.inputs),[[],[0],[1],[2,0],[3],[4]]);
assert.equal(flow[1].module,flow[2].module);
assert.throws(()=>importPlan(result));
assert.throws(()=>inspectPython('model = nn.Sequential(nn.Conv2d('),/行/);
assert.throws(()=>inspectPython('print("nn.Linear(1,2)")'),/入口/);
assert.equal(unwrapPython('```python\n'+src+'```'),src.trimEnd());
assert.equal(validLiteral('8 + f()'),false);

const importCase=s=>inspectPython(s);
const tiny='class Net(nn.Module):\n def __init__(self):\n  self.fc=nn.Linear(4,2)\n def forward(self,x):\n  return ';
assert.equal(importPlan(importCase(tiny+'self.fc(x)')).steps[0].layer.out,2);
assert.throws(()=>importPlan(importCase(tiny+'-self.fc(x)')));
assert.throws(()=>importPlan(importCase(tiny+'(self.fc(x),)')));
for(const id of ['cnn','resnet','unet','transformer','vit','pointnet']){
  const r=inspectPython(toPython(example(id)));assert.equal(r.root.type,'Sequential');
  assert.equal(r.root.children.length,example(id).layers.length);
}
const sequential=inspectPython(toPython(example('cnn'))), plan=importPlan(sequential);
assert.deepEqual(draftFromPlan(plan,plan.input),example('cnn'));
assert.throws(()=>draftFromPlan(plan,{c:3,h:64,w:64}),/声明输入/);
assert.throws(()=>importPlan(importCase('net=nn.Sequential(nn.Conv2d(3,6,3,groups=3))')),/groups/);
assert.throws(()=>importPlan(importCase('l=nn.Linear(4,4)\nnet=nn.Sequential(l,l)')),/复用/);
const repeated=inspectPython(`class Net(nn.Module):
 def __init__(self, count=3):
  self.layers = nn.ModuleList([nn.Linear(4,4) for i in range(count)])
 def forward(self, x):
  for layer in self.layers:
   x = layer(x)
  return x`);
assert.equal(repeated.root.children[0].children[0].times,3);
assert.deepEqual(repeated.flow(repeated.root).slice(1,-1).map(n=>n.label),['layers[0] · Linear','layers[1] · Linear','layers[2] · Linear']);
const appended=inspectPython(`class Net(nn.Module):
 def __init__(self, count=2):
  self.layers = nn.ModuleList()
  for i in range(count):
   self.layers.append(nn.Linear(4,4))
 def forward(self, x):
  for layer in self.layers:
   x = layer(x)
  return x`);
assert.equal(appended.root.children[0].children[0].times,2);
assert.deepEqual(appended.flow(appended.root).slice(1,-1).map(n=>n.label),['layers[0] · Linear','layers[1] · Linear']);
const paired=inspectPython('def forward(self, x, y):\n a, b = x.relu(), y.sigmoid()\n return a + b');
assert.deepEqual(paired.flow(paired.root).map(n=>n.inputs),[[],[],[0],[1],[2,3],[4]]);
const fragment=inspectPython('self.fc = nn.Linear(3, 4)\ndef forward(self,x):\n return self.fc(x).relu()');
assert.deepEqual(fragment.flow(fragment.root).map(n=>n.label),['输入 · x','fc · Linear','relu','输出']);
const factory=inspectPython('def build_model():\n s=nn.Sequential(nn.ReLU())\n s.append(nn.Linear(2,3))\n return s');
assert.deepEqual(factory.root.children.map(n=>n.type),['ReLU','Linear']);
const pipe=inspectPython("from sklearn.pipeline import Pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.svm import SVC\nmodel=Pipeline([('scale',StandardScaler()),('svm',SVC(C=2))])");
assert.deepEqual(pipe.root.children.map(n=>[n.name,n.type]),[['scale','StandardScaler'],['svm','SVC']]);
const att=inspectPython('m=nn.TransformerEncoder(nn.TransformerEncoderLayer(32,4),2)');
assert.match(att.root.children[0].name,/2/);assert.ok(att.root.children[0].children.some(n=>n.name.includes('前馈')));
const net=example('resnet');net.layers[3].secondK=5;net.layers[3].finalAct=2;
assert.equal(analyze(net).total-analyze(example('resnet')).total,16*16*(25-9));
assert.match(toPython(net),/BasicBlock\(16, 16, 1, 3, nn.ReLU, 5, nn.SiLU\)/);
assert.equal(networkParts(net.layers[3],analyze(net).rows[3])[1].children[0].name,'Identity');
