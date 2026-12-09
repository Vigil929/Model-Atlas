import {change,reusable} from './content-store.js';
import {readImported,saveImported} from './import-network.js';
import {openModulePicker} from './module-picker.js';
import {networkFit,networkTypes} from './network-fit.js';
import {attentionTypes,isAttention,attentionRole,keyValueHeads,expandTransformerLayer} from './attention.js';
import {networkParts} from './module-parts.js';
import {figurePanel,bindFigure,networkFigure} from './structure-figure.js';
import {recordUnit,unitTools,bindUnitTools} from './unit-shelf.js';
import {specsFor, blocks, makeBlock, example, analyze, toPython} from './cnn.js';

import {presetNotes} from './architectures.js';
import {studioHeader,bindModelSwitch,unitIcon,renderDesign,escapeText} from './model-studio.js';
const sessions = new Map();
function displayBlock(type){
  const b=blocks[type],u=change('units','net/'+type);
  return u?{...b,name:u.name??b.name,label:u.alias??b.label,hint:u.about??b.hint,group:u.group??b.group}:b;
}
const available=type=>change('units','net/'+type)!==null;
const format = shape => shape.join(' × ');
const count = n => n.toLocaleString('zh-CN');

function restore(id,storageKey) {
  if (sessions.has(storageKey)) return sessions.get(storageKey);
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data?.input && typeof data.input === 'object' && !Array.isArray(data.input) && Array.isArray(data.layers) && data.layers.every(layer => Object.hasOwn(blocks,layer?.type))) return {...data,layers:data.layers.flatMap(l=>expandTransformerLayer({...makeBlock(l.type),...l},makeBlock))};
  } catch { /* The editor also works in a memory-only session. */ }
  return example(id);
}

function numberFields(specs, values, scope) {
  return Object.entries(specs || {}).map(([key,[label,min,max,,choices]]) => `<label>${label}
    ${choices?`<select data-field="${key}" data-scope="${scope}">${Object.entries(choices).map(([val,text])=>`<option value="${val}" ${Number(val)===values[key]?'selected':''}>${text}</option>`).join('')}</select>`:`<input type="number" data-field="${key}" data-scope="${scope}" step="1" min="${min}" max="${max}" required value="${Number.isFinite(values[key]) ? values[key] : ''}">`} </label>`).join('');
}

