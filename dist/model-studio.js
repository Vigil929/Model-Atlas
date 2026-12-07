import {designParts} from './module-parts.js';
import {controlFor} from './model-options.js';
import {estimatorCode} from './estimator.js';

export const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=escapeText;
export const labHref=id=>'#lab?model='+encodeURIComponent(id);
const glyphs={
  filter:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16m6-16v16M4 9h16M4 15h16"/>',
  activation:'<path d="M3 18h8l10-12M4 4v16h17"/>',
  reduce:'<path d="M3 4h18l-6 8v6l-6 3v-9z"/>',
  shape:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  branch:'<path d="M4 17h3l4-9h7M4 17h14m-3-3 3 3-3 3"/><circle cx="19" cy="8" r="2"/>',
  attention:'<path d="m5 6 14 12M5 18 19 6M5 6h14M5 18h14"/><path d="M3 4h4v4H3zm14 0h4v4h-4zM3 16h4v4H3zm14 0h4v4h-4z"/>',
  tree:'<path d="M12 6v5M5 15v-4h14v4"/><circle cx="12" cy="4" r="2"/><rect x="2" y="15" width="6" height="5" rx="1"/><rect x="16" y="15" width="6" height="5" rx="1"/>'
};
export function unitIcon(group,name=''){
  const key=/残差|捷径|跳接|融合/.test(name)?'branch':/注意力|序列编码器|序列解码器/.test(name)?'attention':/森林|建树|分裂|多树/.test(name)?'tree':group;
  return `<span class="unit-icon tone-${group}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">${glyphs[key]||glyphs.shape}</svg></span>`;
}

