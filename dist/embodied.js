// A single tabletop task follows the information available to the robot at each stage.
export const stages = [
  {
    id: 'image', label: '2D 感知', title: '从一句指令找到画面中的杯子',
    question: '机器人看到两个杯子。听到“拿起蓝杯”后，它要先把指令对应到正确的像素区域。',
    input: '相机 RGB 图像 + 目标描述或点提示', output: '目标掩膜、像素坐标与置信度',
    mechanism: '先用 YOLO 建立检测基线，再以框或点提示 SAM 获得轮廓。DINOv2 的稠密特征可用于跨视角匹配。若要直接接受文字指令，还要把语言描述与候选目标对齐。',
    frontier: '开放词汇目标定位与遮挡后的目标保持。让杯子离开画面再出现，检查 SAM 2 的视频记忆能否继续跟住同一只杯子。',
    experiment: '录两段桌面 RGB 视频，分别改变光照和背景。为间隔抽取的帧画目标掩膜，用相同的首帧提示比较逐帧分割与视频传播。',
    measure: '记录平均掩膜 IoU、重新出现后跟错对象的次数，以及每帧推理耗时。',
    models: ['yolo','sam','dinov2','clip'],
    sources: [['SAM 2 · 视频分割与记忆','https://arxiv.org/abs/2408.00714'],['DAVIS · 带掩膜的视频基准','https://davischallenge.org/']]
  },
  {
    id: 'space', label: '3D 几何', title: '把杯子的像素换成桌面上的位置',
    question: '机械臂需要以基座为参考的三维位置。两个落在同一像素方向的物体，距离可以完全不同。',
    input: '目标掩膜 + RGB-D 或多视图 + 相机标定', output: '目标点云、空间位置与场景表示',
    mechanism: '用深度和相机内参把掩膜内像素反投影为点，再用相机外参换到基座坐标。PointNet 可以读取这些点。NeRF 与 3DGS 提供另一条多视图路线，分别用隐式辐射场和显式高斯表示场景外观。',
    frontier: '少视角几何与尺度恢复。VGGT 可从图像预测相机参数、点图和深度。研究时可加入一个已知长度，检验学到的相对几何能否支持厘米级定位。',
    experiment: '拍摄静止杯子的多个视角，留出一台相机作验证。以 RGB-D 反投影为基线，与经尺度对齐的多视图估计比较，并把点重投影到留出图像。',
    measure: '分别报告目标中心误差（cm）、重投影误差（px）和新视角画质。画质提升后，再用前两项检验定位是否随之改善。',
    models: ['pointnet','nerf','3dgs'],
    sources: [['VGGT · 前馈多视图几何','https://vgg-t.github.io/'],['NeRF · 作者项目与数据','https://www.matthewtancik.com/nerf']]
  },
  {
    id: 'motion', label: '4D 视觉', title: '杯子被推走时，追踪它的三维运动',
    question: '相机也可能在移动。机器人需要分辨杯子真的移动了多少，以及画面中有多少变化来自相机自身。',
    input: '带时间戳的多视图或 RGB-D 序列与相机位姿', output: '跨帧点轨迹、可见性或随时间变化的三维场景',
    mechanism: '这里的 4D 指三维空间加时间。先用 CoTracker 在图像上建立二维点轨迹，再结合深度和相机运动还原三维轨迹。4D-GS 则学习随时间形变的高斯，可回放动态场景。',
    frontier: '研究遮挡期间的对应关系与物体恒常性。对同一段序列分别建模相机自运动和物体运动，检验遮挡结束后能否恢复到正确物体。',
    experiment: '标出杯沿和杯柄上的点，让夹爪经过并遮住它们。比较只用 RGB 的跟踪与加入深度、位姿后的三维轨迹，分别统计可见和重现时刻。',
    measure: '报告可见点三维位置误差、遮挡判断准确率，以及重现后轨迹接回原目标的比例。可在 TAPVid-3D 上复核跟踪结果。',
    models: ['4d-gs','3dgs'],
    sources: [['CoTracker · 联合二维点跟踪','https://co-tracker.github.io/'],['TAPVid-3D · 三维点轨迹评测','https://tapvid3d.github.io/'],['4D-GS · 动态场景回放','https://guanjunwu.github.io/4dgs/']]
  },
  {
    id: 'world', label: '世界模型', title: '预测向左推和向右推各会发生什么',
    question: '从相同观测出发，把候选动作换掉，模型对杯子未来位置的预测也应随之改变。',
    input: '观测历史或潜在状态 + 候选动作序列', output: '未来观测、潜在状态或候选动作的目标代价',
    mechanism: '从视觉历史估计状态，再学习动作条件转移。DreamerV3 在学到的潜在动力学中想象轨迹并学习策略。V-JEPA 2-AC 则用机器人交互数据训练动作条件预测器，可用于图像目标规划。',
    frontier: '如何判断模型学到了动作后果？DreamDojo 研究如何借助人类视频预训练机器人世界模型。可重点检验接触时刻、未见动作和长时滚动中的误差累积。',
    experiment: '在模拟器固定初始状态，分别执行左推、右推和静止，保留真实未来作对照。加入总预测“保持原位”的基线，并打乱动作标签，观察预测对动作的敏感程度。',
    measure: '按预测步长画目标位置误差曲线，另报推向正确方向的比例。用预测挑选动作后，在模拟器中执行，记录实际到达目标的成功率。',
    models: ['dreamerv3','muzero'],
    sources: [['V-JEPA 2 / 2-AC · 表征预测与规划','https://arxiv.org/abs/2506.09985'],['DreamDojo · 人类视频与机器人世界模型（2026）','https://dreamdojo-world.github.io/']]
  },
  {
    id: 'action', label: '闭环行动', title: '执行抓放动作，并在抓偏后纠正',
    question: '从相机看到偏差，到下一步改变动作，视觉才真正进入闭环。此时需要同时考察成功率与推理延迟。',
    input: '图像历史、可选本体状态或语言指令', output: '单步动作或动作块，以及执行后的新观测',
    mechanism: 'Diffusion Policy 学习连续动作块，执行一部分就接收新观测。OpenVLA 将图像与指令映射为动作词元。世界模型预测候选动作的后果，策略直接给出要执行的动作，两种组件也可以组合。',
    frontier: '跨场景泛化和视频—动作联合建模。DreamZero 同时建模未来视频与动作。可研究视觉预测是否提升遇到新物体或外部扰动时的恢复能力。',
    experiment: '在 robomimic 的 Lift 任务先跑视觉模仿基线。保持演示和控制频率一致，改变相机视角或给物体小幅位移，比较单步控制与动作块控制。',
    measure: '报告各条件的成功次数 / 总次数、失误后恢复比例及每次决策耗时。将目标识别错误与已识别目标但抓取失败分开计数。',
    models: ['diffusion-policy','openvla'],
    sources: [['robomimic · 操作演示与基线','https://robomimic.github.io/'],['DROID · 多场景机器人交互数据','https://droid-dataset.github.io/'],['DreamZero · 联合视频与动作建模（2026）','https://dreamzero0.github.io/']]
  }
];

