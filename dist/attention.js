// Attention roles describe the source of Q/K/V; the mechanism describes how attention is computed.
export const roles=['自注意力','因果自注意力','交叉注意力'];
const role=['注意力连接',0,2,0,roles];
const heads=['查询头数',1,64,4];
const pre=['归一化顺序',0,1,0,['Post-LN · 残差相加后归一化','Pre-LN · 子层计算前归一化']];
export const attentionTypes=['mha','gqa','mqa','sliding'];
export const attentionBlocks={
  mha:{name:'MHA',label:'多头注意力',hint:'每个查询头各用一组键和值，同一位置可以从不同子空间读取信息。',paper:'1706.03762',fields:{role,heads,pre}},
  gqa:{name:'GQA',label:'分组查询注意力',hint:'把查询头分组，每组共享一套 K/V 投影。调节 K/V 头数可以改变共享程度和参数量。',paper:'2305.13245',fields:{role,heads,kvHeads:['K/V 头数',2,32,2],pre}},
  mqa:{name:'MQA',label:'多查询注意力',hint:'所有查询头共享一套 K/V 投影，Q 仍保留多个头。',paper:'1911.02150',fields:{role,heads,pre}},
  sliding:{name:'Sliding Window',label:'滑动窗口自注意力',hint:'每个位置只读取半径内的一维词元。因果模式只读取当前及此前的位置。教学代码用显式掩码表示窗口。',paper:'2004.05150',fields:{role:['注意力连接',0,1,0,roles.slice(0,2)],heads,radius:['窗口半径（词元）',1,2048,4],pre}}
};
for(const block of Object.values(attentionBlocks))block.group='attention';
export const transformerBlocks={
  ...attentionBlocks,
  ffn:{name:'FFN',label:'逐词元前馈网络',group:'filter',hint:'对每个词元独立应用两层线性映射，中间经过激活，再接残差与层归一化。',fields:{target:['作用分支',0,1,0,['输入 / 编码器','解码器']],ff:['前馈层宽度',1,4096,128],act:['激活函数',0,2,0,['ReLU','GELU','SiLU']],pre}},
  targetSequence:{name:'目标序列',label:'取出解码器输出',group:'shape',hint:'从源、目标两路张量中取出目标序列，交给词表投影层。'}
};
export const isAttention=type=>Object.hasOwn(attentionBlocks,type);
export const keyValueHeads=layer=>layer.type==='mqa'?1:layer.type==='gqa'?layer.kvHeads:layer.heads;
export function attentionRole(layer,paired){
  const branch=paired?(layer.role===0?'编码器':'解码器'):'';
  return branch+roles[layer.role];
}
export function replaceAttention(previous,type,make){
  const next=make(type);
  for(const key of Object.keys(next))if(key!=='type'&&Object.hasOwn(previous,key))next[key]=previous[key];
  if(type==='gqa'&&next.heads%next.kvHeads!==0){
    for(let n=2;n<next.heads;n++)if(next.heads%n===0){next.kvHeads=n;break;}
  }
  return next;
}
// Open older saved encoder/decoder blocks as the exact sublayers they represented.
export function expandTransformerLayer(layer,make){
  if(!['attention','encoder','decoder'].includes(layer.type))return [layer];
  const decoder=layer.type==='decoder',pre=Number(layer.type==='attention');
  const self={...make('mha'),heads:layer.heads,role:decoder?1:0,pre};
  const ff={...make('ffn'),ff:layer.ff,target:Number(decoder),pre};
  return decoder?[self,{...self,role:2},ff,make('targetSequence')]:[self,ff];
}
export function attentionRow(layer,input,ctx){
  const {type,role,heads,pre}=layer,d=input.at(-1),paired=ctx.mode==='paired';
  const row=(shape,params,code,...helpers)=>({input,shape,params,code,helpers});
  if(type==='targetSequence'){
    if(!paired)return {error:'取出目标序列需要源、目标两路张量。'};
    ctx.mode='tensor';return row(input.slice(1),0,'SelectTarget()','SelectTarget');
  }
  if(!paired&&input.length!==2)return {error:'此模块需要「词元数 × 特征宽度」的序列。'};
  if(type==='ffn'){
    const act=['ReLU','GELU','SiLU'][layer.act];
    const code=`FeedForwardSublayer(${d}, ${layer.ff}, nn.${act}, target=${layer.target?'True':'False'}, pre_norm=${pre?'True':'False'})`;
    return row(input,2*d*layer.ff+layer.ff+3*d,code,'FeedForwardSublayer');
  }
  if(role===2&&!paired)return {error:'交叉注意力需要目标查询和单独的编码器记忆，请放在取出目标序列之前。'};
  if(d%heads)return {error:'特征宽度必须能被查询头数整除。'};
  const kv=keyValueHeads(layer);
  if(type==='gqa'&&(kv>=heads||heads%kv))return {error:'GQA 的 K/V 头数须小于查询头数、至少为 2，且能整除查询头数。'};
  const compact=type==='gqa'||type==='mqa',kvWidth=kv*(d/heads);
  const core=compact?`GroupedQueryAttention(${d}, query_heads=${heads}, kv_heads=${kv})`:`nn.MultiheadAttention(${d}, ${heads}, batch_first=True)`;
  const code=`AttentionSublayer(${core}, ${d}, role="${['self','causal','cross'][role]}", pre_norm=${pre?'True':'False'}${type==='sliding'?', radius='+layer.radius:''})`;
  // Query, key, value, output projections (with bias), plus the residual sublayer's LayerNorm.
  return row(input,(2*d+2*kvWidth)*(d+1)+2*d,code,...(compact?['GroupedQueryAttention']:[]),'AttentionSublayer');
}

