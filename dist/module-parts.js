// Components of the teaching implementations. A field points to the setting used by the Python exporter.
import {isAttention,attentionBlocks,keyValueHeads} from './attention.js';
const step=(name,detail='',field='',children=[])=>({name,detail,field,children});
const group=(name,children)=>step(name,'','',children);
const acts=['ReLU','GELU','SiLU'];
const attn=(cross=false)=>group(cross?'多头交叉注意力':'多头自注意力',[
  step('Q、K、V 投影',cross?'Q 来自目标，K 与 V 来自编码器记忆。':'同一组词元分别映射为查询、键和值。'),
  step('拆分注意力头','每个头单独计算点积。','heads'),step('缩放点积与掩码','将 QKᵀ 除以每头维度的平方根，再应用传入的掩码。'),
  step('Softmax 与加权求和','沿键位置归一化，再与 V 相乘。'),step('拼接各头与输出投影','恢复到模型宽度。')]);
const ffn=()=>group('逐词元前馈网络',[step('Linear · 扩展','映射至前馈层宽度。','ff'),step('ReLU','激活中间表示。'),step('Linear · 投影','映射回模型宽度。')]);
const fnorm=()=>step('LayerNorm','沿词元的特征维归一化。');
const add=()=>step('Add','与子层输入逐元素相加。');
const recurrent={
  rnn:[step('输入投影 + 隐状态投影'),step('tanh','得到当前隐藏状态并传入下一时间步。')],
  lstm:[group('输入与历史状态的仿射投影',[step('输入门 i · sigmoid'),step('遗忘门 f · sigmoid'),step('候选记忆 g · tanh'),step('输出门 o · sigmoid')]),step('更新记忆','cₜ = f ⊙ cₜ₋₁ + i ⊙ g'),step('读取隐藏状态','hₜ = o ⊙ tanh(cₜ)')],
  gru:[step('重置门 r · sigmoid'),step('更新门 z · sigmoid'),step('候选状态 n · tanh','重置门调节历史隐藏投影的贡献。'),step('插值更新','hₜ = (1 − z) ⊙ n + z ⊙ hₜ₋₁')]
};
export function networkParts(layer,row={}){
  const {type,out,s,k,act,merge}=layer;
  if(type==='se'||type==='cbam'){
    const steps=seq(type==='se'?'全局平均池化':'全局平均池化与最大池化','共享通道 MLP · 降维 → ReLU → 恢复通道','Sigmoid → 按通道加权');
    if(type==='cbam')steps.push(...seq('沿通道计算均值与最大值并拼接','7×7 空间卷积 → Sigmoid','按空间位置加权'));
    return steps;
  }
  if(type==='separable')return seq('Depthwise Conv2d · 每个输入通道单独卷积','Pointwise Conv2d · 1×1 通道混合');
  if(isAttention(type)){
    const cross=layer.role===2,local=type==='sliding';
    const headCount=keyValueHeads(layer);
    const core=group(attentionBlocks[type].label,[
      step('Q、K、V 投影',cross?'Q 取自目标，K、V 取自编码器输出。':'Q、K、V 取自当前序列。'),
      step('查询头与 K/V 头',layer.heads+' 个 Q 头，'+headCount+' 个 K/V 头。','heads'),
      step('缩放点积 QKᵀ / √dₕ',local?'屏蔽窗口半径以外的词元。':layer.role===1?'屏蔽查询位置之后的词元。':'读取完整上下文。'),
      step('Softmax 与 V 加权求和'),step('拼接各头 → 输出投影')
    ]);
    if(local&&layer.role===1)core.children[2].detail+=' 同时屏蔽未来词元。';
    return layer.pre?[fnorm(),core,add()]:[core,add(),fnorm()];
  }
  if(type==='ffn'){
    const inner=ffn();inner.children[1]=step(acts[layer.act]);
    return layer.pre?[fnorm(),inner,add()]:[inner,add(),fnorm()];
  }
  const double=()=>group('DoubleConv',[
    step('Conv2d ①','同尺寸填充，输出 '+out+' 个通道。','k1'),
    step(acts[act]||'ReLU','两次卷积共用此激活类型。','act'),
    step('Conv2d ②','可以只改变第二次卷积的感受野。','k2'),
    step(acts[act]||'ReLU','输出双卷积特征。')]);
  if(type==='residual'){
    const project=s!==1||row.input&&row.input[0]!==out;
    const skip=project?[step('Conv2d · 1 × 1','按主分支步幅投影到 '+out+' 通道。'),step('BatchNorm2d')]:
      row.input?[step('Identity','直接传递输入。')]:[step('Identity / 投影','由输入通道与步幅决定。')];
    return [group('主分支',[step('Conv2d ①','主核 '+k+' × '+k+'，步幅 '+s+'。','k'),step('BatchNorm2d ①'),step(acts[act],'主分支激活。','act'),step('Conv2d ②','步幅为 1，可单独改核。','secondK'),step('BatchNorm2d ②')]),group('捷径分支',skip),add(),step(acts[layer.finalAct]||acts[act],'合并后的激活可以单独替换。','finalAct')];
  }
  if(type==='down')return [double(),step('保存跳接','保留池化之前的特征。'),step('MaxPool2d','2 × 2 窗口，步幅 2。')];
  if(type==='bridge')return [double(),step('传递跳接','更深层处理不改变已保存的跳接。')];
  if(type==='up')return [step('ConvTranspose2d','2 × 2 转置卷积将空间尺寸加倍。'),step('读取跳接','取最近保存且尚未融合的编码特征。'),step(merge?'对齐通道 → Add':'Concat','在当前尺度融合两路特征。','merge'),double()];
  if(type==='attention')return [fnorm(),attn(),add(),fnorm(),ffn(),add()];
  if(type==='encoder')return [attn(),add(),fnorm(),ffn(),add(),fnorm()];
  if(type==='decoder')return [step('上三角因果掩码','遮住目标序列的未来位置。'),attn(),add(),fnorm(),attn(true),add(),fnorm(),ffn(),add(),fnorm()];
  if(type==='patch')return [step('Conv2d · 分块投影','核大小等于步幅。','k'),step('Flatten → Transpose','将空间网格排为词元序列。'),step('Concat · CLS','在每个样本的序列首位插入分类词元。'),step('Add · 位置嵌入','加上可学习的位置表示。')];
  if(type==='pair')return [step('源、目标取行'),step('共享 Embedding','查同一张词嵌入表。','out'),step('Add · 位置嵌入'),step('组合输出','保留源序列和右移目标序列。')];
  if(type==='point')return [step('共享 Linear','对每个点应用相同的线性映射。','out'),step('ReLU')];
  if(type==='cls')return [step('读取首词元'),fnorm()];
  if(recurrent[type])return [group('单个时间步',recurrent[type]),step('沿时间共享权重','将每步隐藏状态堆叠成输出序列。','out')];
  return [];
}
const seq=(...names)=>names.map(n=>step(n));
export function designParts(key,value){
  if(['std/mha','std/gqa','std/mqa'].includes(key)){
    const share={'std/mha':'每个查询头使用独立的 K、V','std/gqa':'组内查询头共享 K、V','std/mqa':'全部查询头共享一组 K、V'}[key];
    return seq('Q、K、V 投影',share,'缩放点积',value==='因果'?'屏蔽未来词元':'读取双向上下文','Softmax 与 V 加权求和','合并头与输出投影');
  }
  const sets={
    'std/window':['划分二维窗口','窗口内多头注意力','还原网格'],
    'std/shift':['循环移位','划分窗口并添加边界掩码','窗口内多头注意力','恢复原坐标'],
    'std/ffn':['线性扩展',value,'线性投影'],
    'std/se':['全局平均池化','通道降维与激活','通道恢复与 Sigmoid','按通道乘回输入'],
    'std/cbam':['全局平均池化与最大池化','共享 MLP 与通道加权','沿通道池化','空间卷积与逐位置加权'],
    'gpt/1':['词元投影到 Q、K、V',value==='局部因果'?'滑动窗口与因果掩码':'因果掩码','缩放点积与 Softmax','读取 V 并合并各头'],
    'bert/1':['双向多头自注意力','残差与 LayerNorm','逐词元前馈网络','残差与 LayerNorm'],
    'mobilenet/0':['逐通道拆分特征','每个通道独立做空间卷积','堆叠输出通道'],
    'mobilenet/1':['1×1 卷积','通道混合'],
    'swin/1':['二维网格分窗','窗口内相对位置偏置','多头自注意力','合并窗口'],
    'swin/2':value==='关闭移位'?['固定窗口划分','窗口多头自注意力']:['循环移位','窗口划分与边界掩码','窗口多头自注意力','反向移位'],
    'gat/1':['投影源节点与邻居','计算边的注意力分数','LeakyReLU','按邻域归一化'],
    'ppo/2':['时间差分残差','终止标志','GAE 反向累积'],
    'std/aspp':['并行空洞卷积','全局池化分支','上采样与拼接','逐点投影'],
    'std/pca':['训练集中心化','奇异值分解','按累计方差选维度','投影至主成分'],
    'std/replay':['记录状态、动作和奖励','记录下一状态与终止标志','选择索引','取样本批次'],
    'std/gae':['计算价值残差','按终止标志截断','沿时间反向累计'],
    'nerf/0':['像素坐标','由相机内参恢复方向','用外参换到世界系','按深度采样'],
    'nerf/1':['位置编码','位置 MLP','密度预测头','拼接方向编码','颜色预测头'],
    'nerf/2':['计算相邻深度差','密度转不透明度','累积透射率','加权合成像素'],
    'diffusion-policy/1':['采样时间步与噪声','动作块加噪','观测与时间条件编码','预测噪声','去噪更新'],
    'diffusion-policy/2':['截取动作块前缀','执行动作','接收新观测','重新规划'],
    'openvla/0':value==='仅 DINOv2'?['DINOv2 编码器','视觉投影','拼接指令词元']:value==='仅 SigLIP'?['SigLIP 编码器','视觉投影','拼接指令词元']:['DINOv2 与 SigLIP 双编码器','融合图像特征','视觉投影','拼接指令词元'],
    'openvla/1':['归一化动作','每维分箱','映射为动作词元'],
    'dreamerv3/1':['历史状态与动作','递归确定性状态','先验分布','结合观测计算后验','采样潜在状态'],
    'random-forest/2':['生成单树训练集','搜索候选分裂','根据停止条件生成叶节点','重复训练各棵树'],
    'random-forest/3':value==='类别概率'?['逐树得到叶节点类别频率','按树平均概率']:['逐树得到叶节点类别频率','按树平均概率','取最高概率类别'],
    'sam/2':['提示与图像交互','掩膜词元更新','上采样图像特征','掩膜预测'],
    'ddpm/0':['采样时间步','采样高斯噪声','按累计噪声日程混合'],
    'ppo/3':['新旧策略概率比','剪切概率比','比较两个代理目标','更新策略']
  };
  if(key==='diffusion-policy/0')return value==='ViT'?seq('图像分块投影','词元与位置编码','自注意力编码器','读取分类词元'):value==='小型 CNN'?seq('Conv2d','ReLU','MaxPool2d','Flatten','Linear'):seq('卷积干层','四级残差块','全局平均池化','线性观测投影');
  return seq(...(sets[key]||[]));
}
export function torchParts(type,params){
  const arg=(key,i,fallback)=>params.find(p=>p.key===key)?.shown??params.filter(p=>!p.key)[i]?.shown??fallback;
  if(['TransformerEncoderLayer','TransformerDecoderLayer'].includes(type)){
    const pre=arg('norm_first',7,'False');
    const activation=arg('activation',4,'relu');
    const ffnBlock=ffn();ffnBlock.children[1]=step('激活 · '+activation);ffnBlock.children.splice(2,0,step('Dropout'));
    const sublayers=[attn(),...(type==='TransformerDecoderLayer'?[attn(true)]:[]),ffnBlock];
    if(!['False','True'].includes(pre))return [step('归一化位置由 norm_first 决定',pre),...sublayers];
    return sublayers.flatMap(sub=>pre==='True'?[fnorm(),sub,step('Dropout'),add()]:[sub,step('Dropout'),add(),fnorm()]);
  }
  if(type==='MultiheadAttention')return attn().children;
  if(['LSTM','GRU','RNN'].includes(type)){
    if(type==='RNN')return [step('输入与历史状态投影'),step(arg('nonlinearity',3,'tanh')+' 更新'),step('沿时间共享权重')];
    return [group('单步递归',recurrent[type.toLowerCase()]),step('沿时间共享权重')];
  }
  return [];
}
