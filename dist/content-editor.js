import {escapeText as esc} from './module-picker.js';
import {blocks,makeBlock} from './cnn.js';
import {presetNotes} from './architectures.js';
import {networkTypes} from './network-fit.js';
import {portNames} from './design-ports.js';
import {sections,moduleGroups,modelDefaults,change,setChange,discard,pendingChanges,publishChanges} from './content-store.js';

const cats={dl:'深度学习',ml:'机器学习',rl:'强化学习'};

const schema={
  models:[['name','模型名称','required'],['category','模型类别',cats],['fullName','全称'],['family','模型家族'],['year','发表年份','number'],['yearNote','年份说明'],['summary','一句话简介','long'],['overview','模型是什么','long'],['mechanism','内部如何工作','long'],['architecture','结构步骤','steps'],['inputs','输入'],['outputs','输出'],['strengths','优点','lines'],['limitations','局限','lines'],['useCases','适用场景','lines'],['tags','标签','lines'],['level','阅读门槛'],['complexity','训练复杂度'],['dataNeed','数据需求'],['related','相关模型','models'],['capabilities','任务分类','topics'],['references','参考文献','refs'],['figureNote','论文图说明','long']],
  units:[['name','单元名称','required'],['alias','别名或英文名'],['group','功能分类',moduleGroups],['about','作用','long'],['use','适用场景','long'],['how','怎么用','long'],['pros','优点','long'],['cons','缺点','long']],
  topics:[['name','分类名称','required'],['en','英文名'],['group','所属方向'],['description','分类说明','long'],['evidenceSummary','分类依据','long'],['note','范围说明','long'],['modelIds','收录模型','models'],['references','参考文献','refs']],
  paths:[['title','路径名称','required'],['desc','学习目标','long'],['models','学习顺序','pathSteps']],
  lessons:[['name','目录名称','required'],['title','课题'],['time','建议用时'],['requires','先修自查','long'],['learn','学习目标','lines'],['do','练习步骤','lines'],['deliver','本课交付','long'],['pass','过关标准','long'],['next','下一步','long'],['models','相关模型','models'],['links','教材与资料','links'],['reading','拓展阅读','links'],['frontier','前沿研究','long'],['measure','验证方法','long']]
};
const createButtons=(table)=>table==='units'?'<button class="button primary" data-author-new="units">＋ 新增单元</button><button class="button" data-author-new="modules">＋ 新增模块</button>':`<button class="button primary" data-author-new="${table}">＋ 新增${sections[table]}</button>`;
export function editButtons(table,id){
  return `<button class="button" data-author-edit="${table}" data-id="${esc(id)}">编辑内容</button><button class="button editor-delete" data-author-delete="${table}" data-id="${esc(id)}">删除</button>`;
}
function openDialog(title){
  const d=document.createElement('dialog');d.className='author-dialog';d.setAttribute('aria-label',title);
  d.innerHTML=`<header><h2>${esc(title)}</h2><button class="button" data-dismiss aria-label="关闭">关闭 ×</button></header><div class="author-body"></div>`;
  document.body.append(d);d.querySelector('[data-dismiss]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
  return d;
}
const options=(values,selected)=>Object.entries(values).map(([v,label])=>`<option value="${esc(v)}" ${v===String(selected)?'selected':''}>${esc(label)}</option>`).join('');
const split=s=>s.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function fieldHTML([key,label,type],value,context){
  const prop=`name="${key}"`,str=esc(value??'');
  if(['steps','refs','pathSteps','recipe','links'].includes(type))return `<fieldset class="author-repeat" data-list="${key}"><legend>${label}</legend><div data-rows></div><button type="button" class="button" data-append>＋ 添加${({steps:'步骤',refs:'文献',pathSteps:'模型',recipe:'网络层',links:'资料'})[type]}</button></fieldset>`;
  if(type==='models'||type==='topics'){
    const rows=context.rows(type);
    return `<fieldset class="author-choices"><legend>${label}</legend><details><summary>选择条目（已选 <span>${value?.length||0}</span>）</summary><div>${[...rows].map(([id,r])=>`<label><input type="checkbox" name="${key}" value="${esc(id)}" ${value?.includes(id)?'checked':''}>${esc(r.name)}</label>`).join('')}</div></details></fieldset>`;
  }
  let input;
  if(type&&typeof type==='object')input=`<select ${prop}>${options(type,value)}</select>`;
  else if(type==='lines'||type==='long')input=`<textarea ${prop} rows="${type==='long'?3:2}" ${type==='lines'?'placeholder="每行一项"':''}>${esc(type==='lines'?(value||[]).join('\n'):value)}</textarea>`;
  else input=`<input ${prop} ${type==='number'?'type="number" min="1" max="9999"':'type="text"'} value="${str}" ${type==='required'?'required maxlength="150"':''}>`;
  return `<label class="author-field ${['long','lines'].includes(type)?'wide':''}">${label}${input}</label>`;
}
function setList(field,type,old,context){
  const rows=field.querySelector('[data-rows]');let serial=0;
  function add(row,index){
    const el=document.createElement('div');el.className='author-row';
    el.dataset.origin=index??'';
    const input=(key,label,v,kind='text',required=false)=>`<label>${label}<input data-prop="${key}" type="${kind}" value="${esc(v)}" ${required?'required':''}></label>`;
    let body='';
    if(type==='steps')body=input('name','步骤名',row?.name,'text',true)+input('description','步骤说明',row?.description);
    if(type==='refs')body=input('title','论文标题',row?.title,'text',true)+input('url','论文地址',row?.url,'url')+input('authors','作者',row?.authors)+input('year','年份',row?.year,'number')+input('venue','期刊或会议',row?.venue)+input('pdfUrl','PDF 地址',row?.pdfUrl,'url');
    if(type==='links')body=input('label','资料名',row?.[0],'text',true)+input('url','资料地址',row?.[1],'url',true);
    if(type==='pathSteps')body=`<label>模型<select data-prop="model">${options(Object.fromEntries([...context.rows('models')].map(([id,m])=>[id,m.name])),row?.[0])}</select></label>`+input('goal','学习要点',row?.[1]);
    if(type==='recipe')body=`<label>网络层<select data-prop="type">${options(Object.fromEntries(networkTypes.map(t=>[t,blocks[t].name+' · '+blocks[t].label])),row?.type||row||'conv')}</select></label><div class="recipe-fields"></div>`;
    el.innerHTML=body+'<div class="author-row-actions"><button type="button" data-up aria-label="上移此行">↑</button><button type="button" data-down aria-label="下移此行">↓</button><button type="button" data-remove>移除</button></div>';
    if(type==='recipe'){
      const select=el.querySelector('select'),params=el.querySelector('.recipe-fields');
      function configure(saved={}){
        const op=select.value,defaults=makeBlock(op);
        params.innerHTML=Object.entries(blocks[op].fields||{}).map(([k,[label,min,max,,choices]])=>{
          const val=saved[k]??defaults[k];
          return `<label>${esc(label)}${choices?`<select data-setting="${k}">${options(choices,val)}</select>`:`<input required type="number" step="1" min="${min}" max="${max}" value="${val}" data-setting="${k}">`}</label>`;
        }).join('');
      }
      select.onchange=()=>configure();configure(typeof row==='object'?row:undefined);
    }
    el.querySelector('[data-remove]').onclick=()=>el.remove();
    el.querySelector('[data-up]').onclick=()=>{if(el.previousElementSibling)rows.insertBefore(el,el.previousElementSibling);};
    el.querySelector('[data-down]').onclick=()=>{if(el.nextElementSibling)rows.insertBefore(el.nextElementSibling,el);};
    el.dataset.rowId=String(serial++);rows.append(el);
  }
  old.forEach(add);field.querySelector('[data-append]').onclick=()=>{add();rows.lastChild.querySelector('input,select').focus();};
  return ()=>[...rows.children].map(el=>{
    const index=el.dataset.origin,prior=index===''?undefined:old[Number(index)];
    const data=Object.fromEntries([...el.querySelectorAll('[data-prop]')].map(i=>[i.dataset.prop,i.value.trim()]));
    if([...el.querySelectorAll('[required]')].some(input=>!input.value.trim()))throw Error('请填完列表中必填的名称或参数。');
    for(const k of ['url','pdfUrl'])if(data[k]&&!/^https?:\/\//i.test(data[k]))throw Error('资料地址请填写 http 或 https 链接。');
    if(type==='recipe')return {type:data.type,...Object.fromEntries([...el.querySelectorAll('[data-setting]')].map(input=>[input.dataset.setting,Number(input.value)]))};
    if(type==='links')return [data.label,data.url];
    if(type==='pathSteps')return [data.model,data.goal];
    if(type==='steps'){
      const sameOrder=rows.children.length===old.length&&[...rows.children].every((r,i)=>r.dataset.origin===String(i));
      if(sameOrder)return {...prior,...data};
      return {...prior,...data,slot:prior?.slot??(index===''?'s-'+crypto.randomUUID():Number(index))};
    }
    const ref={...prior};
    for(const [k,v] of Object.entries(data))if(String(prior?.[k]??'')!==v)ref[k]=k==='year'&&v?Number(v):v;
    if(prior&&data.venue!==(prior.venue||'')){delete ref.jcr;delete ref.journalKey;}
    if(prior&&data.url!==(prior.url||''))delete ref.doi;
    if(!ref.id)ref.id=Math.max(0,...old.map(r=>Number(r.id)||0))+Number(el.dataset.rowId)+1;
    return ref;
  });
}
function locationFor(table,id){
  if(table==='models')return '#model/'+encodeURIComponent(id);
  if(table==='units')return '#lab-units?unit='+encodeURIComponent(id);
  if(table==='topics')return '#topics/'+encodeURIComponent(id);
  if(table==='lessons')return '#embodied?stage='+encodeURIComponent(id);
  return '#paths';
}
function edit(context,table,id,createModule,origin){
  const existing=id&&context.rows(table).get(id);
  if(id&&!existing)return;
  const original=existing||({models:modelDefaults,units:{group:'other',inputPort:'unknown',outputPort:'same',kind:createModule?'可拼装模块':'资料单元'},topics:{group:'我的分类'},paths:{},lessons:{}})[table];
  const expected=id?change(table,id):undefined;
  const values={...original};
  const module=table==='units'&&original.kind==='可拼装模块';
  if(table==='units')[values.use,values.how,values.pros,values.cons]=original.notes||[];
  const fields=[...schema[table]];
  if(table==='models'&&(!id||original.created))fields.splice(2,0,['labTemplate','实验室起点',{'':'按结构步骤组装',...Object.fromEntries(Object.keys(presetNotes).map(key=>[key,context.rows('models').get(key)?.name||key]))}]);
  if(!id&&module&&origin==='network')values.recipe=['conv'];
  if(original.figure){
    for(const [key,label] of Object.entries({caption:'图注',paperTitle:'配图论文标题',figureNumber:'论文图号',note:'配图说明',license:'授权说明',sourceUrl:'配图来源网址',pdfUrl:'原文 PDF 地址'})){
      const field='figure_'+key;values[field]=original.figure[key]||'';fields.push([field,label,key==='note'||key==='license'?'long':'text']);
    }
  }
  if(module)fields.push(['inputPort','机制输入',{...portNames}],['outputPort','机制输出',{same:'保持输入类型',...portNames}],['settings','可选配置','lines'],['recipe','张量网络实现（按顺序加入，可留空）','recipe']);
  const title=(id?'编辑':'新增')+(table==='units'?(module?'模块':'单元'):sections[table]);
  const d=openDialog(title),body=d.querySelector('.author-body');
  body.classList.add('author-form-body');
  body.innerHTML=`<form><div class="author-fields">${module?'<p class="wide author-help">机制实验室按输入输出接口接入。在 CNN、Transformer 等张量实验室，模块会展开为下方配置的网络层组合。</p>':''}${fields.map(f=>fieldHTML(f,values[f[0]],context)).join('')}</div><p class="author-status" role="status"></p><footer><small>保存到本浏览器后，可在内容管理中发布。</small><button type="button" class="button" data-cancel>取消</button><button class="button primary" type="submit">保存修改</button></footer></form>`;
  const form=body.querySelector('form'),getList=new Map();
  for(const [key,,type] of fields){
    const container=form.querySelector('[data-list="'+key+'"]');
    if(container)getList.set(key,setList(container,type,values[key]||[],context));
  }
  form.querySelector('[data-cancel]').onclick=()=>d.close();
  form.onchange=e=>{const group=e.target.closest('.author-choices');if(group)group.querySelector('summary span').textContent=group.querySelectorAll(':checked').length;};
  form.onsubmit=e=>{
    e.preventDefault();
    try{
      const data=new FormData(form),next={...(expected||{})},notes=[];
      for(const [key,,type] of fields){
        let value=getList.has(key)?getList.get(key)():type==='models'||type==='topics'?data.getAll(key):String(data.get(key)??'').trim();
        if(type==='required'&&!value)throw Error('请填写名称。');
        if(type==='lines')value=split(value);
        if(type==='number')value=value?Number(value):null;
        if(key.startsWith('figure_')){
          if(value!==values[key]){
            if(key.endsWith('Url')&&value&&!/^https?:\/\//i.test(value))throw Error('论文图的网址请使用 http 或 https。');
            next.figure={...original.figure,...next.figure,[key.slice(7)]:value};
          }
          continue;
        }
        if(['use','how','pros','cons'].includes(key)){notes.push(value);continue;}
        if(!id||!same(value,values[key]??(Array.isArray(value)?[]:type==='number'?null:'')))next[key]=value;
      }
      if(table==='units'){
        if(!id||!same(notes,original.notes))next.notes=notes;
        if(!id)Object.assign(next,{kind:original.kind,source:'自行创建'});
        if(id&&(id.startsWith('custom/')||id.startsWith('child/')))Object.assign(next,{created:true,kind:'自定义',name:next.name??original.name,about:next.about??original.about,notes,source:'自定义模块'});
      }
      if(!id)next.created=true;
      const key=id||(table==='units'?'user/':'user-')+crypto.randomUUID();
      if(!id||!same(next,expected||{}))setChange(table,key,next,expected,next.name||next.title||original.name||original.title);
      d.close();context.refresh();if(!id&&!origin)location.hash=locationFor(table,key);context.notify(origin?'模块已保存，可在“添加模块”中查找。':'已保存到本浏览器');
    }catch(error){form.querySelector('.author-status').textContent=error.message;}
  };
  form.querySelector('input,textarea')?.focus();
}
function removeItem(context,table,id){
  const row=context.rows(table).get(id);if(!row)return;
  const expected=change(table,id),d=openDialog('删除条目'),body=d.querySelector('.author-body');
  body.innerHTML=`<p>删除「${esc(row.name||row.title)}」？修改会先保存在本浏览器。${table==='units'?'实验草稿中已经组装的层可继续使用。':''}</p><p class="author-status" role="status"></p><footer><button class="button" data-cancel>取消</button><button class="button editor-delete" data-confirm>确认删除</button></footer>`;
  body.querySelector('[data-cancel]').onclick=()=>d.close();
  body.querySelector('[data-confirm]').onclick=()=>{try{setChange(table,id,null,expected,row.name||row.title);d.close();
    if(location.hash===locationFor(table,id))location.hash=table==='models'?'#models':table==='units'?'#lab-units':'#manage?type='+table;
    context.refresh();context.notify('已删除条目');
  }catch(e){body.querySelector('[role=status]').textContent=e.message;}};
}
function publish(context){
  const batch=pendingChanges().filter(i=>!i.submitted);if(!batch.length)return;
  const d=openDialog('发布到 Model Atlas'),body=d.querySelector('.author-body');
  body.innerHTML=`<p>将以下 ${batch.length} 项修改提交到 Vigil929/Model-Atlas 的 main 分支。GitHub Pages 部署后，所有访客都能看到。</p><ul>${batch.map(i=>`<li>${esc(sections[i.table])} · ${esc(i.label||i.value?.name||i.value?.title||context.rows(i.table).get(i.id)?.name||i.id)}${i.value===null?'（删除）':''}</li>`).join('')}</ul><form><label class="author-field">GitHub 仓库写入令牌<input name="credential" type="password" autocomplete="off" required></label><small>使用仅授权此仓库 Contents 读写的 fine-grained token。仅在本次请求中发送到 api.github.com。</small><p class="author-status" role="status"></p><footer><button class="button primary">确认发布</button></footer></form>`;
  const form=body.querySelector('form');form.onsubmit=async e=>{
    e.preventDefault();const button=form.querySelector('button'),field=form.elements.credential,msg=form.querySelector('[role=status]');
    const token=field.value.trim();if(!token||button.disabled)return;field.value='';button.disabled=true;msg.textContent='正在提交到 GitHub…';
    try{await publishChanges(token,batch);d.close();context.refresh();context.notify('已提交，GitHub Pages 正在部署。');}
    catch(error){msg.textContent=error.message;button.disabled=false;}
  };
}
export function handleAuthorAction(button,context){
  if(button.hasAttribute('data-author-new')){
    const t=button.dataset.authorNew;edit(context,t==='modules'?'units':t,null,t==='modules',button.closest('.lab-layout')?'network':button.closest('.studio-design')?'design':null);
  }else if(button.dataset.authorEdit)edit(context,button.dataset.authorEdit,button.dataset.id,false);
  else if(button.dataset.authorDelete)removeItem(context,button.dataset.authorDelete,button.dataset.id);
}
export function renderManager(main,context,params){
  const table=Object.hasOwn(sections,params.get('type'))?params.get('type'):'models',list=context.rows(table),batch=pendingChanges();
  const waiting=batch.filter(i=>!i.submitted);
  main.innerHTML=`<div class="page-heading"><div><h1>内容管理</h1><p>新增、纠错或移除网站条目。修改会先在本浏览器预览，发布后全站可见。</p></div></div>
  <section class="workshop-panel author-dashboard"><nav class="author-tabs">${Object.entries(sections).map(([key,label])=>`<a href="#manage?type=${key}" ${key===table?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
  <div class="author-bar"><label>查找条目<input type="search" placeholder="输入名称或关键词"></label>${createButtons(table)}</div><p data-count role="status"></p><div data-entries></div><button class="button" data-more>显示更多</button></section>
  <section class="workshop-panel author-pending"><header><h2>本地修改 · ${batch.length}</h2><button class="button primary" data-publish ${waiting.length?'':'disabled'}>发布到网站</button></header>${batch.length?batch.map((i,n)=>`<div class="author-line"><span>${esc(sections[i.table])} · ${esc(context.rows(i.table).get(i.id)?.name||context.rows(i.table).get(i.id)?.title||i.label||i.before?.name||i.id)}<small>${i.submitted?'已提交，等待网站更新':i.value===null?'删除':i.value.created?'新增或编辑':'编辑'}</small></span>${i.submitted?'':`<button class="button" data-discard="${n}">撤销此项</button>`}</div>`).join(''):'<p>暂无待发布的修改。</p>'}</section>`;
  const q=s=>main.querySelector(s);let limit=25;
  function draw(){
    const term=q('.author-bar input').value.trim().toLowerCase(),rows=[...list].filter(([id,r])=>[id,r.name,r.title,r.alias,r.family,r.kind].join(' ').toLowerCase().includes(term));
    q('[data-count]').textContent='共 '+rows.length+' 项';
    q('[data-entries]').innerHTML=rows.slice(0,limit).map(([id,r])=>`<div class="author-line"><a href="${locationFor(table,id)}"><strong>${esc(r.name||r.title)}</strong><small>${esc(r.alias||r.family||r.group||r.desc||r.title||'')}</small></a><div>${editButtons(table,id)}</div></div>`).join('');
    q('[data-more]').hidden=limit>=rows.length;
  }
  q('input').oninput=()=>{limit=25;draw();};q('[data-more]').onclick=()=>{limit+=25;draw();};
  q('[data-publish]').onclick=()=>publish(context);
  for(const b of main.querySelectorAll('[data-discard]'))b.onclick=()=>{try{discard(batch[Number(b.dataset.discard)]);context.refresh();}catch(e){context.notify(e.message);}};
  draw();
}
