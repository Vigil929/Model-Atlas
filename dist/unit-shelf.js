import {escapeText as esc} from './module-picker.js';
import {change} from './content-store.js';
import {example,blocks,makeBlock} from './cnn.js';
import {expandTransformerLayer} from './attention.js';
import {presetNotes} from './architectures.js';
const storage='atlas-lab-unit-shelf-v1';
let memory={},volatile=false;
export function shelf(){
  if(volatile)return memory;
  try{const saved=JSON.parse(localStorage.getItem(storage));if(saved&&typeof saved==='object'&&!Array.isArray(saved))memory=saved;}catch{}
  return memory;
}
function write(key,change){
  const state=shelf();
  state[key]={...state[key],...change};
  try{localStorage.setItem(storage,JSON.stringify(state));}catch{volatile=true;}
}
export function unitKey(row){return row.key==='extra/custom'&&row.unitId?'custom/'+row.unitId:row.key;}
export function recordUnit(key,model,custom){
  const prior=shelf()[key];
  write(key,{sources:[...new Set([...(prior?.sources||[]),model])],...(custom?{name:custom.name,config:custom.value,parts:custom.parts||[]}:{}),added:Date.now()});
}
export function updateCustom(row){
  if(row?.key==='extra/custom'&&row.unitId)write(unitKey(row),{name:row.name,config:row.value,parts:row.parts||[]});
}
// Older editors saved drafts but did not keep an insertion log. Recover the
// extra occurrences still present without counting baseline layers or reorders.
export function restoreUnitHistory(models){
  const flag=storage+'-backfilled';
  try{if(localStorage.getItem(flag))return;}catch{return;}
  for(const model of models.values()){
    const net=Object.hasOwn(presetNotes,model.id);
    const key=net?(model.id==='cnn'?'atlas-cnn-draft-v1':'atlas-network-v1-'+model.id):'atlas-design-v1-'+model.id;
    try{
      const raw=localStorage.getItem(key);if(!raw)continue;
      const draft=JSON.parse(raw);
      let rows,baseline;
      if(net){
        if(!Array.isArray(draft?.layers)||!draft.layers.every(l=>Object.hasOwn(blocks,l?.type)))continue;
        rows=draft.layers.flatMap(l=>expandTransformerLayer(l,makeBlock)).map(l=>({key:'net/'+l.type}));
        baseline=example(model.id).layers.map(l=>'net/'+l.type);
      }else{
        if(!Array.isArray(draft))continue;
        rows=draft;baseline=model.architecture.map((_,i)=>model.id+'/'+i);
      }
      let changed=false;
      for(const row of rows){
        if(typeof row?.key!=='string')continue;
        const idx=baseline.indexOf(row.key);
        if(idx>=0){baseline.splice(idx,1);continue;}
        if(row.key==='extra/custom'&&!row.unitId){row.unitId=crypto.randomUUID();changed=true;}
        recordUnit(unitKey(row),model.id,row.key==='extra/custom'?row:null);
      }
      if(changed)localStorage.setItem(key,JSON.stringify(draft));
    }catch{/* An unreadable older draft does not affect other models. */}
  }
  try{localStorage.setItem(flag,'1');}catch{}
}
export function recordChild(part,model){
  part.unitId=crypto.randomUUID();
  recordUnit('child/'+part.unitId,model,{name:part.name,value:part.detail});
}
export function updateChild(part){
  if(part.unitId)write('child/'+part.unitId,{name:part.name,config:part.detail});
}
export function toggleUnit(key){const saved=!shelf()[key]?.saved;write(key,{saved});return saved;}
export const unitHref=key=>'#lab-units?unit='+encodeURIComponent(key);
export function unitTools(key){
  if(change('units',key)===null)return '';
  const saved=Boolean(shelf()[key]?.saved);
  return `<div class="unit-tools"><a href="${unitHref(key)}">单元说明 ↗</a><button data-unit-save="${esc(key)}" aria-pressed="${saved}">${saved?'★ 已收藏':'☆ 收藏单元'}</button></div>`;
}
export function bindUnitTools(host){
  host.addEventListener('click',e=>{
    const b=e.target.closest('[data-unit-save]');if(!b)return;
    const saved=toggleUnit(b.dataset.unitSave);
    b.setAttribute('aria-pressed',saved);b.textContent=saved?'★ 已收藏':'☆ 收藏单元';
  });
}
