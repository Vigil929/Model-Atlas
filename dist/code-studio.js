import {importPlan,draftFromPlan,saveImported} from './import-network.js';
import {inspectPython,validLiteral,unwrapPython} from './python-model.js';
import {escapeText as esc,labHref,downloadText,unitIcon} from './model-studio.js';

const drafts=new Map();
export const codeHref=id=>labHref(id)+'&view=code';
export function openModelCode(id,source){
  drafts.set(id,{text:source,parsed:source});location.hash=codeHref(id);
}
const samples={
  residual:`import torch
from torch import nn

class ResidualUnit(nn.Module):
    def __init__(self, channels=16):
        super().__init__()
        self.main = nn.Sequential(
            nn.Conv2d(channels, channels, 3, padding=1),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
            nn.Conv2d(channels, channels, 3, padding=1),
        )
        self.act = nn.ReLU()

    def forward(self, x):
        residual = self.main(x)
        return self.act(residual + x)
`,
  sequential:`from torch import nn

model = nn.Sequential(
    nn.Conv2d(3, 16, kernel_size=3, padding=1),
    nn.ReLU(),
    nn.MaxPool2d(2),
    nn.AdaptiveAvgPool2d((1, 1)),
    nn.Flatten(),
    nn.Linear(16, 4),
)
`};
const argsFor={
  Conv1d:['in_channels','out_channels','kernel_size','stride','padding'],Conv2d:['in_channels','out_channels','kernel_size','stride','padding'],Conv3d:['in_channels','out_channels','kernel_size','stride','padding'],
  Linear:['in_features','out_features','bias'],BatchNorm2d:['num_features','eps','momentum'],LayerNorm:['normalized_shape','eps'],
  Dropout:['p','inplace'],MaxPool2d:['kernel_size','stride','padding'],ReLU:['inplace'],Embedding:['num_embeddings','embedding_dim'],
  MultiheadAttention:['embed_dim','num_heads'],TransformerEncoderLayer:['d_model','nhead','dim_feedforward','dropout'],
  TransformerDecoderLayer:['d_model','nhead','dim_feedforward','dropout'],AdaptiveAvgPool2d:['output_size'],Flatten:['start_dim','end_dim']
};
function graphHTML(nodes){
  if(!nodes.length)return '<p class="code-hint">此入口提供模块声明。选择含 forward 的类或 Sequential 容器可查看数据流。</p>';
  const levels=[],positions=new Map(),rows=[];
  for(const n of nodes){const level=n.inputs.length?1+Math.max(...n.inputs.map(id=>levels[id])):0;levels.push(level);(rows[level]??=[]).push(n);}
  const gapX=190,gapY=94,boxW=164,boxH=59;
  const width=Math.max(...rows.map(r=>r.length))*gapX+16,height=rows.length*gapY+4;
  rows.forEach((r,i)=>r.forEach((n,j)=>positions.set(n.id,{x:(width-gapX*r.length)/2+13+j*gapX,y:11+i*gapY})));
  const edges=nodes.flatMap(n=>n.inputs.map(id=>{
    const p=positions.get(id),q=positions.get(n.id),x1=p.x+boxW/2,x2=q.x+boxW/2,y1=p.y+boxH,y2=q.y-3;
    // Long skips travel along a side rail so they do not pass behind intervening cards.
    if(levels[n.id]-levels[id]>1){const side=Math.min(width-4,Math.max(x1,x2)+boxW/2+8);return `<path d="M${x1} ${y1} v6 H${side} V${y2-7} H${x2} V${y2}"/>`;}
    return `<path d="M${x1} ${y1} C${x1} ${y1+20} ${x2} ${y2-20} ${x2} ${y2}"/>`;
  })).join('');
  return `<div class="flow-viewport" tabindex="0" aria-label="可滚动的数据流图"><div class="code-dag" style="width:${width}px;height:${height}px">
    <svg aria-hidden="true" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="code-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z"/></marker></defs><g marker-end="url(#code-arrow)">${edges}</g></svg>
    ${nodes.map(n=>{const p=positions.get(n.id);return `<button class="dag-node ${n.note?'annotated':''}" style="left:${p.x}px;top:${p.y}px;width:${boxW}px;height:${boxH}px" data-flow-node="${n.id}" title="${esc(n.label)}"><small>#${n.id+1} · L${n.line}</small><strong>${esc(n.label)}</strong></button>`;}).join('')}
    </div></div>`;
}

export function renderCodeStudio(main,model){
  const id=model.id, state=drafts.get(id)||{text:'',parsed:''};drafts.set(id,state);
  main.innerHTML=`<a class="detail-back" href="${labHref(id)}">← 返回 ${esc(model.name)} 实验室</a>
    <header class="studio-header"><div><p class="studio-family">模型实验室</p><h1>从代码生成模块</h1><p>粘贴 Python 模型定义，查看层次、调用关系和对应源码。解析在浏览器本地完成。</p></div></header>
    <section class="code-entry workshop-panel"><div class="assembly-title"><h2><label for="python-source">模型代码</label></h2><div class="lab-tools"><button data-sample="residual">载入残差示例</button><button data-sample="sequential">载入顺序网络</button></div></div>
    <textarea id="python-source" spellcheck="false" autocomplete="off" placeholder="粘贴 nn.Module、nn.Sequential 或 sklearn Pipeline 定义…"></textarea>
    <div class="code-actions"><button class="button primary" data-parse>生成模块图</button><span role="status" id="parse-status"></span></div></section>
    <section class="code-results" hidden><div class="workshop-panel code-board"><div class="assembly-title"><h2>代码结构</h2><label>模型入口 <select id="code-entry-point"></select></label></div>
      <div class="lab-tools code-tabs" role="group" aria-label="结构视图"><button data-tab="tree" aria-pressed="true">模块层次</button><button data-tab="flow" aria-pressed="false">前向数据流</button></div>
      <div id="code-tree"></div><div id="code-flow" hidden><label>查看作用域 <select id="flow-owner"></select></label><div id="dag-host"></div></div><div id="parse-notes"></div><div id="block-transfer"></div></div>
      <aside class="workshop-panel code-inspector"><h2>模块详情</h2><div id="code-inspect"></div></aside></section>`;
  const q=s=>main.querySelector(s),source=q('#python-source'),status=q('#parse-status');
  source.value=state.text;
  let analysis,items=[],flowNodes=[],focused=0,view='tree',owner=0;
  const stale=()=>state.text!==state.parsed;
  const setStatus=(msg,error=false)=>{status.textContent=msg;status.classList.toggle('lab-error',error);};
  function treeRow(n,path,depth){
    const index=items.length;items.push({n,path});
    const family=/conv|linear|embedding/i.test(n.type)?'filter':/relu|silu|gelu|sigmoid|attention|norm/i.test(n.type)?'activation':/pool|mean|sum/i.test(n.type)?'reduce':'shape';
    const title=`${unitIcon(family,n.name)}<strong>${esc(n.name)}</strong><span>${esc(n.type)}</span><small>L${n.line}</small>`;
    if(!n.children.length)return `<li><button class="tree-leaf" data-tree-node="${index}">${title}</button></li>`;
    return `<li><details ${depth<2?'open':''}><summary data-tree-node="${index}">${title}</summary><ol>${n.children.map(c=>treeRow(c,path+'.'+c.name,depth+1)).join('')}</ol></details></li>`;
  }
  function inspect(n,graph=false){
    const params=n.args||[];
    const argRow=(a,i)=>{
      const key=a.key||argsFor[n.type]?.[i]||'参数 '+(i+1);
      return `<div class="arg-row"><label>${esc(key)}${a.editable?`<input data-code-arg="${i}" value="${esc(a.value)}" spellcheck="false">`:`<code>${esc(a.value.length>120?a.value.slice(0,120)+'…':a.value)}</code>`}</label>
      ${a.shown!==a.value?`<small>当前调用传入 · ${esc(a.shown)}</small>`:''}</div>`;};
    const deps=graph&&n.inputs.length?`<p>输入来自 ${n.inputs.map(i=>'#'+(i+1)+' '+esc(flowNodes[i].label)).join('、')}</p>`:'';
    const key=n.type||n.label;
    const declared=graph&&n.module?items.findIndex(item=>item.n===n.module): -1;
    q('#code-inspect').innerHTML=`<h3>${esc(key)}</h3>${graph?'':'<p>'+esc(items[focused].path)+'</p>'}${deps}${n.note?`<p class="node-note">${esc(n.note)}</p>`:''}
      <button class="source-jump" data-jump-line>定位源码 · L${n.line}</button>
      ${declared>=0?'<button class="button" data-show-module>查看模块定义与参数 →</button>':''}
      ${params.length?`<h4>构造参数</h4>${params.map(argRow).join('')}`:''}
      ${params.some(a=>a.editable)?'<button class="button" data-apply-args>应用参数并重建</button>':''}
      <p class="arg-feedback" role="status"></p>
      <details class="code-excerpt"><summary>查看源码片段</summary><pre><code>${esc(state.parsed.slice(n.from,n.to))}</code></pre></details>
      <button class="button" data-download-source>下载当前 .py</button>`;
    q('[data-jump-line]').onclick=()=>{if(stale()){setStatus('源码已有变动，请先重新生成模块图。');return;}source.focus();source.setSelectionRange(n.from,n.to);source.scrollIntoView({block:'center'});};
    if(declared>=0)q('[data-show-module]').onclick=()=>{
      focused=declared;tabs('tree');
      const el=q(`[data-tree-node="${declared}"]`);
      for(let d=el.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;
      el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});
    };
    const apply=q('[data-apply-args]');
    if(apply){apply.disabled=stale();apply.onclick=()=>{
      if(stale())return;
      let next=state.parsed;
      const edits=[...q('#code-inspect').querySelectorAll('[data-code-arg]')].map(el=>({a:params[Number(el.dataset.codeArg)],v:el.value.trim()}));
      if(edits.some(e=>!validLiteral(e.v))){q('.arg-feedback').textContent='请输入数值、布尔值、带引号的字符串或整数元组 / 列表。';return;}
      for(const {a,v} of edits.sort((a,b)=>b.a.from-a.a.from))next=next.slice(0,a.from)+v+next.slice(a.to);
      source.value=state.text=next;parse(analysis.entry,focused);
    };}
    q('[data-download-source]').onclick=()=>downloadText(source.value,'model_variant.py','text/x-python');
  }
  function showFlow(){
    const n=items[owner].n;
    try{flowNodes=analysis.flow(n);}catch(err){flowNodes=[];q('#dag-host').textContent=err.message;return;}
    q('#dag-host').innerHTML=graphHTML(flowNodes);
    if(flowNodes.length)selectFlow(0);else {focused=owner;inspect(n);}
  }
  function selectFlow(i){
    for(const el of q('#dag-host').querySelectorAll('[data-flow-node]'))el.setAttribute('aria-pressed',String(Number(el.dataset.flowNode)===i));
    inspect(flowNodes[i],true);
  }
  function selectTree(i){
    focused=i;
    q('#code-tree [aria-current]')?.removeAttribute('aria-current');
    q(`[data-tree-node="${i}"]`)?.setAttribute('aria-current','true');inspect(items[i].n);
  }
  function tabs(next){
    view=next;
    q('#code-tree').hidden=view!=='tree';q('#code-flow').hidden=view!=='flow';
    for(const b of main.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===view));
    if(view==='tree')selectTree(focused);else showFlow();
  }
  function showTransfer(){
    const panel=q('#block-transfer');
    let plan;
    try{plan=importPlan(analysis);}catch{panel.replaceChildren();return;}
    const dims=plan.input.kind?['n']:['c','h','w'];
    panel.innerHTML=`<h3>用积木继续编辑</h3><p>核对单个样本的输入尺寸，转入后可插入、替换和重排网络层。</p><div class="lab-fields">
      ${dims.map(d=>`<label>${({n:'向量维度',c:'通道 C',h:'示例高度 H',w:'示例宽度 W'})[d]}<input type="number" min="1" step="1" data-import-dim="${d}" value="${plan.input[d]}"></label>`).join('')}
      </div><button class="button" data-transfer>打开积木编辑器 →</button><p role="status" class="lab-error"></p>`;
    q('[data-transfer]').onclick=()=>{
      if(stale()){setStatus('请先重新生成模块图。');return;}
      const input={...plan.input};
      for(const field of panel.querySelectorAll('[data-import-dim]'))input[field.dataset.importDim]=field.valueAsNumber;
      try{const draft=draftFromPlan(plan,input);saveImported(draft);location.hash=labHref(id)+'&view=blocks';}
      catch(error){panel.querySelector('[role=status]').textContent=error.message;}
    };
  }
  function parse(entry,keep=0){
    try{
      source.value=state.text=unwrapPython(source.value);
      const data=inspectPython(source.value,entry);
      analysis=data;state.parsed=state.text=source.value;state.entry=data.entry;
      q('.code-results').hidden=false;
      q('#code-entry-point').innerHTML=data.entries.map(e=>`<option value="${esc(e.key)}" ${e.key===data.entry?'selected':''}>${esc(e.name)}</option>`).join('');
      items=[];
      q('#code-tree').innerHTML='<ol class="module-tree">'+treeRow(data.root,data.root.name,0)+'</ol>';
      const scopes=items.map(({n,path},i)=>({n,path,i})).filter(({n})=>n.forward||['Sequential','Pipeline','make_pipeline'].includes(n.type));
      owner=scopes[0]?.i||0;
      q('#flow-owner').innerHTML=(scopes.length?scopes:[{i:0,path:data.root.name}]).map(d=>`<option value="${d.i}">${esc(d.path)}</option>`).join('');
      q('#parse-notes').innerHTML=data.issues.map(msg=>`<p>${esc(msg)}</p>`).join('');
      focused=Math.min(keep,items.length-1);tabs(view);showTransfer();
      const selected=q(`[data-tree-node="${focused}"]`);
      for(let d=selected?.parentElement?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;
      setStatus('已生成 '+items.length+' 个结构节点。');
    }catch(err){
      analysis=null;state.parsed='';q('.code-results').hidden=true;setStatus(err.message||'无法解析这段代码。',true);
    }
  }
  q('[data-parse]').onclick=()=>parse(state.entry);
  source.oninput=()=>{state.text=source.value;setStatus(stale()?'代码已修改，点击生成模块图以更新。':'');if(q('[data-apply-args]'))q('[data-apply-args]').disabled=stale();};
  source.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();parse(state.entry);}};
  for(const b of main.querySelectorAll('[data-sample]'))b.onclick=()=>{source.value=state.text=samples[b.dataset.sample];view='tree';parse();};
  q('#code-entry-point').onchange=e=>parse(e.target.value);
  q('#flow-owner').onchange=e=>{owner=Number(e.target.value);showFlow();};
  for(const b of main.querySelectorAll('[data-tab]'))b.onclick=()=>tabs(b.dataset.tab);
  q('#code-tree').onclick=e=>{const el=e.target.closest('[data-tree-node]');if(el)selectTree(Number(el.dataset.treeNode));};
  q('#dag-host').onclick=e=>{const el=e.target.closest('[data-flow-node]');if(el)selectFlow(Number(el.dataset.flowNode));};
  if(state.parsed&&state.parsed===state.text)parse(state.entry);
}
