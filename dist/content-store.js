export const sections={models:'模型',units:'单元与模块',topics:'能力分类',paths:'学习路径',lessons:'具身课程'};
export const modelDefaults={name:'',fullName:'',category:'dl',family:'自定义',year:null,summary:'',overview:'',mechanism:'',inputs:'',outputs:'',level:'',dataNeed:'',complexity:'',tags:[],strengths:[],limitations:[],useCases:[],related:[],architecture:[],references:[],paradigms:[],capabilities:[]};
const prefix='atlas-editor-v1/';
const empty=()=>({version:1,models:{},units:{},topics:{},paths:{},lessons:{}});
let published=empty();
const pending=new Map();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const address=(table,id)=>table+'/'+id;

export function loadChanges(document){
  if(document.version!==1||Object.keys(sections).some(t=>!document[t]||typeof document[t]!=='object'||Array.isArray(document[t])))throw Error('内容文件格式无效。');
  published=document;
  refreshLocal();
}
export function refreshLocal(){
  let keys;try{keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix));}catch{return;}
  pending.clear();
  for(const k of keys){
    try{
      const item=JSON.parse(localStorage.getItem(k));
      if(!Object.hasOwn(sections,item.table)||typeof item.id!=='string'||!Object.hasOwn(item,'value'))continue;
      if(same(published[item.table][item.id],item.value)){localStorage.removeItem(k);continue;}
      pending.set(address(item.table,item.id),item);
    }catch{/* Ignore malformed browser records. */}
  }
}
export function change(table,id){
  const local=pending.get(address(table,id));
  return local?local.value:published[table][id];
}
export function allChanges(table){
  const entries=new Map(Object.entries(published[table]));
  for(const item of pending.values())if(item.table===table)entries.set(item.id,item.value);
  return entries;
}
export function applyRows(table,rows,defaults={}){
  const map=new Map(rows.map(row=>[row.id,row]));
  for(const [id,edit] of allChanges(table)){
    if(edit===null)map.delete(id);else map.set(id,{...defaults,...map.get(id),...edit,id});
  }
  return [...map.values()];
}
export const pendingChanges=()=>[...pending.values()];
export function setChange(table,id,value,expected,label=''){
  refreshLocal();
  if(!same(change(table,id),expected))throw Error('另一个窗口已修改此条目。请重新打开编辑器查看最新内容。');
  const loc=address(table,id),prior=pending.get(loc);
  const item={table,id,label,before:prior?(prior.submitted?prior.value:prior.before):published[table][id],value};
  if(same(value,published[table][id])||(value===null&&id.startsWith('user')&&prior?.value?.created&&item.before===undefined)){
    localStorage.removeItem(prefix+loc);pending.delete(loc);return;
  }
  localStorage.setItem(prefix+loc,JSON.stringify(item));pending.set(loc,item);
}
export function discard(item){
  refreshLocal();const loc=address(item.table,item.id);
  if(!same(pending.get(loc),item))throw Error('修改记录已更新，请重新打开。');
  localStorage.removeItem(prefix+loc);pending.delete(loc);
}
export const moduleGroups={filter:'特征提取与投影',activation:'激活与归一化',reduce:'池化与聚合',attention:'注意力',shape:'形状与数据处理',branch:'分支与融合',tree:'树与集成',training:'损失与优化',sampling:'采样与探索',output:'预测与决策',memory:'状态与记忆',other:'其他机制'};
export const reusable=()=>[...allChanges('units')].filter(([,u])=>u?.created&&u.kind==='可拼装模块');
export function mergeForPublish(remote,batch){
  if(remote.version!==1||Object.keys(sections).some(t=>!remote[t]||typeof remote[t]!=='object'))throw Error('远端内容文件格式不匹配。');
  const next=structuredClone(remote);
  for(const item of batch){
    const latest=remote[item.table][item.id];
    if(!same(latest,item.before)&&!same(latest,item.value))throw Error('网站上同一条目已有更新（'+sections[item.table]+' · '+item.id+'）。请保留自己的文字，刷新后在内容管理中撤销这一项，再打开最新条目编辑。');
    next[item.table][item.id]=item.value;
  }
  return next;
}
const githubFile='https://api.github.com/repos/Vigil929/Model-Atlas/contents/dist/data/content-edits.json';
export async function publishChanges(token,batch){
  const headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'};
  const options={headers,redirect:'error',credentials:'omit',cache:'no-store'};
  const response=await fetch(githubFile+'?ref=main',options);
  if(!response.ok)throw Error('无法读取仓库内容（HTTP '+response.status+'），请核对仓库访问权限。');
  const file=await response.json();
  let remote;
  if(file.content)remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
  else{
    const raw=await fetch(githubFile+'?ref=main',{...options,headers:{...headers,Accept:'application/vnd.github.raw+json'}});
    if(!raw.ok)throw Error('无法读取完整的内容文件。');
    remote=await raw.json();
  }
  const next=mergeForPublish(remote,batch);
  if(!same(next,remote)){
    const bytes=new TextEncoder().encode(JSON.stringify(next,null,2)+'\n');
    let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
    const put=await fetch(githubFile,{...options,method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Update Model Atlas content from the site editor',branch:'main',sha:file.sha,content:btoa(binary)})});
    if(!put.ok)throw Error(put.status===409?'发布期间仓库内容已变化。请再次发布以核对更新。':'发布未完成（HTTP '+put.status+'）。请核对 Contents 写权限和分支规则。');
  }
  // Keep the preview readable across reloads until Pages serves this commit.
  for(const item of batch){
    const loc=address(item.table,item.id),raw=localStorage.getItem(prefix+loc);
    if(!raw)continue;
    const current=JSON.parse(raw);
    if(same(current.value,item.value))localStorage.setItem(prefix+loc,JSON.stringify({...current,submitted:true}));
    else if(same(current.before,item.before))localStorage.setItem(prefix+loc,JSON.stringify({...current,before:item.value}));
  }
  refreshLocal();
}
