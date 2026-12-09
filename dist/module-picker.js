export const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
const stateNames={ok:'可连接',adjust:'需配套',no:'不兼容'};
export function openModulePicker(main,{replace=false,index,names,initialSearch='',describe,candidates,apply}){
  const esc=escapeText,verb=replace?'替换':'添加',dialog=document.createElement('dialog');
  dialog.className='module-picker';dialog.setAttribute('aria-labelledby','module-picker-title');
  const positions=replace?names:names.concat('网络末尾');
  dialog.innerHTML=`<header class="picker-head"><div><h2 id="module-picker-title">${verb}模块</h2><p>选择连接位置，查看模块的输入要求与下游影响。</p></div><button class="picker-close" aria-label="关闭模块选择器">×</button></header>
    <div class="picker-controls"><label>${replace?'替换位置':'插入位置'}<select data-picker-position>${positions.map((name,i)=>`<option value="${i}">${esc(replace?(i+1)+' · '+name:i===0?'开头 · 模型输入之后':i===names.length?'末尾 · '+names.at(-1)+' 之后':(i+1)+' · '+name+' 之前')}</option>`).join('')}</select></label><label>搜索模块<input type="search" data-picker-search placeholder="名称、操作或来源" autocomplete="off"></label></div>
    <div class="picker-connection" data-picker-context></div><div class="picker-filters" role="group" aria-label="筛选兼容状态"></div><div class="picker-list"></div><p class="picker-sr" role="status"></p>`;
  main.append(dialog);
  const q=s=>dialog.querySelector(s),pos=q('[data-picker-position]'),search=q('[data-picker-search]');
  let at=index,filter='all',rows=[];
  pos.value=String(at);
  search.value=initialSearch;
  function searched(){
    const term=search.value.trim().toLowerCase();
    return rows.filter(r=>[r.name,r.label,r.reason,r.source].join(' ').toLowerCase().includes(term));
  }
  function list(){
    const matches=searched().filter(r=>filter==='all'||filter===r.state);
    q('.picker-list').innerHTML=matches.map(r=>`<article class="picker-item fit-${r.state}"><div class="picker-item-top">${unitIcon(r.group||'shape',r.name)}<div><h3>${esc(r.name)}</h3><small>${esc(r.label)}</small></div><span class="fit-state">${stateNames[r.state]}</span></div>
      ${r.ports?`<div class="port-line">${esc(r.ports)}</div>`:''}<p>${esc(r.reason)}</p><div class="picker-item-foot"><div><small>${esc(r.source||'')}</small><a class="picker-unit-link" target="_blank" rel="noopener" href="#lab-units?unit=${encodeURIComponent(r.docKey||r.key)}">单元说明 ↗</a></div><button data-pick="${esc(r.key)}" ${r.state==='no'?'disabled':''} aria-label="${esc(verb+' '+r.name)}">${r.state==='no'?'不可连接':verb+(r.state==='adjust'?'并调整':'')+' →'}</button></div></article>`).join('')||'<p class="picker-empty">没有匹配的模块。可更换筛选条件或搜索词。</p>';
    q('.picker-sr').textContent='显示 '+matches.length+' 个模块。';
  }
  function filters(){
    const found=searched();
    q('.picker-filters').innerHTML=Object.entries({all:'全部',...stateNames}).map(([key,label])=>`<button data-fit-filter="${key}" aria-pressed="${key===filter}">${label} <b>${key==='all'?found.length:found.filter(r=>r.state===key).length}</b></button>`).join('');
  }
  function update(){
    const info=describe(at);
    q('[data-picker-context]').innerHTML=`<div><small>${esc(info.leftLabel||'上游输出')}</small><strong>${esc(info.left)}</strong></div><b aria-hidden="true">→</b><div><small>${esc(info.rightLabel||'下游模块')}</small><strong>${esc(info.right)}</strong></div>`;
    const order={ok:0,adjust:1,no:2};rows=candidates(at).sort((a,b)=>order[a.state]-order[b.state]);filters();list();
  }
  pos.onchange=()=>{at=Number(pos.value);update();};
  search.oninput=()=>{filters();list();};
  dialog.onclick=e=>{
    if(e.target===dialog||e.target.closest('.picker-close')){dialog.close();return;}
    const tab=e.target.closest('[data-fit-filter]');if(tab){filter=tab.dataset.fitFilter;filters();list();q(`[data-fit-filter="${filter}"]`).focus();return;}
    const pick=e.target.closest('[data-pick]');if(!pick||pick.disabled)return;
    const r=rows.find(r=>r.key===pick.dataset.pick);if(r&&r.state!=='no'){dialog.close();apply(r.key,at,r);}
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  update();dialog.showModal();pos.focus({preventScroll:true});
}
