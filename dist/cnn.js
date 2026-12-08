import {extraBlocks, inputLayouts, applyExtra, pythonHelpers, startingNetwork} from './architectures.js';
import {transformerBlocks} from './attention.js';

// Shapes omit the leading batch dimension, which every block preserves.
const outputChannels = ['输出通道', 1, 2048, 16];
const kernel = ['核大小', 1, 31, 3];
const stride = ['步幅', 1, 32, 1];
const padding = ['填充', 0, 16, 1];
const poolFields={k:['核大小',1,31,2], s:['步幅',1,32,2]};
export const inputFields = {
  c: ['通道 C', 1, 2048, 3], h: ['高度 H', 1, 2048, 32], w: ['宽度 W', 1, 2048, 32]
};
export const blocks = {
  ...extraBlocks,
  conv: {name:'Conv2d', label:'卷积', group:'filter', hint:'核大小决定每次看多大一块区域，步幅决定每次移动几格，填充是在边缘补零的圈数。每个输出通道学习一组卷积权重。', fields:{out:outputChannels, k:kernel, s:stride, p:padding}},
  relu: {name:'ReLU', label:'激活', group:'activation', hint:'对每个值计算 max(0, x)。负数变为零，正数和张量形状保持不变。'},
  norm: {name:'BatchNorm2d', label:'批归一化', group:'activation', hint:'按通道归一化，并学习每个通道的缩放与偏移。'},
  pool: {name:'MaxPool2d', label:'最大池化', group:'reduce', hint:'在每个窗口取最大值。核大小和步幅都设为 2 时，高宽各减半，奇数边长向下取整。', fields:poolFields},
  avgpool: {name:'AvgPool2d', label:'平均池化', group:'reduce', hint:'对空间窗口内的特征取平均值。',fields:poolFields},
  gap: {name:'AdaptiveAvgPool2d', label:'全局平均池化', group:'reduce', hint:'把每个通道的整张特征图平均为一个数，保留 1 × 1 的空间轴。'},
  flatten: {name:'Flatten', label:'展平', group:'shape', hint:'将每个样本的全部特征排成向量，保留批次轴。'},
  linear: {name:'Linear', label:'全连接', group:'filter', hint:'把输入向量映射到指定维数，例如每个类别一个分数。', fields:{out:['输出维度',1,4096,10]}},
  dropout: {name:'Dropout', label:'随机失活', group:'activation', hint:'训练时按概率随机置零，推理时保留全部特征。', fields:{pct:['失活概率 (%)',0,100,50]}}
};

export function makeBlock(type) {
  const fields = Object.entries(blocks[type].fields || {});
  return {type, ...Object.fromEntries(fields.map(([key, spec]) => [key, spec[3]]))};
}

export function example(id='cnn') {
  return startingNetwork(id,makeBlock);
}

function invalidField(values, fields) {
  for (const [key, [name, min, max,, choices]] of Object.entries(fields || {})) {
    const n = values[key];
    if (choices && !Object.hasOwn(choices,n)) return name + '需要使用给定选项。';
    if (!Number.isInteger(n) || n < min || n > max) return name + '须为 ' + min + ' 至 ' + max + ' 的整数。';
  }
  return '';
}

