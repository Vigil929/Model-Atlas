import {blocks} from './cnn.js';
import {networkTypes} from './network-fit.js';
import {standardParts,designPorts,portNames} from './design-ports.js';
import {architectureOf,extra} from './model-studio.js';
import {escapeText as esc,unitIcon} from './module-picker.js';
import {shelf,toggleUnit,unitHref} from './unit-shelf.js';
import {unitNotes,sharedNotes,standardNotes,standardAbout} from './unit-notes.js';
import {stageTradeoff} from './stage-notes.js';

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
    const trade=m?stageTradeoff(n.key):null;
    const how=m?'在「'+m.name+'」中选择此步骤。'+choices+(p.extra||''):notes[1];
    list.set(n.key,{name:n.name,alias:n.short||n.control.label,group:n.group||'shape',source:m?.name||(n.short?'共享机制':'实验组件'),model:m?.id,
      about:n.short?(standardAbout[id]||blocks[sharedNotes[id]||id].hint):n.description.replace(/\[\d+\]/g,''),io,kind:m?'模型步骤':'共享组件',
      notes:m?[m.name+' 的「'+n.name+'」环节，主要输入为'+p.input.map(portLabel).join('或')+'。',how,...trade]:[notes[0],how+(n.short?' '+choices:''),...notes.slice(2)]});
  }
  for(const [key,entry] of Object.entries(state)){
    if(!key.startsWith('custom/')&&!key.startsWith('child/'))continue;
    const original=list.get('extra/custom');
    const child=key.startsWith('child/');
    list.set(key,{...original,name:entry.name||'未命名单元',about:entry.config||original.about,parts:entry.parts,source:child?'我的自定义子模块':'我的自定义模块',kind:'自定义',notes:[...original.notes]});
  }
  return list;
}
const labels=['适用场景','怎么用','优点','缺点'];
export function renderUnits(main,models,params){
  let panel=params.get('tab')||'all',kind='',term='',limit=30;
  const state=shelf(),units=catalogUnits(models,state),key=params.get('unit'),focused=units.get(key);
  const facts=(u,includeAbout=true)=>`<dl class="unit-facts">${(includeAbout?['作用',...labels]:labels).map((label,i)=>`<div><dt>${label}</dt><dd>${esc((includeAbout?[u.about,...u.notes]:u.notes)[i])}</dd></div>`).join('')}</dl>`;
  const star=k=>`<button class="unit-star" data-star="${esc(k)}" aria-label="${state[k]?.saved?'取消收藏':'收藏'} ${esc(units.get(k).name)}" aria-pressed="${Boolean(state[k]?.saved)}">${state[k]?.saved?'★ 已收藏':'☆ 收藏'}</button>`;
  const children=parts=>parts?.length?`<ol>${parts.map(p=>`<li><strong>${esc(p.name)}</strong> ${esc(p.detail)}${children(p.children)}</li>`).join('')}</ol>`:'';
  const sourceLinks=(k,u)=>[...new Set([...(state[k]?.sources||[]),...(u.model?[u.model]:[])])].filter(id=>models.has(id)).map(id=>`<a href="#lab?model=${encodeURIComponent(id)}">打开 ${esc(models.get(id).name)} 实验室 ↗</a>`).join('');
  function card(k,u,detail=false){
    return `<article class="unit-card workshop-panel tone-${u.group}"><header>${unitIcon(u.group,u.name)}<div><small>${esc(u.source)} · ${esc(u.alias)}</small><h${detail?'1':'2'}>${detail?esc(u.name):`<a href="${unitHref(k)}">${esc(u.name)}</a>`}</h${detail?'1':'2'}></div>${star(k)}</header>${u.io?`<p class="unit-io">${esc(u.io)}</p>`:''}${detail?facts(u)+(u.parts?.length?'<h2>内部操作</h2>'+children(u.parts):''):`<p>${esc(u.about)}</p><details><summary>用法与优缺点</summary>${facts(u,false)}</details>`}<footer>${sourceLinks(k,u)}</footer></article>`;
  }
  if(key){
    main.innerHTML=`<a class="detail-back" href="#lab-units">← 实验室单元收藏夹</a>${focused?card(key,focused,true):'<h1>未找到这个单元</h1>'}`;
    main.querySelector('[data-star]')?.addEventListener('click',()=>{toggleUnit(key);renderUnits(main,models,params);main.querySelector('[data-star]').focus();});return;
  }
  main.innerHTML=`<div class="page-heading"><div><h1>实验室单元收藏夹</h1><p>查阅模块的接法与取舍。在实验室里添加或替换过的单元，会记在此浏览器的“添加过”中。</p></div></div>
    <section class="unit-controls workshop-panel"><div class="unit-tabs" role="group" aria-label="单元范围"></div><div class="unit-search"><label>搜索单元<input type="search" placeholder="例如 GQA、随机森林、跳接"></label><label>类型<select><option value="">全部类型</option>${[...new Set([...units.values()].map(u=>u.kind))].map(k=>`<option>${k}</option>`).join('')}</select></label></div></section>
    <p class="unit-count" role="status"></p><div class="unit-grid"></div><button class="button unit-more" hidden>显示更多</button>`;
  const q=s=>main.querySelector(s);
  const eligible=(k,tab)=>tab==='saved'?state[k]?.saved:tab==='added'?state[k]?.added:true;
  function draw(){
    q('.unit-tabs').innerHTML=Object.entries({all:'全部单元',added:'添加过',saved:'我的收藏'}).map(([v,t])=>`<button data-tab="${v}" aria-pressed="${v===panel}">${t}<small>${[...units.keys()].filter(k=>eligible(k,v)).length}</small></button>`).join('');
    let rows=[...units].filter(([k,u])=>eligible(k,panel)&&(!kind||u.kind===kind)&&[u.name,u.alias,u.about,u.source,u.io,...u.notes].join(' ').toLowerCase().includes(term));
    if(panel==='added')rows.sort(([a],[b])=>state[b].added-state[a].added);
    q('.unit-count').textContent='共 '+rows.length+' 个单元';
    q('.unit-grid').innerHTML=rows.slice(0,limit).map(([k,u])=>card(k,u)).join('')||`<div class="unit-empty">${term||kind?'没有匹配的单元，试试其他名称或类型。':panel==='saved'?'在单元卡片上点击“☆ 收藏”，即可在这里找到它。':'在模型实验室添加一个模块后，它会出现在这里。'} <a href="#lab">打开模型实验室 ↗</a></div>`;
    q('.unit-more').hidden=rows.length<=limit;
  }
  q('.unit-search input').oninput=e=>{term=e.target.value.toLowerCase().trim();limit=30;draw();};
  q('.unit-search select').onchange=e=>{kind=e.target.value;limit=30;draw();};
  q('.unit-more').onclick=()=>{limit+=30;draw();};
  q('.unit-tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){panel=b.dataset.tab;limit=30;history.replaceState(null,'','#lab-units?tab='+panel);draw();q('[data-tab="'+panel+'"]').focus();}};
  q('.unit-grid').onclick=e=>{const b=e.target.closest('[data-star]');if(!b)return;const k=b.dataset.star;toggleUnit(k);state[k]=shelf()[k];draw();(q('[data-star="'+CSS.escape(k)+'"]')||q('[data-tab="'+panel+'"]')).focus({preventScroll:true});};
  draw();
}
