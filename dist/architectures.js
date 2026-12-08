// Editable teaching networks. Shapes exclude the batch axis.
import {transformerBlocks,attentionHelpers,attentionRow,expandTransformerLayer} from './attention.js';
const width = ['特征宽度',1,1024,32], heads = ['注意力头数',1,32,4];
const ff = ['前馈层宽度',1,4096,128], vocab = ['词表大小',2,8192,128];
const ch = ['输出通道',1,1024,32];
const kernels={1:'1 × 1',3:'3 × 3',5:'5 × 5',7:'7 × 7'};
const activationNames=['ReLU','GELU','SiLU'];
const convPairFields={k1:['第一层卷积核',1,7,3,kernels],k2:['第二层卷积核',1,7,3,kernels],act:['卷积后激活',0,2,0,activationNames]};
const ratio=['通道压缩倍率',1,32,16];
export const extraBlocks = {
  ...transformerBlocks,
  se:{name:'SE',label:'通道注意力',group:'attention',hint:'全局平均池化后生成逐通道权重，再乘回特征图。',fields:{ratio}},
  cbam:{name:'CBAM',label:'通道与空间注意力',group:'attention',hint:'共享 MLP 同时读取平均池化与最大池化，再用空间卷积产生位置权重。',fields:{ratio}},
  separable:{name:'Depthwise Separable Conv',label:'深度可分离卷积',group:'filter',hint:'逐通道空间卷积后，用 1×1 逐点卷积混合各通道。',fields:{out:ch,k:['空间卷积核',1,7,3,kernels],s:['步幅',1,4,1]}},
  gelu:{name:'GELU',label:'平滑激活',group:'activation',hint:'用高斯累积分布平滑调制输入，可作为 ReLU 的替换实验。'},
  silu:{name:'SiLU',label:'门控激活',group:'activation',hint:'计算 x × sigmoid(x)，保留连续的负半轴响应。'},
  point:{name:'PointMLP',label:'共享逐点映射',group:'filter',hint:'把同一组线性权重应用到每个点，再逐点激活。',fields:{out:width}},
  pointmax:{name:'PointMax',label:'对称最大聚合',group:'reduce',hint:'沿点集维度取最大值，使分类表示与输入点顺序无关。'},
  pointmean:{name:'PointMean',label:'对称平均聚合',group:'reduce',hint:'用逐通道平均汇集点特征，可替换最大聚合作为对照。'},
  residual:{name:'BasicBlock',label:'残差单元',group:'filter',hint:'主分支经过两次卷积，与捷径相加后激活。通道或步幅改变时，用 1×1 投影对齐捷径。',fields:{out:ch,s:['步幅',1,4,1],k:['主分支卷积核',1,7,3,kernels],act:['激活函数',0,2,0,activationNames],secondK:['第二层核',0,7,0,{0:'沿用主分支核',...kernels}],finalAct:['合并后激活',-1,2,-1,{'-1':'沿用主分支激活',...activationNames}]}},
  patch:{name:'PatchEmbedding',label:'图像块嵌入',group:'shape',hint:'把不重叠图块投影为词元，拼上分类词元并加入可学习的位置嵌入。',fields:{k:['图块边长',1,64,4],out:width}},
  attention:{name:'EncoderLayer',label:'自注意力编码层',group:'activation',hint:'各词元通过多头注意力交换信息，再经前馈网络与残差连接更新。',fields:{heads,ff}},
  cls:{name:'ClassToken',label:'读取分类词元',group:'reduce',hint:'取序列首位的分类词元并做层归一化，再送入分类头。'},
  down:{name:'DownBlock',label:'编码并保存跳接',group:'filter',hint:'两次卷积提取细节，另存特征供解码器使用，主路经 2×2 池化。',fields:{out:ch,...convPairFields}},
  bridge:{name:'Bottleneck',label:'底部卷积',group:'filter',hint:'在最低空间分辨率上提取上下文，并保留尚待融合的跳接。',fields:{out:ch,...convPairFields}},
  up:{name:'UpBlock',label:'上采样与跳接拼接',group:'reduce',hint:'转置卷积上采样，取出最近保存的同尺度特征。拼接会增加通道，相加时用投影对齐通道。',fields:{out:ch,...convPairFields,merge:['跳接融合',0,1,0,['通道拼接','逐元素相加']]}},
  rnn:{name:'RNN',label:'循环单元',group:'filter',hint:'在时间轴上逐步更新隐藏状态，保留每步输出。',fields:{out:width}},
  gru:{name:'GRU',label:'门控循环单元',group:'filter',hint:'重置门与更新门控制历史信息的保留。',fields:{out:width}},
  lstm:{name:'LSTM',label:'长短期记忆单元',group:'filter',hint:'借助输入门、遗忘门和输出门更新记忆。',fields:{out:width}},
  last:{name:'LastStep',label:'读最后时间步',group:'reduce',hint:'取最后一个时间步的隐藏向量。'},
  pair:{name:'Embedding',label:'词嵌入与位置嵌入',group:'shape',hint:'源序列和右移的目标序列共用词嵌入表，分别加上可学习的位置嵌入。',fields:{out:width}},
  encoder:{name:'SourceEncoder',label:'源序列编码器',group:'activation',hint:'对源词元执行双向自注意力，目标词元保留给解码器。',fields:{heads,ff}},
  decoder:{name:'TargetDecoder',label:'目标序列解码器',group:'activation',hint:'先做因果自注意力，再通过交叉注意力读取源序列。',fields:{heads,ff}},
  tokenout:{name:'Linear',label:'词表投影',group:'filter',hint:'把每个目标位置的特征投影为词表分数。',fields:{out:vocab}},
};
export const presetNotes = {
  pointnet:'PointNet 分类骨干教学版。共享逐点 MLP 与对称聚合保留点集的置换不变性，此模板省略 T-Net 对齐子网。',
  cnn:'从小图像分类器开始，改变卷积核、步幅或池化位置。',
  mlp:'向量分类示例。改变隐藏层宽度，或插入新的全连接层和激活函数。',
  vgg:'小图像 VGG 教学版。五个卷积组保留 VGG-11 的卷积数，使用紧凑通道和全局平均池化分类头。',
  resnet:'小图像 ResNet-18 教学版。四个阶段各有两个 BasicBlock，单元内部含主分支、捷径和逐元素加法。',
  vit:'紧凑 ViT 分类器。图块和分类词元进入编码器，分类头读取首词元。',
  unet:'两级 U-Net 教学版。编码器保存两条跳接，解码器按相反顺序融合。卷积使用同尺寸填充。',
  transformer:'编码器用自注意力读取源序列。解码器先读取已生成的词元，再用交叉注意力读取编码器输出。可在各自的积木上替换注意力。',
  rnn:'序列分类器。循环层逐步更新状态，读取最后一步用于分类。',
  lstm:'序列分类器。LSTM 同时维护隐藏状态与记忆状态。',
  gru:'序列分类器。GRU 用门控制保留多少历史信息。'
};
export const inputLayouts = {
  points:{t:['点数',1,8192,128],d:['每点特征数',1,128,3]}, vector:{n:['输入维度',1,65536,128]}, seq:{t:['序列长度',1,2048,16],d:['每步特征数',1,2048,8]},
  pair:{t:['序列长度',1,512,16],v:vocab}
};
export function startingNetwork(id,make) {
  const b=(type,fields={})=>Object.assign(make(type),fields);
  let input={c:3,h:32,w:32}, layers;
  const head=()=>[b('gap'),b('flatten'),b('linear')];
  if(id==='pointnet'){input={kind:'points',t:128,d:3};layers=[b('point',{out:32}),b('point',{out:64}),b('pointmax'),b('linear')];}
  else if(id==='resnet') {
    layers=[b('conv'),b('norm'),b('relu')];
    [16,32,64,128].forEach((out,i)=>layers.push(b('residual',{out,s:i?2:1}),b('residual',{out})));
    layers.push(...head());
  } else if(id==='vgg') {
    layers=[];
    [[16,1],[32,1],[64,2],[128,2],[128,2]].forEach(([out,n])=>{
      for(let i=0;i<n;i++)layers.push(b('conv',{out}),b('relu'));
      layers.push(b('pool'));
    });layers.push(...head());
  } else if(id==='vit') layers=[b('patch'),b('attention'),b('attention'),b('cls'),b('linear')];
  else if(id==='unet') layers=[b('down',{out:16}),b('down',{out:32}),b('bridge',{out:64}),b('up',{out:32}),b('up',{out:16}),b('conv',{out:2,k:1,p:0})];
  else if(id==='mlp'){input={kind:'vector',n:128};layers=[b('linear',{out:64}),b('relu'),b('linear')];}
  else if(['rnn','lstm','gru'].includes(id)){input={kind:'seq',t:16,d:8};layers=[b(id),b('last'),b('linear')];}
  else if(id==='transformer'){input={kind:'pair',t:16,v:128};layers=[b('pair'),b('encoder'),b('decoder'),b('tokenout',{out:128})];}
  else layers=['conv','relu','pool','flatten','linear'].map(type=>b(type));
  return {input,layers:layers.flatMap(l=>expandTransformerLayer(l,make))};
}