export function renderEmbodied(main, activeId, models) {
  const index = Math.max(0, stages.findIndex(stage => stage.id === activeId));
  const stage = stages[index];
  const href = item => '#embodied?stage=' + item.id;
  main.innerHTML = `
    <header class="page-heading"><div><h1>具身智能学习路径</h1>
      <p>跟着一只桌面上的杯子，从相机像素走到机器人的闭环动作。</p></div></header>
    <div class="course-layout">
      <nav class="course-menu workshop-panel" aria-label="具身智能学习阶段"><h2>学习顺序</h2>
        ${stages.map((item, i) => `<a href="${href(item)}" ${i === index ? 'aria-current="step"' : ''}><span class="stage-mark">${i + 1}</span>${item.label}</a>`).join('')}
      </nav>
      <article class="course-lesson workshop-panel">
        <div class="lesson-heading"><span class="lesson-phase">阶段 ${index + 1} / ${stages.length} · ${stage.label}</span>
          <h2>${stage.title}</h2><p>${stage.question}</p></div>
        <div class="course-io"><div><strong>视觉系统读入</strong><p>${stage.input}</p></div>
          <span aria-hidden="true">→</span><div><strong>交给下一步</strong><p>${stage.output}</p></div></div>
        <section><h3>计算机视觉在这里做什么</h3><p>${stage.mechanism}</p>
          <div class="course-links">${stage.models.map(id => `<a href="#model/${id}">${models.get(id).name} ↗</a>`).join('')}</div></section>
        <section><h3>前沿研究问题</h3><p>${stage.frontier}</p></section>
        <section class="lesson-experiment"><h3>动手实验</h3><p>${stage.experiment}</p><h4>怎样判断做得好</h4><p>${stage.measure}</p></section>
        <section><h3>论文与实验资源</h3><ul>${stage.sources.map(([label,url]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a></li>`).join('')}</ul></section>
        <nav class="course-pagination" aria-label="切换学习阶段">
          <a href="${index ? href(stages[index-1]) : '#paths'}">← ${index ? stages[index-1].label : '全部路径'}</a>
          <a href="${index+1 < stages.length ? href(stages[index+1]) : '#lab'}">${index+1 < stages.length ? stages[index+1].label : '进入模型实验室'} →</a>
        </nav>
      </article>
    </div>`;
}
