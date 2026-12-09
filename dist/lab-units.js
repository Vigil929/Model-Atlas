import {blocks} from './cnn.js';
import {networkTypes} from './network-fit.js';
import {standardParts,designPorts,portNames} from './design-ports.js';
import {architectureOf,extra} from './model-studio.js';
import {escapeText as esc,unitIcon} from './module-picker.js';
import {shelf,toggleUnit,unitHref} from './unit-shelf.js';
import {unitNotes,sharedNotes,standardNotes,standardAbout} from './unit-notes.js';
import {stageTradeoff} from './stage-notes.js';

import {allChanges,moduleGroups} from './content-store.js';
const purposes=[
  [/注意力|移位窗口|自注意|门控注意力/,'attention'],[/梯度|反向传播|正则|惩罚|损失|目标函数|训练|优化|监督|调参|微调|蒸馏|参数更新|价值更新|剪切更新/,'training'],
  [/采样|探索|近邻检索|抽样|随机化/,'sampling'],[/融合|合并|跳接|分支|捷径|密集连接/,'branch'],
  [/树|森林|分裂|分割点|投票|叶节点/,'tree'],[/记忆|状态更新|世界模型|回放|缓存/,'memory'],[/池化|汇总|聚合|均值|降采样|最大聚合/,'reduce'],
  [/归一化|激活|标准化|缩放/,'activation'],[/预测|输出|决策|排序|解码|打分|读出|筛选/,'output'],
  [/卷积|编码|投影|映射|提取|特征|传播|网络|骨干/,'filter'],[/输入|拼接|分块|数据|坐标|变换|嵌入/,'shape']
];
const portLabel=t=>t==='same'?'同类特征':portNames[t];
export function catalogUnits(models,state={}){
  const list=new Map();
  for(const type of networkTypes){
    const b=blocks[type];
    list.set('net/'+type,{name:b.name,alias:b.label,group:b.group,source:'张量网络',about:b.hint,notes:unitNotes[type],kind:'网络层'});
  }
  for(const n of [...standardParts,...extra,...[...models.values()].flatMap(m=>architectureOf(m).filter(n=>n.control))]){
    const m=models.get(n.source),p=designPorts(n),io=p.input.map(portLabel).join(' / ')+' → '+portLabel(p.output);
    const id=n.key.split('/')[1],notes=m?null:standardNotes[id]||unitNotes[n.key]||unitNotes[sharedNotes[id]||id];
    const choices=n.control.label+'可选「'+n.control.values.join('」「')+'」。';
    const trade=m?(stageTradeoff(n.key)||['可独立替换此步骤并比较变体。','效果取决于输入接口和实验验证。']):null;
    const how=m?'在「'+m.name+'」中选择此步骤。'+choices+(p.extra||''):notes[1];
    list.set(n.key,{name:n.name,alias:n.short||n.control.label,group:n.group||purposes.find(([pattern])=>pattern.test(n.name))?.[1]||'other',source:m?.name||(n.short?'共享机制':'实验组件'),model:m?.id,
      about:n.short?(standardAbout[id]||blocks[sharedNotes[id]||id].hint):n.description.replace(/\[\d+\]/g,''),io,kind:m?'模型步骤':'共享组件',
      notes:m?[m.name+' 的「'+n.name+'」环节，主要输入为'+p.input.map(portLabel).join('或')+'。',how,...trade]:[notes[0],how+(n.short?' '+choices:''),...notes.slice(2)]});
  }
  for(const [key,entry] of Object.entries(state)){
    if(!key.startsWith('custom/')&&!key.startsWith('child/'))continue;
    const original=list.get('extra/custom');
    const child=key.startsWith('child/');
    list.set(key,{...original,name:entry.name||'未命名单元',about:entry.config||original.about,parts:entry.parts,source:child?'我的自定义子模块':'我的自定义模块',kind:'自定义',notes:[...original.notes]});
  }
  for(const [key,patch] of allChanges('units')){
    if(patch===null){list.delete(key);continue;}
    if(list.has(key)||patch.created)list.set(key,{name:'未命名单元',alias:'',group:'other',about:'',source:'自行创建',kind:'资料单元',notes:['','','',''],...list.get(key),...patch});
  }
  for(const u of list.values())if(u.kind==='可拼装模块'){
    u.io=(portLabel(u.inputPort)||'接口待定义')+' → '+(portLabel(u.outputPort)||'同类特征');
  }
  return list;
}
function recipeHtml(unit){
  if(!unit.recipe?.length)return '';
  const rows=unit.recipe.map(item=>{
    const block=blocks[item.type||item];if(!block)return '';
    const settings=Object.entries(block.fields||{}).filter(([key])=>Object.hasOwn(item,key)).map(([key,[label,,,,choices]])=>label+' '+(choices?.[item[key]]??item[key]));
    return `<li><strong>${esc(block.name)}</strong> ${esc(settings.join(' · '))}</li>`;
  });
  return '<h2>网络层组合</h2><ol>'+rows.join('')+'</ol>';
}
const labels=['适用场景','怎么用','优点','缺点'];
export function renderUnits(main,models,params){
  let panel=params.get('tab')||'all',kind=params.get('kind')||'',source=params.get('source')||'',group=params.get('group')||'',term=params.get('q')||'',limit=30;
  const state=shelf(),units=catalogUnits(models,state),key=params.get('unit'),focused=units.get(key);
  const facts=u=>`<dl class="unit-facts">${['作用',...labels].map((label,i)=>`<div><dt>${label}</dt><dd>${esc([u.about,...u.notes][i])}</dd></div>`).join('')}</dl>`;
  const star=k=>`<button class="unit-star" data-star="${esc(k)}" aria-label="${state[k]?.saved?'取消收藏':'收藏'} ${esc(units.get(k).name)}" aria-pressed="${Boolean(state[k]?.saved)}">${state[k]?.saved?'★ 已收藏':'☆ 收藏'}</button>`;
  const children=parts=>parts?.length?`<ol>${parts.map(p=>`<li><strong>${esc(p.name)}</strong> ${esc(p.detail)}${children(p.children)}</li>`).join('')}</ol>`:'';
  const sourceLinks=(k,u)=>[...new Set([...(state[k]?.sources||[]),...(u.model?[u.model]:[])])].filter(id=>models.has(id)).map(id=>`<a href="#lab?model=${encodeURIComponent(id)}">打开 ${esc(models.get(id).name)} 实验室 ↗</a>`).join('');
  function card(k,u,detail=false){
    if(!detail)return `<article class="unit-card unit-tile workshop-panel tone-${esc(u.group)}"><header>${unitIcon(u.group,u.name)}<div><small>${esc(u.source)} · ${esc(u.alias||u.kind)}</small><h2><a href="${unitHref(k)}">${esc(u.name)}</a></h2></div>${star(k)}</header><p>${esc(u.about)}</p><footer><span>${esc(u.kind)}</span><span class="unit-read">用法与优缺点 ↗</span></footer></article>`;
    return `<article class="unit-card workshop-panel tone-${u.group}"><header>${unitIcon(u.group,u.name)}<div><small>${esc(u.source)} · ${esc(u.alias)}</small><h1>${esc(u.name)}</h1></div>${star(k)}</header>${u.io?`<p class="unit-io">${esc(u.io)}</p>`:''}${facts(u)}${recipeHtml(u)}${u.settings?.length?`<p>可选配置 · ${esc(u.settings.join(' / '))}</p>`:''}${u.parts?.length?'<h2>内部操作</h2>'+children(u.parts):''}<footer>${sourceLinks(k,u)}<button class="button" data-author-edit="units" data-id="${esc(k)}">编辑内容</button><button class="button editor-delete" data-author-delete="units" data-id="${esc(k)}">删除</button></footer></article>`;
  }
  if(key){
    main.innerHTML=`<a class="detail-back" href="#lab-units">← 实验室单元收藏夹</a>${focused?card(key,focused,true):'<h1>未找到这个单元</h1>'}`;
    main.querySelector('[data-star]')?.addEventListener('click',()=>{toggleUnit(key);renderUnits(main,models,params);main.querySelector('[data-star]').focus();});return;
  }
  main.innerHTML=`<div class="page-heading"><div><h1>实验室单元收藏夹</h1><p>查阅模块的接法与取舍。在实验室里添加或替换过的单元，会记在此浏览器的“添加过”中。</p></div><div class="author-buttons"><button class="button primary" data-author-new="units">＋ 新增单元</button><button class="button" data-author-new="modules">＋ 新增模块</button></div></div>
    <section class="unit-controls workshop-panel"><div class="unit-tabs" role="group" aria-label="单元范围"></div><div class="unit-search"><label>搜索单元<input type="search" placeholder="例如 GQA、随机森林、跳接"></label>${[['kind','类型','全部类型'],['source','来源','全部来源'],['group','功能','全部功能']].map(([field,label,all])=>`<label>${label}<select data-filter="${field}"><option value="">${all}</option>${[...new Set([...units.values()].map(u=>u[field]))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'zh-CN')).map(v=>`<option value="${esc(v)}">${esc(field==='group'?moduleGroups[v]||v:v)}</option>`).join('')}</select></label>`).join('')}<button class="button" data-clear>清除筛选</button></div></section>
    <p class="unit-count" role="status"></p><div class="unit-grid"></div><button class="button unit-more" hidden>显示更多</button>`;
  const q=s=>main.querySelector(s);
  const eligible=(k,tab)=>tab==='saved'?state[k]?.saved:tab==='added'?state[k]?.added:true;
  function draw(){
    q('.unit-tabs').innerHTML=Object.entries({all:'全部单元',added:'添加过',saved:'我的收藏'}).map(([v,t])=>`<button data-tab="${v}" aria-pressed="${v===panel}">${t}<small>${[...units.keys()].filter(k=>eligible(k,v)).length}</small></button>`).join('');
    let rows=[...units].filter(([k,u])=>eligible(k,panel)&&(!kind||u.kind===kind)&&(!source||u.source===source)&&(!group||u.group===group)&&[u.name,u.alias,u.about,u.source,u.io,...u.notes].join(' ').toLowerCase().includes(term.toLowerCase()));
    if(panel==='added')rows.sort(([a],[b])=>state[b].added-state[a].added);
    q('.unit-count').textContent='共 '+rows.length+' 个单元';
    q('.unit-grid').innerHTML=rows.slice(0,limit).map(([k,u])=>card(k,u)).join('')||`<div class="unit-empty">${term||kind||source||group?'没有匹配的单元，试试其他名称或类型。':panel==='saved'?'在单元卡片上点击“☆ 收藏”，即可在这里找到它。':'在模型实验室添加一个模块后，它会出现在这里。'} <a href="#lab">打开模型实验室 ↗</a></div>`;
    q('.unit-more').hidden=rows.length<=limit;
  }
  const search=q('.unit-search input');search.value=term;
  function sync(){
    const p=new URLSearchParams();for(const [k,v] of Object.entries({tab:panel==='all'?'':panel,q:term,kind,source,group}))if(v)p.set(k,v);
    history.replaceState(null,'','#lab-units'+(p.size?'?'+p:''));
    limit=30;draw();
  }
  search.oninput=()=>{term=search.value.trim();sync();};
  for(const select of main.querySelectorAll('[data-filter]')){
    select.value=({kind,source,group})[select.dataset.filter];
    select.onchange=()=>{kind=q('[data-filter=kind]').value;source=q('[data-filter=source]').value;group=q('[data-filter=group]').value;sync();};
  }
  q('[data-clear]').onclick=()=>{term=kind=source=group='';search.value='';for(const s of main.querySelectorAll('[data-filter]'))s.value='';sync();search.focus();};
  q('.unit-more').onclick=()=>{limit+=30;draw();};
  q('.unit-tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){panel=b.dataset.tab;sync();q('[data-tab="'+panel+'"]').focus();}};
  q('.unit-grid').onclick=e=>{const b=e.target.closest('[data-star]');if(!b)return;const k=b.dataset.star;toggleUnit(k);state[k]=shelf()[k];draw();(q('[data-star="'+CSS.escape(k)+'"]')||q('[data-tab="'+panel+'"]')).focus({preventScroll:true});};
  draw();
}
