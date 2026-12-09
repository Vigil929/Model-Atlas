import {analyze,blocks,makeBlock} from './cnn.js';
import {isAttention,replaceAttention} from './attention.js';

export const networkTypes=Object.keys(blocks).filter(type=>!['encoder','decoder','attention'].includes(type));
const shapeText=shape=>shape.join(' × ');

export function networkFit(draft,index,type,replace=false,preset=null) {
  const layers=draft.layers.slice(),old=replace?layers[index]:null;
  const layer=preset?{...makeBlock(type),...preset,type}:old?.type===type?{...old}:old&&isAttention(old.type)&&isAttention(type)?replaceAttention(old,type,makeBlock):makeBlock(type);
  if(!preset&&!replace&&isAttention(type)&&draft.input.kind==='pair'){
    const before=layers.slice(0,index);
    if(!before.some(l=>l.type==='targetSequence')&&before.some(l=>isAttention(l.type)&&l.role!==0))layer.role=1;
  }
  layers.splice(index,replace?1:0,layer);
  const inspect=()=>analyze({input:draft.input,layers});
  let result=inspect(),row=result.rows[index],adjustment='';
  if(result.inputError)return {state:'no',reason:result.inputError,layer};
  if(!row||row.blocked){
    const failed=result.rows.findIndex(r=>r.error);
    return {state:'no',reason:failed>=0?'先修正上游第 '+(failed+1)+' 层。'+result.rows[failed].error:'缺少上游输出。',layer};
  }
  if(row.error&&isAttention(type)&&/整除|K\/V 头数/.test(row.error)){
    const width=index?result.rows[index-1].shape.at(-1):draft.input.d;
    const choices=Array.from({length:Math.min(64,width||0)},(_,i)=>i+1).filter(n=>width%n===0);
    choices.sort((a,b)=>Math.abs(a-layer.heads)-Math.abs(b-layer.heads));
    for(const heads of choices){
      if(type==='gqa'){
        const divisors=choices.filter(k=>k>=2&&k<=32&&k<heads&&heads%k===0);
        if(!divisors.length)continue;
        layer.kvHeads=divisors.includes(layer.kvHeads)?layer.kvHeads:Math.min(...divisors);
      }
      layer.heads=heads;result=inspect();row=result.rows[index];
      if(!row.error)adjustment='按特征宽度 '+width+' 使用 '+heads+' 个查询头'+(type==='gqa'?'、'+layer.kvHeads+' 个 K/V 头':'')+'。';
      break;
    }
  }
  if(row.error)return {state:'no',reason:row.error,layer};
  const ports=shapeText(row.input)+' → '+shapeText(row.shape);
  const failed=result.rows.findIndex((r,i)=>i>index&&r.error);
  if(failed>=0)return {state:'adjust',reason:adjustment+'此处可连接。下游 '+blocks[layers[failed].type].name+' 需要调整。'+result.rows[failed].error,ports,layer};
  if(result.pending||adjustment)return {state:'adjust',reason:adjustment+result.pending,ports,layer};
  if(type==='cls'&&!layers.slice(0,index).some(l=>l.type==='patch'))return {state:'adjust',ports,reason:'尺寸匹配。此层读取第一个词元，需要在上游提供 CLS 分类词元。',layer};
  if(['point','pointmax','pointmean'].includes(type)&&draft.input.kind!=='points')return {state:'adjust',ports,reason:'尺寸匹配。需确认第一维代表点集，并检查聚合是否应忽略点的顺序。',layer};
  if(['rnn','gru','lstm'].includes(type)&&draft.input.kind==='points')return {state:'adjust',ports,reason:'循环层依赖顺序。需要先为点集定义有意义的遍历顺序。',layer};
  return {state:'ok',reason:'整条网络尺寸已连通，此层 '+row.params.toLocaleString('zh-CN')+' 个可训练参数。',ports,layer};
}
