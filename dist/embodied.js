import {curriculum as defaultLessons} from './course.js';
import {escapeText as esc} from './module-picker.js';

export const stages = [
  {
    "id": "image",
    "label": "2D 感知",
    "frontier": "开放词汇目标定位与遮挡后的目标保持。让杯子离开画面再出现，检查 SAM 2 的视频记忆能否继续跟住同一只杯子。",
    "measure": "记录平均掩膜 IoU、重新出现后跟错对象的次数，以及每帧推理耗时。",
    "models": [
      "yolo",
      "sam",
      "dinov2",
      "clip"
    ],
    "sources": [
      [
        "SAM 2 · 视频分割与记忆",
        "https://arxiv.org/abs/2408.00714"
      ],
      [
        "DAVIS · 带掩膜的视频基准",
        "https://davischallenge.org/"
      ]
    ]
  },
  {
    "id": "space",
    "label": "3D 几何",
    "frontier": "少视角几何与尺度恢复。VGGT 可从图像预测相机参数、点图和深度。研究时可加入一个已知长度，检验学到的相对几何能否支持厘米级定位。",
    "measure": "分别报告目标中心误差（cm）、重投影误差（px）和新视角画质。画质提升后，再用前两项检验定位是否随之改善。",
    "models": [
      "pointnet",
      "nerf",
      "3dgs"
    ],
    "sources": [
      [
        "VGGT · 前馈多视图几何",
        "https://vgg-t.github.io/"
      ],
      [
        "NeRF · 作者项目与数据",
        "https://www.matthewtancik.com/nerf"
      ]
    ]
  },
  {
    "id": "motion",
    "label": "4D 视觉",
    "frontier": "研究遮挡期间的对应关系与物体恒常性。对同一段序列分别建模相机自运动和物体运动，检验遮挡结束后能否恢复到正确物体。",
    "measure": "报告可见点三维位置误差、遮挡判断准确率，以及重现后轨迹接回原目标的比例。可在 TAPVid-3D 上复核跟踪结果。",
    "models": [
      "4d-gs",
      "3dgs"
    ],
    "sources": [
      [
        "CoTracker · 联合二维点跟踪",
        "https://co-tracker.github.io/"
      ],
      [
        "TAPVid-3D · 三维点轨迹评测",
        "https://tapvid3d.github.io/"
      ],
      [
        "4D-GS · 动态场景回放",
        "https://guanjunwu.github.io/4dgs/"
      ]
    ]
  },
  {
    "id": "world",
    "label": "世界模型",
    "frontier": "如何判断模型学到了动作后果？DreamDojo 研究如何借助人类视频预训练机器人世界模型。可重点检验接触时刻、未见动作和长时滚动中的误差累积。",
    "measure": "按预测步长画目标位置误差曲线，另报推向正确方向的比例。用预测挑选动作后，在模拟器中执行，记录实际到达目标的成功率。",
    "models": [
      "dreamerv3",
      "muzero"
    ],
    "sources": [
      [
        "V-JEPA 2 / 2-AC · 表征预测与规划",
        "https://arxiv.org/abs/2506.09985"
      ],
      [
        "DreamDojo · 人类视频与机器人世界模型（2026）",
        "https://dreamdojo-world.github.io/"
      ]
    ]
  },
  {
    "id": "action",
    "label": "闭环行动",
    "frontier": "跨场景泛化和视频—动作联合建模。DreamZero 同时建模未来视频与动作。可研究视觉预测是否提升遇到新物体或外部扰动时的恢复能力。",
    "measure": "报告各条件的成功次数 / 总次数、失误后恢复比例及每次决策耗时。将目标识别错误与已识别目标但抓取失败分开计数。",
    "models": [
      "diffusion-policy",
      "openvla"
    ],
    "sources": [
      [
        "robomimic · 操作演示与基线",
        "https://robomimic.github.io/"
      ],
      [
        "DROID · 多场景机器人交互数据",
        "https://droid-dataset.github.io/"
      ],
      [
        "DreamZero · 联合视频与动作建模（2026）",
        "https://dreamzero0.github.io/"
      ]
    ]
  }
];