const helpers = {
...attentionHelpers,
ChannelAttention:`class ChannelAttention(nn.Module):
    def __init__(self, channels, ratio, spatial=False):
        super().__init__()
        hidden = max(1, channels // ratio)
        self.mlp = nn.Sequential(nn.Conv2d(channels, hidden, 1), nn.ReLU(), nn.Conv2d(hidden, channels, 1))
        self.spatial = nn.Conv2d(2, 1, 7, padding=3, bias=False) if spatial else None

    def forward(self, x):
        scores = self.mlp(x.mean(dim=(2, 3), keepdim=True))
        if self.spatial is not None:
            scores = scores + self.mlp(x.amax(dim=(2, 3), keepdim=True))
        x = x * scores.sigmoid()
        if self.spatial is not None:
            summary = torch.cat([x.mean(dim=1, keepdim=True), x.amax(dim=1, keepdim=True)], dim=1)
            x = x * self.spatial(summary).sigmoid()
        return x`,
BasicBlock:`class BasicBlock(nn.Module):
    def __init__(self, c, out, stride, kernel, activation, second_kernel=None, final_activation=None):
        super().__init__()
        second_kernel = second_kernel or kernel
        self.act = (final_activation or activation)()
        self.main = nn.Sequential(nn.Conv2d(c, out, kernel, stride, kernel // 2, bias=False), nn.BatchNorm2d(out),
                                  activation(), nn.Conv2d(out, out, second_kernel, padding=second_kernel // 2, bias=False), nn.BatchNorm2d(out))
        self.skip = nn.Identity() if c == out and stride == 1 else nn.Sequential(
            nn.Conv2d(c, out, 1, stride, bias=False), nn.BatchNorm2d(out))

    def forward(self, x):
        return self.act(self.main(x) + self.skip(x))`,
PatchEmbedding:`class PatchEmbedding(nn.Module):
    def __init__(self, c, d, k, length):
        super().__init__()
        self.proj = nn.Conv2d(c, d, k, stride=k)
        self.cls = nn.Parameter(torch.zeros(1, 1, d))
        self.pos = nn.Parameter(torch.zeros(1, length, d))
        nn.init.normal_(self.pos, std=0.02)

    def forward(self, x):
        z = self.proj(x).flatten(2).transpose(1, 2)
        return torch.cat([self.cls.expand(z.size(0), -1, -1), z], dim=1) + self.pos`,
PointPool:`class PointPool(nn.Module):
    def __init__(self, mode):
        super().__init__()
        self.mode = mode

    def forward(self, x):
        return x.amax(dim=1) if self.mode == "max" else x.mean(dim=1)`,
ReadStep:`class ReadStep(nn.Module):
    def __init__(self, index, width=None):
        super().__init__()
        self.index = index
        self.norm = nn.LayerNorm(width) if width else nn.Identity()

    def forward(self, x):
        return self.norm(x[:, self.index])`,
Recurrent:`class Recurrent(nn.Module):
    def __init__(self, cell, d, out):
        super().__init__()
        self.cell = cell(d, out, batch_first=True)

    def forward(self, x):
        return self.cell(x)[0]`,
DoubleConv:`def double_conv(c, out, k1=3, k2=3, act=nn.ReLU):
    return nn.Sequential(nn.Conv2d(c, out, k1, padding=k1 // 2), act(),
                         nn.Conv2d(out, out, k2, padding=k2 // 2), act())`,
DownBlock:`class DownBlock(nn.Module):
    def __init__(self, c, out, k1=3, k2=3, act=nn.ReLU):
        super().__init__()
        self.conv = double_conv(c, out, k1, k2, act)

    def forward(self, value):
        x, skips = value if isinstance(value, tuple) else (value, ())
        skip = self.conv(x)
        return nn.functional.max_pool2d(skip, 2), skips + (skip,)`,
Bottleneck:`class Bottleneck(nn.Module):
    def __init__(self, c, out, k1=3, k2=3, act=nn.ReLU):
        super().__init__()
        self.conv = double_conv(c, out, k1, k2, act)

    def forward(self, value):
        x, skips = value
        return self.conv(x), skips`,
UpBlock:`class UpBlock(nn.Module):
    def __init__(self, c, skip_channels, out, add, k1=3, k2=3, act=nn.ReLU):
        super().__init__()
        self.up = nn.ConvTranspose2d(c, out, 2, stride=2)
        self.add = add
        self.align = nn.Conv2d(skip_channels, out, 1) if add and skip_channels != out else nn.Identity()
        self.fuse = double_conv(out if add else out + skip_channels, out, k1, k2, act)

    def forward(self, value):
        x, skips = value
        up = self.up(x)
        merged = up + self.align(skips[-1]) if self.add else torch.cat([up, skips[-1]], dim=1)
        z = self.fuse(merged)
        return (z, skips[:-1]) if len(skips) > 1 else z`,
TokenEmbedding:`class TokenEmbedding(nn.Module):
    def __init__(self, vocab, length, d):
        super().__init__()
        self.words = nn.Embedding(vocab, d)
        self.pos = nn.Parameter(torch.zeros(1, length, d))
        nn.init.normal_(self.pos, std=0.02)

    def forward(self, tokens):
        return self.words(tokens[:, 0]) + self.pos, self.words(tokens[:, 1]) + self.pos`,
SourceEncoder:`class SourceEncoder(nn.TransformerEncoderLayer):
    def forward(self, value):
        src, tgt = value
        return super().forward(src), tgt`,
TargetDecoder:`class TargetDecoder(nn.TransformerDecoderLayer):
    def forward(self, value):
        memory, tgt = value
        mask = torch.ones(tgt.size(1), tgt.size(1), device=tgt.device, dtype=torch.bool).triu(1)
        return super().forward(tgt, memory, tgt_mask=mask)`
};
export function pythonHelpers(rows) {
  return [...new Set(rows.flatMap(r=>r.helpers||[]))].map(name=>helpers[name]).join('\n\n\n');
}
export function applyExtra(layer,input,ctx) {
  const {type,out,s,k,heads,ff}=layer;
  const [c,h,w]=input, d=input.at(-1);
  const err=error=>({error});
  const row=(shape,params,code,...helpers)=>({input,shape,params,code,helpers});
  if(Object.hasOwn(transformerBlocks,type))return attentionRow(layer,input,ctx);
  if(['se','cbam','separable'].includes(type)){
    if(input.length!==3)return err('需要尚未展平的 C × H × W 特征图。');
    if(type==='separable')return row([out,Math.ceil(h/s),Math.ceil(w/s)],c*k*k+c*out+out,`nn.Sequential(nn.Conv2d(${c}, ${c}, ${k}, stride=${s}, padding=${(k-1)/2}, groups=${c}, bias=False), nn.Conv2d(${c}, ${out}, 1))`);
    const hidden=Math.max(1,Math.floor(c/layer.ratio)),spatial=type==='cbam';
    return row(input,2*c*hidden+hidden+c+(spatial?98:0),`ChannelAttention(${c}, ${layer.ratio}, spatial=${spatial?'True':'False'})`,'ChannelAttention');
  }
  const double=(cin,cout)=>(layer.k1**2*cin+1)*cout+(layer.k2**2*cout+1)*cout;
  const pairArgs=()=>`, ${layer.k1}, ${layer.k2}, nn.${activationNames[layer.act]}`;
  if(['residual','down','bridge','up','patch'].includes(type)&&input.length!==3)return err('此模块需要 C × H × W 特征图。');
  if(['point','pointmax','pointmean','rnn','gru','lstm','last','cls','attention','tokenout'].includes(type)&&input.length!==2)return err('此模块需要“序列长度 × 特征宽度”。');
  if(['encoder','decoder','attention'].includes(type)&&d%heads)return err('特征宽度必须能被注意力头数整除。');
  if(type==='residual'){
    const projection=c!==out||s!==1;
    const act=activationNames[layer.act];
    const second=layer.secondK||k;
    const overrides=layer.secondK||layer.finalAct>=0 ? `, ${second}, nn.${activationNames[layer.finalAct]||act}` : '';
    return row([out,Math.ceil(h/s),Math.ceil(w/s)],k*k*c*out+second*second*out*out+4*out+(projection?c*out+2*out:0),`BasicBlock(${c}, ${out}, ${s}, ${k}, nn.${act}${overrides})`,'BasicBlock');
  }
  if(type==='patch'){
    if(h%k||w%k)return err('图像高宽应能被图块边长整除。');
    const t=h*w/(k*k)+1;
    return row([t,out],out*(c*k*k+1+t+1),`PatchEmbedding(${c}, ${out}, ${k}, ${t})`,'PatchEmbedding');
  }
  if(type==='down'){
    if(h%2||w%2)return err('带跳接的编码要求偶数高宽，使上采样后可与原尺度拼接。');
    ctx.skips.push([out,h,w]);return row([out,h/2,w/2],double(c,out),`DownBlock(${c}, ${out}${pairArgs()})`,'DoubleConv','DownBlock');
  }
  if(type==='bridge'||type==='up'){
    if(!ctx.skips.length)return err('需要上游 DownBlock 保存的跳接。');
    if(type==='bridge')return row([out,h,w],double(c,out),`Bottleneck(${c}, ${out}${pairArgs()})`,'DoubleConv','Bottleneck');
    const [skip,sh,sw]=ctx.skips.pop();
    if(sh!==2*h||sw!==2*w)return err('上采样的高宽与跳接尺寸不一致。');
    const add=layer.merge===1;
    const alignment=add&&skip!==out?(skip+1)*out:0;
    return row([out,sh,sw],4*c*out+out+alignment+double(add?out:skip+out,out),`UpBlock(${c}, ${skip}, ${out}, ${add?'True':'False'}${pairArgs()})`,'DoubleConv','UpBlock');
  }
  if(['rnn','gru','lstm'].includes(type)){
    const gates={rnn:1,gru:3,lstm:4}[type];
    return row([c,out],gates*out*(d+out+2),`Recurrent(nn.${type.toUpperCase()}, ${d}, ${out})`,'Recurrent');
  }
  if(type==='gelu'||type==='silu')return row(input,0,type==='gelu'?'nn.GELU()':'nn.SiLU()');
  if(type==='point')return row([c,out],out*(d+1),`nn.Sequential(nn.Linear(${d}, ${out}), nn.ReLU())`);
  if(type==='pointmax'||type==='pointmean')return row([d],0,`PointPool("${type==='pointmax'?'max':'mean'}")`,'PointPool');
  if(type==='cls')return row([d],2*d,`ReadStep(0, ${d})`,'ReadStep');
  if(type==='last')return row([d],0,'ReadStep(-1)','ReadStep');
  if(type==='pair'){
    if(ctx.mode!=='tokens')return err('此嵌入模块需要源与目标的整数词元输入。');
    ctx.mode='paired';return row([2,h,out],(ctx.vocab+h)*out,`TokenEmbedding(${ctx.vocab}, ${h}, ${out})`,'TokenEmbedding');
  }
  if(['attention','encoder','decoder'].includes(type)){
    const args=`${d}, ${heads}, dim_feedforward=${ff}, dropout=0.0, batch_first=True`;
    const enc=4*d*d+9*d+2*d*ff+ff;
    if(type==='attention')return row(input,enc,`nn.TransformerEncoderLayer(${args}, norm_first=True)`);
    if(ctx.mode!=='paired')return err('需要嵌入后的源序列和目标序列。');
    if(type==='encoder')return row(input,enc,`SourceEncoder(${args})`,'SourceEncoder');
    ctx.mode='tensor';return row([h,d],enc+4*d*d+6*d,`TargetDecoder(${args})`,'TargetDecoder');
  }
  if(type==='tokenout')return row([c,out],out*(d+1),`nn.Linear(${d}, ${out})`);
}
