// Each pair describes the principal input and output of one published mechanism.
// Training objectives and parallel branches can have additional inputs.
export const portNames={
 table:'样本特征表',vec:'特征向量',image:'二维图像',map:'二维特征图',volume:'三维体数据',grid:'带网格位置的图块词元',seq:'词元或时间序列特征',ids:'离散词元 ID',graph:'图结构与节点特征',points:'三维点集',coord:'空间坐标',ray:'相机射线与采样点',field:'颜色与密度场',gauss:'三维高斯集合',mask:'像素掩膜',boxes:'候选框',flow:'像素流场',latent:'潜在表示',noise:'噪声或含噪样本',dist:'概率分布',score:'预测分数',label:'预测类别',pred:'数值预测',features:'数值特征',model:'模型或参数',loss:'训练目标',grad:'梯度或参数更新',tree:'决策树节点',trees:'树集合',neighbors:'近邻集合',matrix:'核或分解矩阵',centers:'聚类中心',weights:'样本权重',obs:'环境观测',action:'动作',steps:'状态转移样本',traj:'交互轨迹',q:'动作价值',value:'状态价值',adv:'优势估计',reward:'奖励或回报',task:'任务或数据集',prompt:'提示信息',pair:'偏好样本对',unknown:'接口待定义'
};
const signatures={
 'linear-regression':'table:table table:model model:pred?', 'logistic-regression':'table:score score:dist dist:loss? dist:label',
 ridge:'table:table table:loss? loss:model model:pred?',lasso:'table:table table:loss? loss:model model:pred?',
 'elastic-net':'table:table table:loss? loss:model model:pred?',svm:'table:matrix matrix:loss? loss:model model:score?',
 knn:'table:table table:matrix? matrix:neighbors neighbors:pred?', 'decision-tree':'table:tree tree:tree tree:tree tree:dist',
 'random-forest':'table:table table:table table:trees? trees:dist?', 'extra-trees':'table:table table:tree tree:tree tree:dist?',
 adaboost:'table:weights weights:model? model:weights? model:label?',gbdt:'table:pred pred:grad? grad:tree? tree:pred?',
 xgboost:'pred:grad? grad:tree? tree:tree tree:score?',lightgbm:'table:table? table:table table:matrix matrix:model?',
 catboost:'table:table table:table? table:model? model:score?', 'naive-bayes':'table:dist? table:dist? dist:score? score:label',
 kmeans:'table:centers centers:label? label:centers? centers:centers?',dbscan:'table:neighbors neighbors:label label:label? label:label',
 gmm:'table:dist dist:dist? dist:model? model:dist?',pca:'table:table table:matrix matrix:matrix matrix:table?',
 'gaussian-process':'table:dist table:matrix matrix:dist? dist:pred',krr:'table:table table:matrix matrix:model? model:pred?',
 tabpfn:'task:model table:seq? seq:seq seq:dist',tabm:'table:vec vec:vec vec:vec vec:pred?',
 'tabpfn-3-5':'task:model table:seq seq:model? model:pred?', 'isolation-forest':'table:table table:trees trees:vec? vec:score',
 'dap-iap':'image:vec vec:model? vec:vec? vec:label?',ale:'image:vec label:vec vec:score? score:label',
 '3dgs':'points:gauss gauss:gauss? gauss:image?',alexnet:'image:map map:map vec:vec vec:score',
 densenet:'map:map? map:map map:map? map:map',efficientnet:'image:map model:model map:map map:score',
 mobilenet:'map:map map:map map:map map:score',tcn:'seq:seq seq:seq seq:seq seq:pred',
 bert:'ids:seq seq:seq seq:loss? seq:score',gpt:'ids:seq seq:seq seq:seq seq:score',
 swin:'image:grid grid:grid grid:grid grid:grid',gcn:'graph:graph graph:graph graph:graph graph:score',
 gat:'graph:graph graph:score score:graph? graph:graph',autoencoder:'features:latent latent:latent latent:features features:loss?',
 vae:'features:dist dist:latent latent:dist dist:loss?',gan:'noise:latent latent:image image:score score:grad?',
 ddpm:'image:noise? ids:vec noise:noise? noise:image?', 'latent-diffusion':'image:latent latent:noise? seq:latent? latent:image',
 mamba:'seq:seq seq:seq seq:seq seq:seq',mamba2:'seq:seq seq:seq seq:seq seq:seq',
 fno:'features:map map:matrix matrix:matrix matrix:pred?',deeponet:'features:vec vec:vec coord:vec vec:pred?',
 pinn:'coord:coord coord:pred pred:grad? grad:loss?',maml:'task:task task:model? model:loss? loss:grad',
 reptile:'task:task task:model? model:grad? grad:model?',clip:'image:vec ids:vec vec:loss? vec:score?',
 yolo:'image:map map:boxes boxes:loss? boxes:boxes',sam:'image:map prompt:vec map:mask? mask:score?',
 dit:'latent:seq ids:vec seq:seq? seq:noise',graphsage:'graph:graph graph:graph graph:graph graph:vec',
 kan:'vec:vec vec:vec vec:vec model:model',moe:'seq:score score:weights weights:seq? seq:seq?',
 dinov2:'image:image image:seq? seq:loss? seq:vec',dann:'features:vec vec:score vec:score grad:grad',
 'meta-transfer-hard':'task:model model:model vec:score task:task','prototype-completion':'image:vec task:vec vec:vec? vec:score?',
 'trpn-d':'image:vec vec:graph graph:graph graph:score',latentaugment:'image:latent latent:latent latent:image image:model?',
 'models-genesis':'volume:volume volume:volume volume:volume volume:model?',hrnet:'image:map map:map? map:score',
 'mask-rcnn':'image:map map:map? map:mask?',deeplab:'image:map map:map map:mask',
 'unet-plus-plus':'image:map map:map? map:mask',nnunet:'task:vec vec:model model:mask?',
 medsam:'image:map prompt:vec map:mask?',cellpose:'image:map map:flow flow:mask',
 cellpose2:'task:model image:mask? mask:model?',cellpose3:'image:image image:image image:loss?',
 microsam:'image:map map:mask? mask:model?',nerf:'coord:ray? ray:field field:image?',
 '4d-gs':'points:gauss gauss:gauss? gauss:image?', 'diffusion-policy':'obs:vec noise:action? action:obs?',
 openvla:'image:seq? action:ids seq:action?', 'q-learning':'obs:ids ids:q q:action steps:q?',
 sarsa:'obs:action? action:steps? obs:action? steps:q?',reinforce:'obs:dist dist:traj? traj:reward reward:grad?',
 dqn:'obs:vec vec:q steps:steps model:model', 'double-dqn':'obs:q obs:q steps:steps steps:q?',
 'dueling-dqn':'obs:vec vec:value vec:q q:q?', 'prioritized-replay':'steps:steps steps:weights? weights:steps? steps:weights?',
 a3c:'task:traj obs:dist traj:adv? adv:grad?',trpo:'traj:adv? adv:loss? dist:loss? loss:grad',
 ppo:'obs:dist steps:traj traj:adv? adv:loss?',ddpg:'obs:action obs:q? steps:steps model:model',
 td3:'obs:action obs:q? action:q? q:grad?',sac:'obs:dist obs:q? steps:steps model:model',
 rainbow:'obs:dist traj:q? steps:steps? steps:q?',alphazero:'obs:dist dist:action? action:traj? traj:loss?',
 muzero:'obs:latent latent:latent? latent:dist dist:loss?',dreamerv3:'obs:latent latent:latent? latent:traj? traj:grad?',
 cql:'steps:steps obs:q? q:loss? q:action',iql:'obs:value obs:q? q:adv? adv:loss?',
 'decision-transformer':'traj:traj traj:seq seq:seq seq:action',dpo:'pair:pair pair:score? score:loss loss:grad',
 grpo:'prompt:traj traj:reward reward:adv adv:loss?', 'deepseek-r1':'task:model model:model? model:task? task:model?'
};
const numerical=['vec','seq','map','volume','grid','table','latent'];
const universal=[
 // id, label, common name, accepted inputs, output, control, values, group, extra prerequisite
 ['standard','标准化','StandardScaler','table','table','缩放',['中心化与缩放','仅中心化'],'shape'],
 ['minmax','最小最大缩放','MinMaxScaler','table','table','输出范围',['0 到 1','−1 到 1'],'shape'],
 ['pca','主成分投影','PCA','table','table','保留方差',['95%','90%','99%'],'reduce'],
 ['conv','二维卷积','Conv2d','map image','map','卷积核',['3×3','1×1','5×5'],'filter'],
 ['batchnorm','批归一化','BatchNorm2d','map','map','仿射参数',['启用','关闭'],'activation'],
 ['relu','整流激活','ReLU','vec seq map volume grid latent','same','激活',['ReLU','GELU','SiLU'],'activation'],
 ['pool','全局平均池化','Global Average Pooling','map','vec','聚合',['平均','最大'],'reduce'],
 ['projection','线性投影','Linear','vec seq grid','same','输出宽度',['64','128','256'],'filter'],
 ['ffn','逐词元前馈网络','FFN','seq grid','same','中间激活',['ReLU','GELU','SiLU'],'filter'],
 ['mha','多头注意力','MHA','seq','seq','注意力范围',['双向','因果'],'attention'],
 ['gqa','分组查询注意力','GQA','seq','seq','注意力范围',['双向','因果'],'attention','查询头数须能被 K/V 头数整除，每头宽度需与上游特征匹配。'],
 ['mqa','多查询注意力','MQA','seq','seq','注意力范围',['双向','因果'],'attention'],
 ['window','窗口注意力','Window Attention','grid','grid','窗口',['7×7','4×4'],'attention','需核对网格尺寸、窗口划分及边缘填充。'],
 ['shift','移位窗口注意力','Shifted Window Attention','grid','grid','窗口',['7×7','4×4'],'attention','需要二维网格、移位后的边界掩码和逆移位。'],
 ['graph','图邻域聚合','GraphSAGE','graph','graph','聚合',['平均','最大'],'filter'],
 ['replay','经验回放','Replay Buffer','steps','steps','采样',['均匀','按优先级'],'shape'],
 ['gae','广义优势估计','GAE','traj','adv','λ',['0.95','0.9','1'],'reduce','需要逐步奖励、终止标志及价值估计。'],
 ['softmax','概率归一化','Softmax','score','dist','温度',['1','0.5','2'],'activation'],
 ['vote','森林预测聚合','Forest Aggregation','trees','dist','聚合',['叶节点概率平均','类别投票频率'],'reduce','需要待预测样本及各树的类别顺序。'],
 ['epsilon','ε 贪心动作选择','Epsilon-Greedy','q','action','探索率',['0.1','0.05','0.2'],'reduce'],
 ['td','时序差分目标','TD Target','steps','q','折扣',['0.99','0.95'],'filter','还需目标价值和终止标志。'],
 ['adam','自适应矩估计','Adam','grad','model','学习率',['0.001','0.0003'],'filter','还需待更新参数与优化器状态。'],
 ['gru','门控循环单元','GRU','seq','seq','隐藏宽度',['64','128','256'],'filter'],
 ['se','通道注意力','Squeeze-and-Excitation','map','map','压缩倍率',['16','8','4'],'attention'],
 ['cbam','通道与空间注意力','CBAM','map','map','压缩倍率',['16','8','4'],'attention'],
 ['aspp','空洞空间金字塔池化','ASPP','map','map','膨胀率',['6,12,18','12,24,36'],'filter'],
 ['roialign','区域对齐','RoIAlign','map','map','输出网格',['7×7','14×14'],'reduce','还需候选框坐标与特征图步幅。'],
 ['pointpool','逐点最大聚合','PointNet Max Pool','points','vec','聚合',['最大','平均'],'reduce'],
 ['threshold','概率阈值','Decision Threshold','dist','label','阈值',['0.5','0.3','0.7'],'reduce','需指定二分类的正类。']
];
export const standardParts=universal.map(([id,name,short,input,output,label,values,group,extra])=>({
 key:'std/'+id,name,short,description:short+' · '+name+'。'+(extra||''),control:{label,values},group,input:input.split(' '),output,extra
}));
export function stagePort(id,index){
 const spec=signatures[id]?.split(' ')[index];if(!spec)return {input:['unknown'],output:'unknown'};
 const [input,raw]=spec.split(':');return {input:[input],output:raw.replace('?',''),extra:raw.endsWith('?')?'还需该步骤说明中的训练数据、条件或旁路输入。':''};
}
export function designPorts(n,row){
 if(row?.parts)return {input:['unknown'],output:'unknown'};
 if(n.input)return n;
 if(n.source){
   const port=stagePort(n.source,Number(n.key.split('/')[1])),value=row?.value??n.control?.values[0];
   if(n.key==='random-forest/3')port.output=value==='类别概率'?'dist':'label';
   if(n.key==='gmm/3')port.output=value==='后验概率'?'dist':'label';
   return port;
 }
 if(n.key==='extra/norm')return {input:numerical,output:'same'};
 if(n.key==='extra/fuse')return {input:numerical,output:'same',extra:'需要第二路特征，并对齐维度。'};
 if(n.key==='extra/aux')return {input:[...numerical,'score'],output:'same',extra:'辅助损失还需要监督标签与损失权重。'};
 return {input:['unknown'],output:'unknown'};
}
const accepts=(required,available)=>required.includes(available)||required.includes('features')&&numerical.includes(available);
export function designConnection(base,draft,byKey,index,replace=false){
 const entry=base.length?designPorts(base[0]).input[0]:'unknown';
 let from=entry;
 for(const r of draft.slice(0,index)){
   const out=designPorts(byKey.get(r.key),r).output;
   if(out!=='same')from=out;
 }
 const next=draft[index]&&designPorts(byKey.get(draft[index].key),draft[index]);
 if(replace&&next){
   if(!accepts(next.input,from)&&next.input[0]!=='unknown')from=next.input[0];
   return {from,to:[next.output==='same'?from:next.output]};
 }
 return {from,to:next?.input||[]};
}
export function designFit(n,{from,to}){
 const p=designPorts(n),out=p.output==='same'?from:p.output;
 const show=t=>portNames[t]||portNames.unknown;
 const ports=p.input.map(show).join(' / ')+' → '+show(out);
 if(from==='unknown'||p.input.includes('unknown')||out==='unknown')return {state:'adjust',ports,reason:'需要先定义组件接口，再核对这条连接。'};
 const unspecifiedFeatures=from==='features'&&p.input.some(t=>numerical.includes(t)||t==='image');
 if(!accepts(p.input,from)&&!unspecifiedFeatures)return {state:'no',ports,reason:'此处提供'+show(from)+'。该模块需要'+p.input.map(show).join('或')+'。'};
 if(to.length&&!accepts(to,out))return {state:'adjust',ports,reason:'输出为'+show(out)+'。目标接口需要'+to.map(show).join('或')+'，需提供转换或独立分支。'+(p.extra||'')};
 if(p.extra||from==='features')return {state:'adjust',ports,reason:p.extra||'需确认具体的特征维度和表示方式。'};
 return {state:'ok',ports,reason:'输入输出类型匹配，可加入结构方案。'};
}