export const attentionHelpers={
GroupedQueryAttention:`class GroupedQueryAttention(nn.Module):
    """Scaled dot-product attention with shared K/V; kv_heads=1 gives MQA."""
    def __init__(self, width, query_heads, kv_heads):
        super().__init__()
        self.query_heads = query_heads
        self.kv_heads = kv_heads
        self.head_dim = width // query_heads
        self.q_proj = nn.Linear(width, width)
        self.k_proj = nn.Linear(width, kv_heads * self.head_dim)
        self.v_proj = nn.Linear(width, kv_heads * self.head_dim)
        self.out_proj = nn.Linear(width, width)

    def split_heads(self, x, heads):
        return x.reshape(x.size(0), x.size(1), heads, self.head_dim).transpose(1, 2)

    def forward(self, query, key, value, attn_mask=None, need_weights=False):
        q = self.split_heads(self.q_proj(query), self.query_heads)
        k = self.split_heads(self.k_proj(key), self.kv_heads)
        v = self.split_heads(self.v_proj(value), self.kv_heads)
        group_size = self.query_heads // self.kv_heads
        # SDPA uses True for allowed positions. MultiheadAttention uses True for blocked ones.
        allowed = None if attn_mask is None else ~attn_mask
        z = nn.functional.scaled_dot_product_attention(q, k.repeat_interleave(group_size, dim=1),
                                                       v.repeat_interleave(group_size, dim=1), attn_mask=allowed)
        return self.out_proj(z.transpose(1, 2).reshape_as(query)), None`,
AttentionSublayer:`class AttentionSublayer(nn.Module):
    def __init__(self, attention, width, role="self", pre_norm=False, radius=None):
        super().__init__()
        self.attention = attention
        self.norm = nn.LayerNorm(width)
        self.role = role
        self.pre_norm = pre_norm
        self.radius = radius

    def forward(self, value):
        paired = isinstance(value, tuple)
        if paired:
            source, target = value
            x = source if self.role == "self" else target
        else:
            x = value
        q = self.norm(x) if self.pre_norm else x
        context = source if self.role == "cross" else q
        mask = None
        if self.role == "causal" or self.radius is not None:
            pos = torch.arange(x.size(1), device=x.device)
            offset = pos[:, None] - pos[None, :]
            mask = offset < 0 if self.role == "causal" else None
            if self.radius is not None:
                outside = offset.abs() > self.radius
                mask = outside if mask is None else mask | outside
        z, _ = self.attention(q, context, context, attn_mask=mask, need_weights=False)
        z = x + z
        if not self.pre_norm:
            z = self.norm(z)
        if paired:
            return (z, target) if self.role == "self" else (source, z)
        return z`,
FeedForwardSublayer:`class FeedForwardSublayer(nn.Module):
    def __init__(self, width, hidden, activation, target=False, pre_norm=False):
        super().__init__()
        self.ffn = nn.Sequential(nn.Linear(width, hidden), activation(), nn.Linear(hidden, width))
        self.norm = nn.LayerNorm(width)
        self.target = target
        self.pre_norm = pre_norm

    def forward(self, value):
        paired = isinstance(value, tuple)
        x = value[int(self.target)] if paired else value
        z = x + self.ffn(self.norm(x) if self.pre_norm else x)
        if not self.pre_norm:
            z = self.norm(z)
        if paired:
            return (value[0], z) if self.target else (z, value[1])
        return z`,
SelectTarget:`class SelectTarget(nn.Module):
    def forward(self, value):
        return value[1]`
};
