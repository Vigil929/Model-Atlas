// Browsing taxonomy: models can belong to several learning paradigms and tasks.
export const DEFAULT_TOPICS = [
  {id:'computer-vision',name:'计算机视觉',en:'Computer vision',icon:'image',group:'感知与理解',description:'从图像分类、目标检测到像素级分割，寻找理解视觉信息的方法。',modelIds:['cnn','alexnet','vgg','resnet','densenet','efficientnet','mobilenet','unet','vit','swin','yolo','sam','dinov2','clip']},
  {id:'image-classification',name:'图像分类',en:'Image classification',icon:'grid',group:'感知与理解',description:'判断一张图像中有什么，比较卷积网络与视觉注意力模型。',modelIds:['cnn','alexnet','vgg','resnet','densenet','efficientnet','mobilenet','vit','swin','dinov2']},
  {id:'object-detection',name:'目标检测',en:'Object detection',icon:'expand',group:'感知与理解',description:'同时识别目标类别并定位目标在图像中的位置。',modelIds:['yolo']},
  {id:'image-segmentation',name:'图像分割',en:'Image segmentation',icon:'layers',group:'感知与理解',description:'将图像划分为像素级区域，用于医学影像、场景理解与交互分割。',modelIds:['unet','sam']},
  {id:'multimodal-learning',name:'多模态学习',en:'Multimodal learning',icon:'compare',group:'感知与理解',description:'连接图像、文本等不同形式的信息。',modelIds:['clip']},
  {id:'data-augmentation',name:'数据增强',en:'Data augmentation',icon:'plus',group:'数据与泛化',description:'通过合理变换或生成样本扩展训练数据，关注任务条件与标签一致性。',modelIds:['gan','vae','ddpm','latent-diffusion']},
  {id:'few-shot',name:'小样本学习',en:'Few-shot learning',icon:'spark',group:'数据与泛化',description:'在标注样本有限时，利用先验、预训练或跨任务经验完成适应。',modelIds:['maml','reptile','tabpfn','tabpfn-3-5']},
  {id:'zero-shot',name:'零样本学习',en:'Zero-shot learning',icon:'bolt',group:'数据与泛化',description:'借助语义或跨模态对齐，处理没有提供任务标注示例的类别。',modelIds:['clip']},
  {id:'meta-learning',name:'元学习',en:'Meta-learning',icon:'brain',group:'数据与泛化',description:'从一组任务中学习适应新任务的经验。',modelIds:['maml','reptile']},
  {id:'transfer-learning',name:'迁移学习',en:'Transfer learning',icon:'route',group:'数据与泛化',description:'把已有模型或领域中的知识迁移到新的数据与任务。',modelIds:['resnet','vit','swin','bert','gpt','clip','dinov2','sam']},
  {id:'self-supervised',name:'自监督学习',en:'Self-supervised learning',icon:'loop',group:'数据与泛化',description:'从数据本身构建学习信号，训练可用于下游任务的表示。',modelIds:['bert','gpt','dinov2','autoencoder']},
  {id:'generative-modeling',name:'生成建模',en:'Generative modeling',icon:'spark',group:'生成与预测',description:'学习数据分布并生成新的图像、文本或其他样本。',modelIds:['gan','vae','ddpm','latent-diffusion','dit','gpt']},
  {id:'time-series',name:'序列与时序',en:'Sequences and time series',icon:'route',group:'生成与预测',description:'建模顺序关系与时间变化，连接预测、序列表示和长程依赖。',modelIds:['rnn','lstm','gru','tcn','transformer','mamba','mamba2']},
  {id:'tabular-learning',name:'表格学习',en:'Tabular learning',icon:'grid',group:'生成与预测',description:'处理由数值、类别和统计特征组成的表格数据。',modelIds:['linear-regression','logistic-regression','ridge','lasso','elastic-net','random-forest','xgboost','lightgbm','catboost','tabpfn','tabpfn-3-5','tabm','krr','gaussian-process']},
  {id:'scientific-ml',name:'科学机器学习',en:'Scientific machine learning',icon:'flask',group:'结构与决策',description:'结合方程、物理约束与函数映射开展科学计算和工程预测。',modelIds:['pinn','fno','deeponet','kan']},
  {id:'graph-learning',name:'图学习',en:'Graph learning',icon:'share',group:'结构与决策',description:'利用节点和边的关系学习结构化数据。',modelIds:['gcn','gat','graphsage']},
  {id:'anomaly-detection',name:'异常检测',en:'Anomaly detection',icon:'shield',group:'结构与决策',description:'寻找偏离常态的数据点或模式。',modelIds:['isolation-forest','autoencoder','gmm','dbscan']},
  {id:'reinforcement-learning',name:'强化学习与决策',en:'Reinforcement learning',icon:'flag',group:'结构与决策',description:'通过奖励反馈学习动作选择和序贯决策。',modelIds:[]},
];

export const PARADIGMS = [
  {id:'meta-learning',name:'元学习',en:'Learning to learn',icon:'brain',description:'从多个任务学习快速适应新任务的方法。',topics:['meta-learning','few-shot'],modelIds:['maml','reptile']},
  {id:'transfer-learning',name:'迁移学习',en:'Transfer and adaptation',icon:'route',description:'复用源模型的知识，再适应新的任务或领域。',topics:['transfer-learning','zero-shot','few-shot'],modelIds:['resnet','vit','swin','bert','gpt','clip','dinov2','sam']},
  {id:'self-supervised',name:'自监督学习',en:'Learn from data itself',icon:'loop',description:'让数据自身提供学习信号，获得可迁移表示。',topics:['self-supervised','multimodal-learning'],modelIds:['bert','gpt','dinov2','autoencoder']},
];

export function normalizeTopics(input) {
  const provided=Array.isArray(input)?input:Array.isArray(input?.topics)?input.topics:[];
  return provided.map(topic=>({...DEFAULT_TOPICS.find(t=>t.id===topic.id),...topic,modelIds:topic.modelIds||[],references:topic.references||[]}));
}

export function matchesTopic(model, topic) {
  if (!topic) return false;
  return (model.capabilities||[]).includes(topic.id)||(model.paradigms||[]).includes(topic.id)||(topic.modelIds||[]).includes(model.id)||(topic.id==='reinforcement-learning'&&model.category==='rl');
}

export function matchesParadigm(model, id, topics=[]) {
  const paradigm=PARADIGMS.find(p=>p.id===id);
  const topic=topics.find(t=>t.id===id);
  return (model.paradigms||[]).includes(id)||(model.capabilities||[]).includes(id)||(topic?.modelIds||paradigm?.modelIds||[]).includes(model.id);
}

export const isVerifiedQ1 = source => source?.jcr?.verified===true&&source.jcr.quartile==='Q1';
export const hasVerifiedQ1 = model => (model.references||[]).some(isVerifiedQ1);
