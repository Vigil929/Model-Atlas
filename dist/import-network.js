import {makeBlock,analyze,blocks} from './cnn.js';

const layers={
  AvgPool2d:['avgpool','kernel_size stride padding ceil_mode count_include_pad divisor_override'],
  Conv2d:['conv','in_channels out_channels kernel_size stride padding dilation groups bias padding_mode'],
  Linear:['linear','in_features out_features bias'],BatchNorm2d:['norm','num_features eps momentum affine track_running_stats'],
  ReLU:['relu','inplace'],GELU:['gelu','approximate'],SiLU:['silu','inplace'],Flatten:['flatten','start_dim end_dim'],
  MaxPool2d:['pool','kernel_size stride padding dilation return_indices ceil_mode'],AdaptiveAvgPool2d:['gap','output_size'],Dropout:['dropout','p inplace']
};
function scalar(text,key){
  const t=text.trim();
  if(/^(?:True|False|None)$/.test(t))return ({True:true,False:false,None:null})[t];
  if(/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t))return Number(t);
  if(/^(['"]).*\1$/.test(t))return t.slice(1,-1);
  const pair=t.match(/^\(\s*(\d+)\s*,\s*(\d+)\s*,?\s*\)$/);
  if(pair&&pair[1]===pair[2]&&['kernel_size','stride','dilation','padding','output_size'].includes(key))return Number(pair[1]);
  throw Error('参数 '+t+' 需要在代码中解析。');
}
function readLayer(n){
  if(!Object.hasOwn(layers,n.type)||n.qualified!=='torch.nn.'+n.type)throw Error(n.type+' 可在模块图中查看和修改源码。');
  const [type,order]=layers[n.type],names=order.split(' '),p={};
  let index=0;
  for(const a of n.args){
    const key=a.key||names[index++];if(!names.includes(key))throw Error(n.type+' 含积木未覆盖的构造参数。');
    if(key in p)throw Error('构造参数重复。');p[key]=scalar(a.shown,key);
  }
  const fixed={dilation:1,groups:1,bias:true,padding_mode:'zeros',eps:1e-5,momentum:0.1,affine:true,track_running_stats:true,
    inplace:false,approximate:'none',start_dim:1,end_dim:-1,return_indices:false,ceil_mode:false,output_size:1};
  if(type==='pool'||type==='avgpool')fixed.padding=0;
  if(type==='avgpool')Object.assign(fixed,{count_include_pad:true,divisor_override:null});
  for(const [k,v] of Object.entries(fixed))if(k in p&&p[k]!==v)throw Error(n.type+' 的 '+k+' 设置需要保留在代码视图。');
  const layer=makeBlock(type);let inputWidth;
  if(type==='conv'){
    Object.assign(layer,{out:p.out_channels,k:p.kernel_size,s:p.stride??1,p:p.padding??0});inputWidth=p.in_channels;
  }else if(type==='pool'||type==='avgpool')Object.assign(layer,{k:p.kernel_size,s:p.stride??p.kernel_size});
  else if(type==='linear'){layer.out=p.out_features;inputWidth=p.in_features;}
  else if(type==='norm')inputWidth=p.num_features;
  else if(type==='dropout')layer.pct=(p.p??0.5)*100;
  else if(type==='gap'&&p.output_size===undefined)throw Error('AdaptiveAvgPool2d 缺少输出尺寸。');
  if(['conv','linear','norm'].includes(type)&&(!Number.isInteger(inputWidth)||inputWidth<1))throw Error(n.type+' 缺少明确的输入维度。');
  return {layer,inputWidth};
}
export function importPlan(analysis){
  function flatten(n,seen){
    if(seen.has(n))throw Error('此模型共享模块权重，请在代码视图中编辑。');
    seen.add(n);if(n.referenceFrom!==undefined){if(seen.has(n.referenceFrom))throw Error('此结构复用了同一模块，请在代码视图中编辑。');seen.add(n.referenceFrom);}
    if(n.qualified==='torch.nn.Sequential'){
      if(n.dynamic)throw Error('容器在运行时构造，请在代码视图中编辑。');
      return n.children.flatMap(c=>flatten(c,seen));
    }
    if(n.forward){
      if(!analysis.isLinearForward(n))throw Error('这个 forward 的运算保留在代码视图。');
      const flow=analysis.flow(n);
      if(flow.length<3||flow[0].label.indexOf('输入 · ')!==0||flow.at(-1).label!=='输出'||!flow.slice(1).every((r,i)=>r.inputs.length===1&&r.inputs[0]===i)||!flow.slice(1,-1).every(r=>r.module))throw Error('此模型的分支、函数或共享连接保留在前向图中。');
      if(n.children.some(c=>!flow.some(r=>r.module===c)))throw Error('未被调用的声明保留在代码视图。');
      return flow.slice(1,-1).flatMap(r=>flatten(r.module,seen));
    }
    return [readLayer(n)];
  }
  const steps=flatten(analysis.root,new Set());
  if(!steps.length)throw Error('没有可转入的顺序层。');
  const spatial=steps.some(s=>['conv','norm','pool','avgpool','gap','flatten'].includes(s.layer.type));
  const first=steps.find(s=>s.inputWidth!==undefined);
  const c=first&&['conv','norm'].includes(first.layer.type)?first.inputWidth:3;
  const input=spatial?{c,h:32,w:32}:{kind:'vector',n:first?.inputWidth??128};
  return {input,steps};
}
export function draftFromPlan(plan,input){
  const draft={input:{...input},layers:plan.steps.map(s=>({...s.layer}))};
  const result=analyze(draft);
  if(!result.ready)throw Error(result.inputError||result.rows.find(r=>r.error)?.error||'需要有效的输入尺寸。');
  plan.steps.forEach(({inputWidth},i)=>{
    if(inputWidth!==undefined&&inputWidth!==result.rows[i].input[0])throw Error('第 '+(i+1)+' 层声明输入 '+inputWidth+'，示例输入推得 '+result.rows[i].input[0]+'。请调整输入尺寸或源代码。');
  });
  return draft;
}
// Keep imported blocks isolated from the model library's drafts; no Python source is stored here.
const key='atlas-imported-blocks-v1';
let session;
export function saveImported(base,draft=base){
  session={base,draft};try{sessionStorage.setItem(key,JSON.stringify(session));}catch{}
}
export function readImported(){
  if(session)return session;
  try{const r=JSON.parse(sessionStorage.getItem(key));if(r&&analyze(r.base).ready&&Array.isArray(r.draft?.layers)&&r.draft.layers.every(l=>Object.hasOwn(blocks,l?.type))&&r.draft.input)session=r;}catch{}
  return session;
}