const progressKey='atlas-embodied-completed-v2';
let completed;
function getCompleted(){
  if(!completed){
    try{completed=new Set(JSON.parse(localStorage.getItem(progressKey)||'[]'));}catch{completed=new Set();}
  }
  return completed;
}
const href=id=>'#embodied?stage='+id;
const notebook='assets/embodied-starter.ipynb';
const colab='https://colab.research.google.com/github/Vigil929/Model-Atlas/blob/main/dist/assets/embodied-starter.ipynb';

function thresholdPractice(node){
  const data=[];
  for(let y=0;y<8;y++)for(let x=0;x<12;x++){
    const truth=x>=4&&x<8&&y>=2&&y<5;
    data.push({truth,red:truth?150+10*((x+y)%4):40+15*((x+2*y)%5)});
  }
  node.innerHTML=`<h3>现在试一遍：用红色通道提取方块</h3><p>左图是原始像素，右图中亮格表示被选中的像素。目标在第 3–5 行、第 5–8 列，共 12 格。</p>
  <div class="mask-demo"><figure><div class="pixel-grid">${data.map(p=>`<i style="background:rgb(${p.red},60,55)"></i>`).join('')}</div><figcaption>输入 RGB · 12 × 8</figcaption></figure><figure><div class="pixel-grid mask-grid"></div><figcaption>预测掩膜 · 红色通道 ≥ 阈值</figcaption></figure></div>
  <label class="threshold-control">阈值 <output></output><input aria-label="红色通道阈值" type="range" min="0" max="255" value="75"></label><p class="threshold-score" aria-live="polite"></p>`;
  const slider=node.querySelector('input'),grid=node.querySelector('.mask-grid');
  grid.innerHTML='<i></i>'.repeat(data.length);
  function paint(){
    const t=Number(slider.value);let tp=0,fp=0;
    data.forEach((p,i)=>{const on=p.red>=t;grid.children[i].classList.toggle('on',on);if(on){if(p.truth)tp++;else fp++;}});
    node.querySelector('output').textContent=t;
    node.querySelector('.threshold-score').textContent=`选中 ${tp+fp} 格 · 误选 ${fp} · 漏选 ${12-tp} · IoU ${(tp/(12+fp)).toFixed(2)}`;
  }
  slider.oninput=paint;paint();
}
export function renderEmbodied(main,activeId,models,curriculum=defaultLessons){
  if(!curriculum.length){main.innerHTML='<h1>具身智能学习路径</h1><button class="button" data-author-new="lessons">＋ 新增课程</button>';return;}
  const saved=getCompleted();
  const firstPending=curriculum.find(c=>!saved.has(c.id))||curriculum[0];
  const index=activeId ? Math.max(0,curriculum.findIndex(c=>c.id===activeId)) : curriculum.indexOf(firstPending);
  const lesson=curriculum[index], further=stages.find(c=>c.id===lesson.id), ids=(lesson.models||further?.models||[]).filter(id=>models.has(id));
  const sources=[...(lesson.links||[]),...(lesson.reading||[]),...(further?.sources||[])];
  const list=arr=>arr.map(t=>`<li>${esc(t)}</li>`).join('');
  main.innerHTML=`<header class="page-heading"><div><h1>具身智能学习路径</h1><p>从一张图像出发，亲手做出能看、能定位、能预测动作后果的桌面控制实验。</p></div></header>
    <section class="course-start workshop-panel"><div><h2>从哪一课开始？</h2><p>按你的基础选起点。基础课程共用一本 CPU 练习册，基础练习使用合成桌面数据。</p></div>
      <nav aria-label="按基础选择起点"><a href="${href('start')}">刚开始学 Python <b>图像与张量 →</b></a><a href="${href('space')}">已能训练视觉网络 <b>相机与三维 →</b></a><a href="${href('action')}">已会坐标变换和闭环 <b>从演示学动作 →</b></a></nav>
    </section>
    <div class="course-layout"><nav class="course-menu workshop-panel" aria-label="学习顺序"><h2>课程目录</h2><p id="course-count"></p>
      ${curriculum.map((c,i)=>`<a href="${href(c.id)}" data-course="${c.id}" ${i===index?'aria-current="step"':''}><span class="stage-mark">${saved.has(c.id)?'✓':i+1}</span>${esc(c.name)}</a>`).join('')}
    </nav><article class="course-lesson workshop-panel">
      <header class="lesson-heading"><span class="lesson-phase">第 ${index+1} 课 / ${curriculum.length} · ${esc(lesson.time)}</span><h2>${esc(lesson.title)}</h2><p><strong>先修自查　</strong>${esc(lesson.requires)}</p></header>
      <section><h3>这节课要学会什么</h3><ul>${list(lesson.learn)}</ul><button class="text-link" data-author-edit="lessons" data-id="${esc(lesson.id)}">编辑本课</button></section>
      ${lesson.id==='start'?'<section class="lesson-practice"></section>':''}
      <section class="lesson-experiment"><h3>跟着做</h3><ol>${list(lesson.do)}</ol>${defaultLessons.some(c=>c.id===lesson.id)?`<div class="course-links"><a href="${colab}" target="_blank" rel="noopener">在线打开练习册 · 第 ${defaultLessons.findIndex(c=>c.id===lesson.id)+1} 节 ↗</a><a href="${notebook}" download>下载 Jupyter 笔记本 ↓</a></div>`:''}</section>
      <section class="checkpoint"><div><h3>本课交付</h3><p>${esc(lesson.deliver)}</p></div><div><h3>过关标准</h3><p>${esc(lesson.pass)}</p></div></section>
      <section><h3>教材与资料</h3><ul>${sources.map(([label,url])=>`<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a></li>`).join('')}</ul>
      ${ids.length?`<div class="course-links">${ids.map(id=>`<a href="#model/${id}">${esc(models.get(id).name)} ↗</a>`).join('')}</div>`:''}
      ${lesson.id==='train'?'<div class="course-links"><a href="#lab?model=cnn">打开 CNN 实验室 →</a></div>':''}</section>
      ${(lesson.frontier??further?.frontier)?`<details class="frontier-reading"><summary>进阶研读 · ${esc(further?.label||lesson.name)}能做什么研究？</summary><p>${esc(lesson.frontier??further?.frontier)}</p><h4>可以怎样验证</h4><p>${esc(lesson.measure??further?.measure)}</p></details>`:''}
      <div class="lesson-finish"><p>${esc(lesson.next)}</p><button class="button" data-complete></button></div>
      <nav class="course-pagination"><a href="${index?href(curriculum[index-1].id):'#paths'}">← ${index?esc(curriculum[index-1].name):'全部路径'}</a><a href="${index+1<curriculum.length?href(curriculum[index+1].id):'#lab'}">${index+1<curriculum.length?esc(curriculum[index+1].name):'进入模型实验室'} →</a></nav>
    </article></div>`;
  if(lesson.id==='start')thresholdPractice(main.querySelector('.lesson-practice'));
  const done=main.querySelector('[data-complete]');
  function progress(){done.textContent=saved.has(lesson.id)?'✓ 已完成本课 · 撤销':'标记本课已完成';done.setAttribute('aria-pressed',String(saved.has(lesson.id)));main.querySelector('#course-count').textContent=`已完成 ${curriculum.filter(c=>saved.has(c.id)).length} / ${curriculum.length} 课`;main.querySelector('[aria-current="step"] .stage-mark').textContent=saved.has(lesson.id)?'✓':index+1;}
  done.onclick=()=>{if(saved.has(lesson.id))saved.delete(lesson.id);else saved.add(lesson.id);try{localStorage.setItem(progressKey,JSON.stringify([...saved]));}catch{}progress();};
  progress();
}