function innerOnly(type,key){
  return type==='residual'?['secondK','finalAct'].includes(key):['down','up','bridge'].includes(type)&&['act','k1','k2'].includes(key);
}
function partsHTML(parts,layer,i){
  return '<ol>'+parts.map(p=>{
    const spec=blocks[layer.type].fields?.[p.field];
    const field=spec?.[4]?`<label>${spec[0]} <select data-inner="${p.field}" data-layer="${i}">${Object.entries(spec[4]).map(([v,t])=>`<option value="${v}" ${Number(v)===layer[p.field]?'selected':''}>${t}</option>`).join('')}</select></label>`:
      spec?`<button class="field-link" data-focus-field="${p.field}" data-layer="${i}">调节${spec[0]} →</button>`:'';
    return `<li><strong>${escapeText(p.name)}</strong>${p.detail?`<p>${escapeText(p.detail)}</p>`:''}${field}${p.children?.length?partsHTML(p.children,layer,i):''}</li>`;
  }).join('')+'</ol>';
}
export function renderLab(main,model,models,view) {
  if (!model) {main.innerHTML='<div class="page-heading"><div><h1>未找到实验模型</h1><a class="button" href="#models">返回模型库</a></div></div>';return;}
  if (view==='code') {
    const loading=document.createElement('p');loading.textContent='正在载入 Python 解析器…';main.replaceChildren(loading);
    import('./code-studio.js').then(({renderCodeStudio})=>{if(loading.isConnected)renderCodeStudio(main,model);})
      .catch(()=>{if(loading.isConnected)loading.textContent='代码解析器未能载入，请刷新后重试。';});
    return;
  }
  const imported=view==='blocks'?readImported():null;
  if(view==='blocks'&&!imported){main.innerHTML='<h1>导入的积木</h1><a class="button" href="#lab?view=code">粘贴代码并生成模块</a>';return;}
  const template=model.labTemplate||model.id;
  if (!imported&&!Object.hasOwn(presetNotes,template)) return renderDesign(main,model,models);
  const id=model.id, baseline=imported?imported.base:example(template), baselineSize=analyze(baseline).total;
  const storageKey=id==='cnn'?'atlas-cnn-draft-v1':'atlas-network-v1-'+id+(model.labTemplate?'-'+template:'');
  let draft = imported?structuredClone(imported.draft):restore(template,storageKey);
  const imageTypes=['conv','separable','se','cbam','relu','gelu','silu','norm','pool','avgpool','gap','flatten','linear','dropout'];
  const attentionLab=!imported&&['transformer','vit'].includes(template);
  const types=[...new Set([...(attentionLab?attentionTypes:[]),...baseline.layers.map(l=>l.type),
    ...(template==='pointnet'?['pointmean','pointmax']:[]),
    ...(['rnn','gru','lstm'].includes(template)?['rnn','gru','lstm']:[]),
    ...(baseline.input.kind?['relu','gelu','silu','linear','dropout']:imageTypes)])].filter(available);
  const requestedRole=['self','causal','cross'].indexOf(new URLSearchParams(location.hash.split('?')[1]).get('attention'));
  const linkedSlot=attentionLab&&requestedRole>=0?draft.layers.findIndex(l=>isAttention(l.type)&&l.role===requestedRole):-1;
  let selected = attentionLab?linkedSlot:draft.layers.length?0:-1;
  const pairedAt=i=>draft.input.kind==='pair'&&draft.layers.slice(0,i).every(l=>l.type!=='targetSequence');
  const blockTitle=(l,i)=>isAttention(l.type)?attentionRole(l,pairedAt(i)):l.type==='ffn'&&pairedAt(i)?(l.target?'解码器 FFN':'编码器 FFN'):displayBlock(l.type).name;
  const paletteTile=type=>{const b=displayBlock(type);return `<button draggable="true" data-add="${type}" class="palette-block tone-${b.group}">${unitIcon(b.group,b.label)}<span><strong>${escapeText(b.label)}</strong><small>${escapeText(b.name)}</small><small class="quick-fit"></small></span><b aria-hidden="true">+</b></button>`;};
  let insertAt=null;
  const position=()=>insertAt===null?draft.layers.length:Math.min(insertAt,draft.layers.length);
  let undo;
  main.innerHTML = (imported?`<a class="detail-back" href="#lab?model=${id}&amp;view=code">← 返回代码结构</a><header class="studio-header"><div><a class="unit-shelf-link" href="#lab-units">☆ 实验室单元收藏夹</a><p class="studio-family">模型实验室</p><h1>导入的顺序网络</h1><p>基线来自你粘贴的代码。修改积木后可以导出新的 PyTorch 定义。</p></div></header>`:studioHeader(model,models,model.labTemplate?(model.summary||presetNotes[template]):presetNotes[template]))+`
    <div class="lab-layout figure-layout"><div class="lab-side">${figurePanel}
      <aside class="lab-library workshop-panel">${attentionLab?`<details class="attention-library" ${matchMedia('(min-width:1001px)').matches?'open':''}><summary>模块库 · 注意力与网络层</summary>`:'<h2>模块库</h2>'}<p>选择位置后可点击加入，也可拖到层前。${attentionLab?'拖到注意力卡片内可替换机制。':''}</p>
        <button class="button" data-author-new="modules">创建可复用模块</button><label class="quick-position">插入位置<select data-insert-position></select></label><button class="button browse-all" data-act="browse">查看全部模块与接入条件 →</button>
        ${attentionLab?`<h3 class="palette-heading">注意力</h3><div class="lab-palette">${attentionTypes.filter(available).map(paletteTile).join('')}</div><h3 class="palette-heading">网络层与张量操作</h3>`:''}
        <div class="lab-palette">${types.filter(t=>!attentionLab||!isAttention(t)).map(paletteTile).join('')}</div>
        <a class="text-link" href="#model/${id}">阅读 ${escapeText(model.name)} 原理 ↗</a>${attentionLab?'</details>':''}
      </aside></div>
      <div class="lab-work">
        <section class="workshop-panel assembly"><header class="assembly-title"><h2>网络结构</h2><button class="mobile-figure-link">查看完整图 ↗</button>
          <div class="lab-tools"><button class="add-primary" data-act="browse">＋ 添加模块</button><button data-act="blank">从空白开始</button><button data-act="example">还原模型基线</button><button data-act="undo" disabled>撤销操作</button></div></header>
          <div class="flow-strip" aria-label="模块导航"></div>
          <div class="input-block"><div class="input-title"><h3>${({vector:'输入向量',seq:'输入序列',pair:'源与目标词元',points:'输入点集'})[baseline.input.kind]||'输入图像'}</h3><small>单个样本</small></div><div class="lab-fields" id="lab-input"></div><p class="lab-error" id="input-error"></p></div>
          <ol class="lab-chain" id="lab-chain" aria-label="按执行顺序排列的网络层"></ol>
          <div class="lab-drop-end" data-end>从模块库添加，或拖到这里追加一层</div>
        </section>
        <section class="workshop-panel lab-result"><h2>组装结果</h2>
          <div class="lab-metrics" aria-live="polite"><div><small>输出形状（单样本）</small><strong id="lab-output"></strong></div><div><small>可训练参数</small><strong id="lab-params"></strong></div></div>
          <p id="lab-delta"></p><p id="lab-status" role="status"></p>
          <div class="lab-export"><button class="button primary" data-act="export">下载 PyTorch 模型 (.py)</button>
          <button class="button" data-act="inspect-code">把当前模型代码转成模块图</button><details id="lab-source"><summary>查看代码</summary><pre><code></code></pre></details></div>
        </section>
      </div>
    </div>`;
  if(!imported)bindModelSwitch(main);
  const host = main.querySelector('.lab-layout');
  const find = s => host.querySelector(s);
  const chain = find('#lab-chain');
  let drag = null;
  bindUnitTools(host);
  const figure=bindFigure(host,imported?'导入的顺序网络':model.name,i=>{
    selected=i;draw();const b=chain.querySelector('[data-edit="'+i+'"]');b.focus({preventScroll:true});b.scrollIntoView({block:'center',behavior:'instant'});
  });
  function browse(index,replace=false,initialSearch=''){
    const names=draft.layers.map(blockTitle),base=analyze(draft);
    const choices=[...new Set([...types,...networkTypes])].filter(available);
    const recipes=new Map(reusable().filter(([,u])=>u.recipe?.length&&u.recipe.every(item=>{const type=item.type||item;return networkTypes.includes(type)&&available(type);})));
    function recipeFit(u,i){
      const layers=[...draft.layers],added=[];if(replace)layers.splice(i,1);
      let fit;
      for(const item of u.recipe){
        const type=item.type||item;
        fit=networkFit({...draft,layers},i+added.length,type,false,typeof item==='object'?item:null);
        if(fit.state==='no')return {...fit,reason:displayBlock(type).name+' · '+fit.reason};
        layers.splice(i+added.length,0,fit.layer);added.push(fit.layer);
      }
      return {...fit,added,reason:u.recipe.map(item=>displayBlock(item.type||item).name).join(' → ')+'。'+fit.reason};
    }
    openModulePicker(main,{index,replace,names,initialSearch,
      describe(i){
        const dims=i?base.rows[i-1]?.shape:base.rows[0]?.input;
        return {left:(i?names[i-1]:'模型输入')+(dims?' · '+format(dims):''),right:(replace?names[i+1]:names[i])||'模型输出'};
      },
      candidates(i){return choices.map(type=>{const b=displayBlock(type);return {key:type,docKey:'net/'+type,name:b.name,label:b.label,group:b.group,source:types.includes(type)?'本模型模块库':'共享模块库',...networkFit(draft,i,type,replace)};}).concat([...recipes].map(([key,u])=>({key,name:u.name,label:u.alias||'组合模块',group:u.group,source:'自建模块',...recipeFit(u,i)})));},
      apply(type,i){
        if(recipes.has(type)){
          const fit=recipeFit(recipes.get(type),i);if(!fit.added)return;
          remember();draft.layers.splice(i,replace?1:0,...fit.added.map(l=>({...l,recipe:type})));selected=i;
          recordUnit(type,id);for(const layer of fit.added)recordUnit('net/'+layer.type,id);
          edited();return;
        }
        if(replace)swapLayer(i,type);else {insertAt=i===draft.layers.length?null:i+1;insert(type,i);}}
    });
  }
  function updateFits(){
    for(const tile of host.querySelectorAll('[data-add]')){
      const fit=networkFit(draft,position(),tile.dataset.add);
      tile.dataset.fit=fit.state;tile.title=fit.reason;
      tile.querySelector('.quick-fit').textContent=({ok:'可接入',adjust:'需配套',no:'不兼容'})[fit.state];
      tile.setAttribute('aria-label',blocks[tile.dataset.add].name+'。'+fit.reason);
    }
    for(const select of chain.querySelectorAll('[data-attention-swap],.editing [data-swap]')){
      const i=Number(select.dataset.attentionSwap??select.dataset.swap);
      for(const opt of select.options){
        const fit=networkFit(draft,i,opt.value,true);
        opt.disabled=opt.value!==draft.layers[i].type&&fit.state==='no';opt.title=fit.reason;
      }
    }
  }
  function persist() {
    if(imported){saveImported(baseline,draft);return;}
    sessions.set(storageKey,draft);
    try { localStorage.setItem(storageKey, JSON.stringify(draft)); } catch { /* Keep sessionDraft. */ }
  }
  function refresh() {
    const result = analyze(draft);
    figure(networkFigure(draft,result,blockTitle),selected);
    find('#input-error').textContent = result.inputError;
    for (const input of host.querySelectorAll('input')) input.setAttribute('aria-invalid', String(!input.validity.valid));
    result.rows.forEach((row,i) => {
      const node = chain.children[i];
      const layer=draft.layers[i];
      if(isAttention(layer.type)){
        const dim=row.input?.at(-1),heads=layer.heads,kv=keyValueHeads(layer);
        const origin=layer.role===2?'Q ← 目标序列　K、V ← 编码器输出':layer.role===1?'Q、K、V ← '+(pairedAt(i)?'目标序列':'输入词元')+'，只读当前位置及以前':pairedAt(i)?'Q、K、V ← 源序列':'Q、K、V ← 输入词元';
        node.querySelector('[data-attn-wiring]').textContent=origin;
        node.querySelector('[data-attn-heads]').textContent=[`Q 头 ${heads??'—'} · K/V 头 ${kv??'—'}`,dim&&heads&&dim%heads===0?'每头 '+dim/heads+' 维':'',layer.type==='sliding'?'窗口半径 '+layer.radius:'',layer.pre?'Pre-LN':'Post-LN'].filter(Boolean).join(' · ');
      }
      node.classList.toggle('invalid', Boolean(row.error));
      const detail=node.querySelector('[data-part-list]');
      if(detail)detail.innerHTML=partsHTML(networkParts(draft.layers[i],row),draft.layers[i],i);
      const dimensions=shape=>pairedAt(i)&&shape.length===3?'源、目标各 '+format(shape.slice(1)):format(shape);
      node.querySelector('.tensor-line').textContent = row.shape
        ? `${dimensions(row.input)} → ${dimensions(row.shape)}` : row.error || '等待上游尺寸修正';
      node.querySelector('.block-params').textContent = row.shape ? count(row.params) + ' 参数' : '';
    });
    const diff=result.total-baselineSize;
    find('#lab-delta').textContent=result.ready ? `基线 ${count(baselineSize)} 个参数 · 当前差值 ${diff>0?'+':''}${count(diff)}` : '';
    find('#lab-output').textContent = result.ready ? format(result.shape) : '—';
    find('#lab-params').textContent = result.ready ? count(result.total) : '—';
    const badIndex = result.rows.findIndex(row => row.error);
    find('#lab-status').textContent = result.inputError ? '请修正输入尺寸。' : badIndex >= 0
      ? `第 ${badIndex+1} 层需要调整。${result.rows[badIndex].error}`
      : result.ready ? `${draft.layers.length} 层已连通。导出的模型保留批次维 N。`
      : result.pending || '选择一个模块，开始搭建网络。';
    find('[data-act="export"]').disabled = !result.ready;
    find('[data-act="inspect-code"]').disabled = !result.ready;
    find('#lab-source code').textContent = result.ready ? toPython(draft,result) : '完成有效连接后可查看模型代码。';
    find('[data-act="undo"]').disabled = !undo;
    updateFits();
  }
  function draw() {
    find('#lab-input').innerHTML = numberFields(specsFor(draft.input),draft.input,'input');
    find('[data-insert-position]').innerHTML=draft.layers.map((l,i)=>`<option value="${i}">第 ${i+1} 层 ${escapeText(blockTitle(l,i))} 前</option>`).join('')+'<option value="end">网络末尾</option>';
    find('[data-insert-position]').value=position()===draft.layers.length?'end':String(position());
    find('.flow-strip').innerHTML=draft.layers.map((layer,i)=>`<button class="flow-stop tone-${blocks[layer.type].group}" data-jump="${i}" aria-label="编辑第 ${i+1} 层 ${escapeText(blockTitle(layer,i))}">${escapeText(blockTitle(layer,i))}${isAttention(layer.type)?' · '+escapeText(displayBlock(layer.type).name):''}</button>`).join('');
    chain.innerHTML = draft.layers.map((layer,i) => {
      const b = displayBlock(layer.type);
      const active = i === selected;
      const attention=isAttention(layer.type);
      const options=list=>list.filter(t=>available(t)||t===layer.type).map(t=>`<option value="${t}" ${layer.type===t?'selected':''} ${attention&&layer.role===2&&t==='sliding'?'disabled':''}>${escapeText(displayBlock(t).name)} · ${escapeText(displayBlock(t).label)}</option>`).join('');
      const attentionPicker=attention?`<div class="attention-slot"><div><p data-attn-wiring></p><small data-attn-heads></small></div><label>替换注意力<select data-attention-swap="${i}"><optgroup label="注意力机制">${options(attentionTypes)}</optgroup><optgroup label="替换整块为其他网络层">${options(types.filter(t=>!isAttention(t)))}</optgroup></select></label></div>`:'';
      const swap=attention?'':`<label class="swap-label">替换模块<select data-swap="${i}">${options([...new Set([layer.type,...types])])}</select></label>`;
      return `<li class="network-block tone-${b.group}${active ? ' editing' : ''}" data-row="${i}">
        <div class="block-main"><button class="block-select" draggable="true" data-edit="${i}" aria-controls="layer-editor-${i}" aria-expanded="${active}">
          ${unitIcon(b.group,b.label)}<span class="block-index">${i+1}</span><span class="block-name"><strong>${escapeText(blockTitle(layer,i))}</strong><small>${escapeText((attention?b.name+' · ':'')+b.label)}${layer.recipe&&change('units',layer.recipe)?.name?' · '+escapeText(change('units',layer.recipe).name):''}</small></span></button>
          <div class="block-tools"><button data-act="pick-after" data-i="${i}" aria-label="在第 ${i+1} 层后添加模块" title="在后面添加">＋</button>${[['up','↑','上移',i===0],['down','↓','下移',i===draft.layers.length-1],['remove','×','移除',false]].map(([act,char,label,disabled]) => `<button data-act="${act}" data-i="${i}" aria-label="${label}第 ${i+1} 层 ${escapeText(b.name)}" title="${label}" ${disabled?'disabled':''}>${char}</button>`).join('')}</div></div>
        ${attentionPicker}<div class="block-shape"><span class="tensor-line"></span><small class="block-params"></small></div>
        <div id="layer-editor-${i}" class="block-editor" ${active?'':'hidden'}>${active && networkParts(layer).length ? '<details class="block-anatomy"><summary>展开子模块</summary><div data-part-list></div></details>' : ''}<p>${escapeText(b.hint)}${attention?` <a href="https://arxiv.org/abs/${b.paper}" target="_blank" rel="noopener">论文 ↗</a>`:''}</p>${swap}${b.fields ? `<div class="lab-fields">${numberFields(Object.fromEntries(Object.entries(b.fields).filter(([key])=>!innerOnly(layer.type,key)&&(key!=='target'||pairedAt(i)))),layer,i)}</div>` : ''}</div>
      </li>`;
    }).join('');
    if(selected>=0)chain.querySelector(`#layer-editor-${selected}`)?.insertAdjacentHTML('beforeend',`<button class="browse-replacements" data-act="alternatives" data-i="${selected}">比较可替换模块 →</button>`);
    if(selected>=0)chain.querySelector('#layer-editor-'+selected)?.insertAdjacentHTML('beforeend',unitTools('net/'+draft.layers[selected].type));
    refresh();
  }
  function remember() {
    undo = {draft:structuredClone(draft),selected};
  }
  function edited() {
    draw();
    persist();
    if (selected >= 0) chain.querySelector(`[data-edit="${selected}"]`)?.focus({preventScroll:true});
  }
  function insert(type,index) {
    const fit=networkFit(draft,index,type);
    if(fit.state==='no'){browse(index,false,blocks[type].name);return;}
    remember();
    draft.layers.splice(index,0,fit.layer);
    recordUnit('net/'+type,id);
    selected = index;
    edited();
  }
  function move(from,to) {
    if (from === to) return;
    remember();
    const [layer] = draft.layers.splice(from,1);
    draft.layers.splice(to,0,layer);
    selected = to;
    edited();
  }
  function swapLayer(index,type){
    const fit=networkFit(draft,index,type,true);
    if(fit.state==='no'){browse(index,true);return;}
    remember();selected=index;
    if(draft.layers[index].type!==type)recordUnit('net/'+type,id);
    draft.layers[index]=fit.layer;
    draw();persist();chain.querySelector(`[${isAttention(type)?'data-attention-swap':'data-swap'}="${index}"]`)?.focus({preventScroll:true});
  }
  host.addEventListener('change',event=>{
    if(event.target.matches('[data-insert-position]')){insertAt=event.target.value==='end'?null:Number(event.target.value);updateFits();return;}
    if(event.target.matches('[data-inner]')){
      const el=event.target,i=Number(el.dataset.layer),key=el.dataset.inner;
      remember();draft.layers[i][key]=Number(el.value);
      const linked=chain.querySelector(`[data-scope="${i}"][data-field="${key}"]`);if(linked)linked.value=el.value;
      refresh();persist();chain.querySelector(`[data-layer="${i}"][data-inner="${key}"]`)?.focus({preventScroll:true});return;
    }
    if(event.target.matches('select[data-field]')){
      const {scope,field}=event.target.dataset;
      remember();draft.layers[Number(scope)][field]=Number(event.target.value);
      if(['role','target'].includes(field)){draw();persist();chain.querySelector(`[data-scope="${scope}"][data-field="${field}"]`)?.focus({preventScroll:true});return;}
      refresh();persist();return;
    }
    const el=event.target;
    if(!el.matches('[data-swap],[data-attention-swap]'))return;
    swapLayer(Number(el.dataset.attentionSwap??el.dataset.swap),el.value);
  });
  host.addEventListener('focusin', event => {
    if (event.target.matches('input[data-field]')) event.target.dataset.initial = event.target.value;
  });
  host.addEventListener('input', event => {
    const input = event.target;
    if (!input.matches('input[data-field]')) return;
    if ('initial' in input.dataset) { remember(); delete input.dataset.initial; }
    const target = input.dataset.scope === 'input' ? draft.input : draft.layers[Number(input.dataset.scope)];
    target[input.dataset.field] = input.value === '' ? null : input.valueAsNumber;
    refresh();
    persist();
  });
  host.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.focusField) {
      chain.querySelector(`[data-field="${button.dataset.focusField}"][data-scope="${button.dataset.layer}"]`)?.focus();return;
    }
    if (button.hasAttribute('data-jump')){
      selected=Number(button.dataset.jump);draw();
      const current=chain.querySelector(`[data-edit="${selected}"]`);
      current.focus({preventScroll:true});current.scrollIntoView({block:'center'});return;
    }
    if (button.dataset.add) { insert(button.dataset.add,position()); return; }
    if (button.hasAttribute('data-edit')) {
      const index = Number(button.dataset.edit);
      selected = selected === index ? -1 : index;
      draw();
      chain.querySelector(`[data-edit="${index}"]`).focus({preventScroll:true});
      return;
    }
    const i = Number(button.dataset.i);
    switch (button.dataset.act) {
      case 'browse':browse(position());break;
      case 'pick-after':browse(i+1);break;
      case 'alternatives':browse(i,true);break;
      case 'up': move(i,i-1); break;
      case 'down': move(i,i+1); break;
      case 'remove':
        remember(); draft.layers.splice(i,1);
        selected = Math.min(i,draft.layers.length-1); edited();
        if (selected < 0) find('[data-act="browse"]').focus({preventScroll:true});
        break;
      case 'example':
      case 'blank':
        remember(); draft = structuredClone(baseline);
        if (button.dataset.act === 'blank') draft.layers = [];
        selected = draft.layers.length ? 0 : -1; edited(); break;
      case 'undo':
        if (undo) { draft = undo.draft; selected = undo.selected; undo = null; edited(); }
        break;
      case 'inspect-code': {
        const code=toPython(draft);if(code)import('./code-studio.js').then(m=>{if(host.isConnected)m.openModelCode(id,code);});break;
      }
      case 'export': {
        const code = toPython(draft);
        if (!code) break;
        const url = URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));
        const a = document.createElement('a'); a.href = url; a.download = imported?'imported_network.py':'atlas_'+id+'.py'; a.click();
        setTimeout(() => URL.revokeObjectURL(url),1000); break;
      }
    }
  });
  function clearDrop() {
    host.querySelector('.drop-before')?.classList.remove('drop-before');host.querySelector('.drop-replace')?.classList.remove('drop-replace');
    host.querySelector('.drop-guide')?.remove();const marked=host.querySelector('[data-drop-fit]');if(marked)delete marked.dataset.dropFit;
  }
  function dragFit(target,index,replace){
    const key=index+'/'+replace;
    if(drag.preview?.key!==key)drag.preview={key,fit:networkFit(draft,index,drag.type,replace)};
    const fit=drag.preview.fit;
    if(target.dataset.dropFit!==fit.state){
      clearDrop();target.dataset.dropFit=fit.state;
      const note=document.createElement('span');note.className='drop-guide';
      note.textContent=fit.state==='ok'?(replace?'松手替换':'松手插入')+' · '+fit.ports:fit.reason;target.append(note);
    }
    return fit.state!=='no';
  }
  function dropPicker(event){return drag?.type&&isAttention(drag.type)?event.target.closest('.attention-slot')?.querySelector('[data-attention-swap]'):null;}
  host.addEventListener('dragstart', event => {
    const source = event.target.closest('[data-add],[data-edit]');
    if (!source) return;
    drag = source.dataset.add ? {type:source.dataset.add} : {from:Number(source.dataset.edit)};
    event.dataTransfer.effectAllowed = drag.type ? 'copy' : 'move';
    event.dataTransfer.setData('text/plain',source.textContent.trim());
  });
  host.addEventListener('dragover', event => {
    const target = event.target.closest('[data-row],[data-end]');
    if (!drag || !target) { clearDrop(); return; }
    const picker=dropPicker(event);
    if(picker){
      if(!dragFit(picker.closest('.attention-slot'),Number(picker.dataset.attentionSwap),true))return;
      event.preventDefault();event.dataTransfer.dropEffect='copy';picker.closest('.attention-slot').classList.add('drop-replace');return;
    }
    if(drag.type&&!dragFit(target,target.hasAttribute('data-row')?Number(target.dataset.row):draft.layers.length,false))return;
    event.preventDefault();
    event.dataTransfer.dropEffect = drag.type ? 'copy' : 'move';
    if(!drag.type)clearDrop();target.classList.add('drop-before');
  });
  host.addEventListener('drop', event => {
    const target = event.target.closest('[data-row],[data-end]');
    if (!drag || !target) return;
    event.preventDefault();
    const picker=dropPicker(event);
    if(picker){
      clearDrop();if(picker.querySelector(`option[value="${drag.type}"]`)?.disabled===false)swapLayer(Number(picker.dataset.attentionSwap),drag.type);
      drag=null;return;
    }
    const before = target.hasAttribute('data-row') ? Number(target.dataset.row) : draft.layers.length;
    clearDrop();
    if (drag.type) insert(drag.type,before);
    else move(drag.from, before > drag.from ? before-1 : before);
    drag = null;
  });
  host.addEventListener('dragend', () => { drag = null; clearDrop(); });
  draw();
  if(linkedSlot>=0)requestAnimationFrame(()=>{
    const picker=host.querySelector(`[data-attention-swap="${linkedSlot}"]`);
    if(picker?.isConnected){picker.focus({preventScroll:true});picker.scrollIntoView({block:'center'});}
  });
}