export function studioHeader(model,models,summary){
  return `<a class="detail-back" href="#model/${model.id}">← 返回 ${safe(model.name)} 详情</a>
    <header class="studio-header"><div><p class="studio-family">${safe(model.family)} · 模型实验室</p><h1>${safe(model.name)}</h1><p>${safe(summary)}</p></div>
    <div class="studio-switch"><label>切换实验模型<select aria-label="切换实验模型" id="studio-model">
      ${Object.entries({dl:'深度学习',ml:'机器学习',rl:'强化学习'}).map(([cat,title])=>`<optgroup label="${title}">${[...models.values()].filter(m=>m.category===cat).map(m=>`<option value="${m.id}" ${m.id===model.id?'selected':''}>${safe(m.name)}</option>`).join('')}</optgroup>`).join('')}
      </select></label><a class="button code-launch" href="${labHref(model.id)}&amp;view=code">从代码生成模块 ↗</a><a href="${labHref(model.id)}" target="_blank" rel="noopener">独立窗口打开 ↗</a></div></header>`;
}
export function bindModelSwitch(main){
  main.querySelector('#studio-model').onchange=e=>{location.hash=labHref(e.target.value)};
}
export function downloadText(content,name,mime){
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function architectureOf(model){
  return model.architecture.map((step,i)=>{
    const control=controlFor(model.id,i);
    return {key:model.id+'/'+i,source:model.id,name:step.name,description:step.description,control};
  });
}
const tones=['filter','activation','reduce','shape'];
const customKey='extra/custom';
const extra=[
  {key:customKey,name:'自定义模块',description:'为你的新组件指定名称和配置，导出的结构方案会保留这两项。',control:{label:'配置',values:['待配置']}},
  {key:'extra/norm',name:'特征归一化',description:'在选定模块前后对特征调整尺度。',control:{label:'方式',values:['LayerNorm','BatchNorm','L2 归一化']}},
  {key:'extra/fuse',name:'特征融合',description:'将附加特征与当前表示融合。实现时需要对齐维度与坐标。',control:{label:'融合方式',values:['拼接投影','加权求和','交叉注意力']}},
  {key:'extra/aux',name:'辅助监督',description:'在中间模块接入额外的训练目标，比较主任务和辅助任务的表现。',control:{label:'损失权重',values:['0.1','0.5','1']}}
];
const childList=row=>row.parts??designParts(row.key,row.value);
function validParts(list,depth=0){
  return Array.isArray(list)&&list.length<=100&&depth<=9&&list.every(p=>p&&typeof p.name==='string'&&typeof p.detail==='string'&&Array.isArray(p.children)&&(!p.children.length||validParts(p.children,depth+1)));
}
function partRows(list,prefix=''){
  return '<ol>'+list.map((p,i)=>{
    const path=prefix?prefix+'.'+i:String(i);
    return `<li><label>子模块名称<input maxlength="90" data-part-text="name" data-path="${path}" value="${safe(p.name)}"></label>
      <label>操作或参数<input maxlength="350" data-part-text="detail" data-path="${path}" value="${safe(p.detail)}"></label>
      <span class="lab-tools">${path.split('.').length<8?`<button data-part-add="${path}">＋ 下一级</button>`:''}<button data-part-remove="${path}">移除</button></span>
      ${p.children?.length?partRows(p.children,path):''}</li>`;
  }).join('')+'</ol>';
}
const sessions=new Map();

export function renderDesign(main,model,models) {
  const base=architectureOf(model);
  const palette=[...base,...model.related.flatMap(id=>models.has(id)?architectureOf(models.get(id)).filter(n=>n.control):[]),...extra];
  const byKey=new Map(palette.map(n=>[n.key,n]));
  const make=n=>n.key===customKey?{key:customKey,name:'自定义模块',value:'待配置'}:{key:n.key,value:n.control.values[0]};
  const title=r=>r.key===customKey?r.name:byKey.get(r.key).name;
  const fresh=()=>base.map(make);
  const storage='atlas-design-v1-'+model.id;
  let draft=fresh(), selected=0, undo;
  try {
    const stored=sessions.get(storage)??JSON.parse(localStorage.getItem(storage));
    if(Array.isArray(stored)&&stored.every(r=>r?.key===customKey?typeof r.name==='string'&&typeof r.value==='string':byKey.get(r?.key)?.control?.values.includes(r.value)))draft=stored.map(r=>r.parts&&!validParts(r.parts)?{...r,parts:undefined}:r);
  } catch { /* The design remains editable in memory. */ }
  main.innerHTML=studioHeader(model,models,model.summary)+`
  <div class="studio-design"><section class="design-board workshop-panel"><div class="assembly-title"><h2>模型结构</h2><div class="lab-tools"><button data-action="reset">还原基线</button><button data-action="undo">撤销</button></div></div>
    <p class="design-explain">选择模块修改实验设置。模块按条目中的工作机制排列，分支与训练环节可在模块说明中查看。</p>
    <ol class="design-chain" aria-label="可编辑的模型结构"></ol><div class="design-add"><label>选择要插入的模块<select id="module-source"></select></label><button class="button" data-action="add">＋ 插入模块</button><button class="button" data-action="replace">替换选中模块</button></div></section>
    <aside class="design-inspector workshop-panel"><h2>模块设置</h2><div id="module-settings"></div></aside>
    <section class="design-compare workshop-panel"><h2>与基线比较</h2><div id="model-changes" aria-live="polite"></div><div class="lab-tools"><button class="button" data-action="json">下载结构方案 (.json)</button><button class="button primary" data-action="py">下载 Python 实现</button></div><p id="export-scope"></p></section></div>`;
  bindModelSwitch(main);
  const host=main.querySelector('.studio-design'), q=s=>host.querySelector(s);
  const groups=[['本模型',base],['关联模型',palette.filter(n=>n.source&&n.source!==model.id)],['实验组件',extra]];
  q('#module-source').innerHTML=groups.filter(([,arr])=>arr.length).map(([title,arr])=>`<optgroup label="${title}">${arr.map(n=>`<option value="${n.key}">${n.source&&n.source!==model.id?safe(models.get(n.source).name)+' · ':''}${safe(n.name)}</option>`).join('')}</optgroup>`).join('');
  function changes(){
    const available=new Set(base.map(n=>n.key)), out=[];
    draft.forEach((row,i)=>{
      const n=byKey.get(row.key), j=base.findIndex(b=>b.key===row.key);
      if(!available.delete(row.key)) out.push(`第 ${i+1} 位加入「${title(row)}」`);
      else if(i!==j) out.push(`「${n.name}」从第 ${j+1} 位移至第 ${i+1} 位`);
      if(row.parts)out.push(`「${title(row)}」的子模块结构已修改`);
      if(row.value!==n.control.values[0])out.push(`${title(row)} · ${n.control.label}从 ${n.control.values[0]} 改为 ${row.value}`);
    });
    for(const key of available)out.push(`移除「${byKey.get(key).name}」`);
    return out;
  }
  function code(){
    return draft.length===base.length&&draft.every((r,i)=>r.key===base[i].key&&!r.parts)?estimatorCode(model.id,draft.map(r=>r.value)):'';
  }
  function editableParts(row){return row.parts??=structuredClone(designParts(row.key,row.value));}
  function branch(list,path){return path===''?list:path.split('.').reduce((arr,i)=>arr[Number(i)].children, list);}
  function draw(){
    const open=q('.mechanism-parts')?.open;
    selected=Math.min(Math.max(0,selected),draft.length-1);
    q('.design-chain').innerHTML=draft.map((r,i)=>{
      const n=byKey.get(r.key), tone=tones[(base.indexOf(n)>=0?base.indexOf(n):i)%4];
      return `<li class="design-node tone-${tone}${selected===i?' chosen':''}" data-slot="${i}"><button draggable="true" data-select="${i}" aria-pressed="${selected===i}">
        ${unitIcon(tone,n.name)}<span><small>模块 ${i+1}</small><strong>${safe(title(r))}</strong><em>${safe(n.control.label)} · ${safe(r.value)}</em></span></button></li>`;
    }).join('')||'<li class="empty-chain">在下方选择一个模块，开始组装。</li>';
    const r=draft[selected], n=r&&byKey.get(r.key);
    q('#module-settings').innerHTML=n?`<h3>${safe(title(r))}</h3><p>${safe(n.description.replace(/\[\d+\]/g,''))}</p>${r.key===customKey?`<label class="design-field">组件名称<input id="custom-name" maxlength="80" value="${safe(r.name)}"></label><label class="design-field">结构或参数<textarea id="custom-config" maxlength="1000" rows="3">${safe(r.value)}</textarea></label>`:`<label class="design-field">${safe(n.control.label)}<select id="module-value">${n.control.values.map(v=>`<option ${r.value===v?'selected':''}>${safe(v)}</option>`).join('')}</select></label>
      <small>教学基线 · ${safe(n.control.values[0])}</small>`}<div class="lab-tools"><button data-action="up" ${selected===0?'disabled':''}>↑ 上移</button><button data-action="down" ${selected===draft.length-1?'disabled':''}>↓ 下移</button><button data-action="remove">移除</button></div>`:'<p>添加模块后，可在这里编辑。</p>';
    if(r){
      const parts=childList(r);
      q('#module-settings').insertAdjacentHTML('beforeend',`<details class="mechanism-parts" ${open?'open':''}><summary>${parts.length?'展开子模块 · '+parts.length:'细化这个模块'}</summary>
        ${partRows(parts)}<div class="lab-tools"><button data-part-add="">＋ 添加子模块</button><button data-part-reset ${r.parts?'':'hidden'}>还原子模块</button></div></details>`);
    }
    const diffs=changes();
    q('#model-changes').innerHTML=diffs.length?`<ul>${diffs.map(d=>'<li>'+safe(d)+'</li>').join('')}</ul>`:'<p>当前方案与教学基线一致。</p>';
    q('[data-action=undo]').disabled=!undo;q('[data-action=replace]').disabled=!r;
    q('[data-action=py]').hidden=!code();q('[data-action=json]').disabled=!draft.length;
    const recipeNote={nerf:'导出紧凑 NeRF 双辐射场与分层采样代码。训练需要已标定射线和对应像素颜色。','diffusion-policy':'导出小图像教学实现。两帧图像作为观测，用自己的演示训练动作去噪器后再执行动作块。'};
    q('#export-scope').textContent=code()?(recipeNote[model.id]||'Python 实现采用当前各模块的选项，可在本地实例化和使用。'):'结构方案记录模块来源、顺序和选项，可用于实现变体和安排对照实验。';
  }
  function remember(){undo={draft:structuredClone(draft),selected};}
  function store(){sessions.set(storage,draft);try{localStorage.setItem(storage,JSON.stringify(draft));}catch{}}
  function move(from,to){if(from===to)return;remember();draft.splice(to,0,draft.splice(from,1)[0]);selected=to;store();draw();q(`[data-select="${to}"]`)?.focus({preventScroll:true});}
  host.oninput=e=>{
    if(e.target.dataset.partText){
      const el=e.target;if(!el.dataset.started){remember();el.dataset.started='1';}
      let arr=editableParts(draft[selected]);const path=el.dataset.path.split('.');
      for(const idx of path.slice(0,-1))arr=arr[Number(idx)].children;
      arr[Number(path.at(-1))][el.dataset.partText]=el.value;
      store();q('[data-part-reset]').hidden=false;q('[data-action=py]').hidden=true;q('[data-action=undo]').disabled=false;
      q('#export-scope').textContent='子模块改动将包含在导出的结构方案中。';
      q('#model-changes').innerHTML='<ul>'+changes().map(d=>'<li>'+safe(d)+'</li>').join('')+'</ul>';return;
    }
    if(!['custom-name','custom-config'].includes(e.target.id))return;
    const row=draft[selected];if(row?.key!==customKey)return;
    if(!e.target.dataset.started){remember();e.target.dataset.started='1';}
    row[e.target.id==='custom-name'?'name':'value']=e.target.value;
    const tile=q(`[data-select="${selected}"]`);
    tile.querySelector('strong').textContent=row.name;
    tile.querySelector('em').textContent='配置 · '+row.value;
    q('#module-settings h3').textContent=row.name;
    q('#model-changes').innerHTML='<ul>'+changes().map(d=>'<li>'+safe(d)+'</li>').join('')+'</ul>';
    q('[data-action=undo]').disabled=false;store();
  };
  host.onchange=e=>{if(e.target.id==='module-value'){remember();draft[selected].value=e.target.value;store();draw();q('#module-value').focus({preventScroll:true});}};
  host.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-part-add')||b.hasAttribute('data-part-remove')||b.hasAttribute('data-part-reset')){
      remember();const row=draft[selected];let focus='';
      if(b.hasAttribute('data-part-reset'))delete row.parts;
      else if(b.hasAttribute('data-part-add')){
        const path=b.dataset.partAdd, arr=branch(editableParts(row),path);
        if(arr.length>=100)return;
        focus=(path?path+'.':'')+arr.length;arr.push({name:'新子模块',detail:'',children:[]});
      }else{
        const path=b.dataset.partRemove.split('.'),index=Number(path.pop());branch(editableParts(row),path.join('.')).splice(index,1);
      }
      store();draw();if(focus){const input=q(`[data-part-text="name"][data-path="${focus}"]`);input.focus();input.select();}return;
    }
    if(b.hasAttribute('data-select')){selected=Number(b.dataset.select);draw();q(`[data-select="${selected}"]`).focus({preventScroll:true});return;}
    switch(b.dataset.action){
      case 'json':downloadText(JSON.stringify({version:1,model:model.id,inputs:model.inputs,outputs:model.outputs,modules:draft.map(r=>{const n=byKey.get(r.key);return {source:n.key,module:title(r),setting:n.control.label,value:r.value,children:childList(r)};}),changes:changes()},null,2),model.id+'-variant.json','application/json');return;
      case 'py':{const py=code();if(py)downloadText(py,model.id.replaceAll('-','_')+'.py','text/plain');return;}
      case 'up':move(selected,selected-1);return;
      case 'down':move(selected,selected+1);return;
      case 'reset':remember();draft=fresh();selected=0;break;
      case 'undo':if(!undo)return;({draft,selected}=undo);undo=null;break;
      case 'remove':remember();draft.splice(selected,1);break;
      case 'replace':remember();draft[selected]=make(byKey.get(q('#module-source').value));break;
      case 'add':remember();draft.splice(++selected,0,make(byKey.get(q('#module-source').value)));break;
      default:return;
    }
    store();draw();
  };
  let dragged=null;
  host.ondragstart=e=>{const b=e.target.closest('[data-select]');if(b){dragged=Number(b.dataset.select);e.dataTransfer.setData('text/plain',b.textContent);}};
  host.ondragover=e=>{if(dragged!==null&&e.target.closest('[data-slot]'))e.preventDefault();};
  host.ondrop=e=>{const to=e.target.closest('[data-slot]');if(dragged!==null&&to){e.preventDefault();move(dragged,Number(to.dataset.slot));}dragged=null;};
  host.ondragend=()=>{dragged=null;};
  draw();
}