function applyBlock(layer, input, ctx) {
  const {type, out, k, s} = layer;
  const {name, fields} = blocks[type];
  const error = invalidField(layer, fields);
  if (error) return {error};
  if (ctx.skips.length && !['down','bridge','up'].includes(type)) return {error:'还有待融合的跳接。请先加入 UpBlock，或在此处使用 Bottleneck。'};
  if (ctx.mode === 'tokens' && type !== 'pair') return {error:'整数词元需要先嵌入为向量。'};
  if (ctx.mode === 'paired' && !Object.hasOwn(transformerBlocks,type) && !['encoder','decoder'].includes(type)) return {error:'当前同时保留源序列和目标序列。可接注意力、FFN，或取出目标序列后连接输出层。'};
  if (Object.hasOwn(extraBlocks,type)) return applyExtra(layer,input,ctx);
  const [c,h,w] = input;
  if (['conv','pool','avgpool','gap','norm'].includes(type) && input.length !== 3) {
    return {error:name + ' 需要 C × H × W 特征图。请把它移到展平层之前。'};
  }
  let shape = input, params = 0, args = '';
  if (type === 'conv' || type === 'pool' || type === 'avgpool') {
    const p = type === 'conv' ? layer.p : 0;
    const side = n => Math.floor((n + 2*p - k) / s) + 1;
    if (side(h) < 1 || side(w) < 1) return {error:'窗口大于填充后的输入。请减小核、扩大输入或调整前面的下采样。'};
    shape = [type === 'conv' ? out : c, side(h), side(w)];
    if (type === 'conv') {
      params = out * (c*k*k + 1);
      args = `${c}, ${out}, kernel_size=${k}, stride=${s}, padding=${p}`;
    } else args = `kernel_size=${k}, stride=${s}`;
  } else if (type === 'norm') {
    params = 2*c;
    args = String(c);
  } else if (type === 'gap') {
    shape = [c,1,1];
    args = '(1, 1)';
  } else if (type === 'flatten') {
    shape = [input.reduce((size,n) => size*n, 1)];
    args = 'start_dim=1';
  } else if (type === 'linear') {
    if (input.length !== 1) return {error:'本实验室的全连接分类头接收特征向量。请先插入 Flatten 展平层。'};
    shape = [out];
    params = out * (c + 1);
    args = `${c}, ${out}`;
  } else if (type === 'dropout') {
    args = `p=${layer.pct/100}`;
  }
  return {input, shape, params, code:`nn.${name}(${args})`};
}

export const specsFor = input => inputLayouts[input.kind] || inputFields;
export function analyze({input, layers}) {
  const specs = specsFor(input);
  const inputError = invalidField(input, specs);
  const initial = input.kind === 'pair' ? [2,input.t] : Object.keys(specs).map(key=>input[key]);
  let shape = inputError ? null : initial;
  const ctx = {skips:[], mode:input.kind === 'pair' ? 'tokens' : 'tensor', vocab:input.v};
  let total = 0;
  const rows = layers.map(layer => {
    if (!shape) return {blocked:true};
    const row = applyBlock(layer, shape, ctx);
    shape = row.shape || null;
    total += row.params || 0;
    return row;
  });
  const pending = ctx.skips.length ? '仍有跳接等待融合，请补上 UpBlock。' : ctx.mode === 'paired' ? '用「取出解码器输出」取出目标序列。' : ctx.mode==='tokens' ? '请添加词嵌入。' : '';
  return {rows, inputError, total, shape, pending, ready:Boolean(shape && layers.length && !pending)};
}

export function networkDefinition(result, name='build_model') {
  const helpers = pythonHelpers(result.rows);
  return `${helpers ? helpers + '\n\n\n' : ''}def ${name}():
    return nn.Sequential(
${result.rows.map(row => '        ' + row.code + ',').join('\n')}
    )`;
}

export function toPython(draft, result = analyze(draft)) {
  if (!result.ready) return '';
  const input = draft.input;
  const shape = result.rows[0].input.join(', ');
  const tensor = input.kind === 'pair' ? `torch.zeros(1, ${shape}, dtype=torch.long)` : `torch.empty(1, ${shape})`;
  return `import torch
from torch import nn


${networkDefinition(result)}


if __name__ == "__main__":
    # PyTorch 2.x: verify shapes without allocating the weights or activations.
    with torch.device("meta"):
        model = build_model().eval()
        x = ${tensor}
        print("Output (N, ...):", tuple(model(x).shape))
        print("Parameters:", sum(p.numel() for p in model.parameters()))
`;
}
