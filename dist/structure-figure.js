import {blocks,specsFor} from './cnn.js';
import {isAttention} from './attention.js';
import {networkParts,designParts} from './module-parts.js';
import {designPorts,portNames} from './design-ports.js';
import {escapeText as esc} from './module-picker.js';

const fmt=shape=>shape?.join(' × ')||'—';
const clean=s=>String(s??'').replace(/\[\d+\]/g,'').trim();
function fields(specs,values){
  return Object.entries(specs||{}).map(([key,[name,,,,options]])=>name+' '+(options?.[values[key]]??values[key]??'—')).join(' · ');
}
const orderEdges=count=>Array.from({length:Math.max(0,count-1)},(_,i)=>({from:i,to:i+1}));
export function networkFigure(draft,result,title){
  const {layers,input}=draft;
  const nodes=layers.map((l,i)=>{
    const r=result.rows[i],b=blocks[l.type],type=l.type,parts=networkParts(l,r);
    return {name:title(l,i),sub:b.label+(isAttention(type)?' · '+b.name:''),group:b.group,
      ports:r.shape?fmt(r.input)+' → '+fmt(r.shape):r.error||'等待有效输入',bad:!r.shape,
      config:fields(b.fields,l),params:r.shape?r.params.toLocaleString('zh-CN')+' 参数':'',parts,fork:type==='residual',
      detail:isAttention(type)&&l.role===2?'Q ← 目标序列，K/V ← 编码器输出':!parts.length?b.hint:''};
  });
  let edges=orderEdges(layers.length);
  const skips=[];
  layers.forEach((l,i)=>{
    if(l.type==='down')skips.push(i);
    if(l.type==='up'&&skips.length)edges.push({from:skips.pop(),to:i,label:l.merge?'Add':'Concat',branch:true});
  });
  if(input.kind==='pair'&&layers[0]?.type==='pair'){
    let source=0,target=0,paired=true;
    const wiring=[];
    for(let i=1;i<layers.length;i++){
      const l=layers[i];
      if(!paired){wiring.push({from:i-1,to:i});continue;}
      if(isAttention(l.type)&&l.role===2){
        wiring.push({from:source,to:i,label:'K/V',branch:true},{from:target,to:i,label:'Q'});target=i;
      }else if(isAttention(l.type)||l.type==='ffn'){
        const decoder=isAttention(l.type)?l.role===1:Boolean(l.target);
        wiring.push({from:decoder?target:source,to:i,label:decoder?'目标':'源'});
        if(decoder)target=i;else source=i;
      }else if(l.type==='targetSequence'){wiring.push({from:target,to:i});paired=false;}
      else {wiring.length=0;break;}
    }
    if(wiring.length)edges=wiring;
  }
  const axis=({seq:'序列特征',pair:'源与目标词元',vector:'特征向量',points:'点集'})[input.kind]||'图像';
  return {nodes,edges,input:axis+' · '+fields(specsFor(input),input),output:result.inputError||result.rows.find(r=>r.error)?.error||result.pending||(result.ready?fmt(result.shape)+' · '+result.total.toLocaleString('zh-CN')+' 个参数':'等待添加模块'),mechanism:false};
}

// Only draw data dependencies where the baseline specifies them. Other mechanism
// studies include training and inference steps with different side inputs.
const dependencies={
 clip:[[0,2,'图像'],[1,2,'文本'],[0,3,'图像'],[1,3,'文本']],
 sam:[[0,2,'图像'],[1,2,'提示'],[2,3]],medsam:[[0,2,'图像'],[1,2,'提示']],
 'dueling-dqn':[[0,1],[0,2],[1,3,'V'],[2,3,'A']],
 deeponet:[[0,1],[1,3,'分支'],[2,3,'主干']],
 'diffusion-policy':[[0,1,'观测'],[1,2,'动作块']],
 'random-forest':[[0,2,'样本'],[1,2,'候选特征'],[2,3]],
 nerf:[[0,1,'采样点'],[1,2,'颜色、密度']],
 'mask-rcnn':[[0,1,'特征金字塔'],[1,2,'区域特征']],
 dit:[[0,2,'图块'],[1,2,'时间与条件'],[2,3,'词元']],
 yolo:[[0,1],[1,2,'训练'],[1,3,'推理']],
 'latent-diffusion':[[0,1,'潜变量'],[1,2,'含噪潜变量'],[2,3,'去噪后']],
 'unet-plus-plus':[[0,1,'多尺度特征'],[1,2,'解码特征']],
 dpo:[[0,1,'偏好对'],[1,2,'对数概率'],[2,3,'损失']],
 'prototype-completion':[[0,2,'视觉原型'],[1,2,'语义先验'],[0,3,'样本特征'],[2,3,'补全原型']],
 hrnet:[[0,1,'多尺度'],[1,2,'融合特征']],
 'deepseek-r1':[[0,1],[1,2],[2,3]]
};
export function designFigure(model,draft,byKey){
  const nodes=draft.map(r=>{
    const n=byKey.get(r.key),p=designPorts(n,r);
    return {name:r.key==='extra/custom'?r.name:n.name,group:n.group||'shape',sub:n.short||n.control.label,
      ports:p.input.map(t=>portNames[t]).join(' / ')+' → '+(p.output==='same'?'同类特征':portNames[p.output]),
      config:n.control.label+' · '+r.value,parts:r.parts??designParts(r.key,r.value),detail:r.key==='extra/custom'?'':clean(n.description)};
  });
  const known=draft.length>0&&dependencies[model.id]?.every(([a,b])=>a<draft.length&&b<draft.length)&&draft.length===model.architecture.length&&draft.every((r,i)=>r.key===model.id+'/'+i&&!r.parts)&&dependencies[model.id];
  const edges=known?known.map(([from,to,label])=>({from,to,label,branch:to>from+1})):orderEdges(nodes.length).map(e=>({...e,order:true}));
  return {nodes,edges,input:known?model.inputs:(nodes[0]?.ports.split(' → ')[0]||'等待添加模块'),output:!nodes.length?'等待添加模块':nodes.at(-1).ports.split(' → ').at(-1),mechanism:true,ordered:!known};
}

const figureStyle=`<style>
  .atlas-figure text{font-family:system-ui,'Microsoft YaHei',sans-serif;fill:var(--fig-ink,#21354b)} .atlas-figure .fig-title{font-size:15px;font-weight:680}.atlas-figure .fig-small,.atlas-figure .fig-op{font-size:11.5px}.atlas-figure .fig-port,.atlas-figure .fig-meta,.atlas-figure .fig-cap,.atlas-figure .fig-caption,.atlas-figure .fig-error{font-size:10.5px}.atlas-figure .fig-cap,.atlas-figure .fig-port,.atlas-figure .fig-caption{fill:var(--fig-teal,#196b68);font-weight:600}.atlas-figure .fig-meta{fill:var(--fig-muted,#53667a)}.atlas-figure .fig-error{fill:var(--fig-error,#ad293c)}.fig-card,.fig-terminal{fill:var(--fig-bg,#fff);stroke:var(--fig-border,#b5c5d3)}.fig-terminal,.fig-inset{fill:var(--fig-wash,#edf5f4)}.fig-selected{stroke:var(--fig-teal,#196b68);stroke-width:1.8}.fig-line{fill:none;stroke:var(--fig-muted,#53667a);stroke-width:1.4}.fig-order{stroke-dasharray:2.5 3}.fig-side{stroke:var(--fig-teal,#196b68)}.fig-node{cursor:pointer}
  </style>`;
const width=462,left=21,box=345,gap=29,mid=left+box/2;
const colors={filter:'#4e79b2',attention:'#348781',activation:'#9263a7',reduce:'#368572',shape:'#b07e3e'};
function lines(value,max){
  const out=[];let line='',used=0;
  for(const c of clean(value)){
    const size=/[^\u0020-\u007f]/u.test(c)?1:.56;
    if((used+size>max&&line)||c==='\n'){out.push(line);used=0;line='';}
    if(c!=='\n'){line+=c;used+=size;}
  }
  if(line)out.push(line);
  return out;
}
function svgFor(data,selected){
  const {nodes,edges}=data;
  const text=(x,y,s,cls='fig-small')=>`<text class="${cls}" x="${x}" y="${y}">${esc(s)}</text>`;
  const rect=(x,y,w,h,cls,r=5)=>`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const path=(d,cls='')=>`<path class="fig-line ${cls}" d="${d}"/>`;
  const group=(p,depth=0)=>[
    ...lines(p.name,Math.max(12,25-depth*2)).map(s=>({s,depth})),
    ...lines(p.detail,Math.max(11,24-depth*2)).map(s=>({s,depth:depth+1,note:true})),
    ...(p.children||[]).flatMap(c=>group(c,depth+1))
  ];
  function terminal(y,label,value){
    const rows=lines(value,27),h=28+rows.length*15;
    return {h,markup:rect(left,y,box,h,'fig-terminal',9)+text(left+12,y+17,label,'fig-cap')+rows.map((s,i)=>text(left+12,y+34+i*15,s)).join('')};
  }
  const input=terminal(5,'输入',data.input);let y=5+input.h+gap;
  const locations=[],cards=[];
  nodes.forEach((n,i)=>{
    const top=y,parts=n.parts||[],accent=colors[n.group]||colors.shape;
    let body='',pos=y+20;
    const write=(s,cls='fig-small',lineWidth=31,step=16)=>{
      for(const line of lines(s,Math.min(lineWidth,cls==='fig-title'?20:27))){body+=text(left+15,pos,line,cls);pos+=step;}
    };
    write(String(i+1).padStart(2,'0')+'   '+n.name,'fig-title',22,20);
    write(n.sub+(n.params?'   ·   '+n.params:''),'fig-meta',36,15);
    write(n.ports,n.bad?'fig-error':'fig-port',33,16);
    write(n.config,'fig-small',33,16);
    write(n.detail,'fig-small',33,16);
    if(parts.length){
      pos+=1;const start=pos-11;let content='';
      if(n.fork){
        const branches=parts.slice(0,2);
        const heights=branches.map((p,b)=>{
          const x=left+16+b*159;let py=pos+3;
          for(const line of [p.name,...p.children.flatMap(c=>[c.name,c.detail])].flatMap(s=>lines(s,13))){content+=text(x+6,py,line,'fig-op');py+=14;}
          return py-pos;
        });
        const height=Math.max(...heights)+4;
        body+=rect(left+13,start,155,height,'fig-inset')+rect(left+172,start,155,height,'fig-inset')+content;
        pos=start+height+16;write(parts.slice(2).map(p=>p.name).join(' → '),'fig-port');
      }else{
        const rows=parts.flatMap(p=>group(p));
        for(const {s,depth,note} of rows){content+=text(left+21+depth*11,pos+3,(depth&&!note?'› ':'')+s,note?'fig-meta':'fig-op');pos+=15;}
        body+=rect(left+12,start,box-24,pos-start-5,'fig-inset')+content;pos+=2;
      }
    }
    const h=pos-top+2;
    cards.push(`<g class="fig-node" role="button" tabindex="0" data-figure-node="${i}" aria-label="${esc(n.name)}">${rect(left,top,box,h,i===selected?'fig-card fig-selected':'fig-card',8)}<rect x="${left}" y="${top+6}" width="3" height="${h-12}" rx="1.5" fill="${accent}"/>${body}</g>`);
    locations.push({top,bottom:top+h});y=top+h+gap;
  });
  const output=terminal(y,data.mechanism?'末步输出':'输出',data.output),h=y+output.h+6;
  let links='';
  function arrow(x,from,to,order=false){
    return path(`M${x} ${from} V${to-3}`,order?'fig-order':'')+path(`M${x-3} ${to-6} l3 4 3 -4`);
  }
  const ordered=data.ordered;
  if(nodes.length){
    if(data.mechanism&&!ordered){
      const roots=nodes.map((_,i)=>i).filter(i=>i>0&&!edges.some(e=>e.to===i));
      roots.forEach((i,lane)=>{
        const x=left-8-lane*4,dst=locations[i].top+17,src=5+input.h/2;
        links+=path(`M${left} ${src} H${x} V${dst} H${left-2}`,'fig-side')+path(`M${left-6} ${dst-3} l4 3 -4 3`,'fig-side');
      });
    }
    links+=arrow(mid,5+input.h,locations[0].top,ordered)+arrow(mid,locations.at(-1).bottom,y,ordered);
  }
  const lanes=[];
  edges.forEach(e=>{
    const a=locations[e.from],b=locations[e.to];
    if(e.to===e.from+1&&!e.branch){
      links+=arrow(mid,a.bottom,b.top,e.order);
      if(e.label)links+=text(mid+8,a.bottom+18,e.label,'fig-caption');
    }else{
      let lane=lanes.findIndex(end=>end<e.from);if(lane<0)lane=lanes.length;lanes[lane]=e.to;
      const x=left+box+14+lane*15,src=a.bottom-13,dst=b.top+13,side=left+box;
      links+=`<g class="fig-branch"><title>${esc(nodes[e.from].name+' → '+nodes[e.to].name+' '+(e.label||''))}</title>${path(`M${side} ${src} H${x} V${dst} H${side+2}`,'fig-side')}${path(`M${side+6} ${dst-3} l-4 3 4 3`,'fig-side')}${e.label?text(x+3,dst-5,e.label,'fig-caption'):''}</g>`;
    }
  });
  const w=lanes.length?Math.max(width,left+box+lanes.length*15+65):left+box+18;
  return `<svg class="atlas-figure" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${data.mechanism?'机制流程':'网络结构'}，共 ${nodes.length} 个模块" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${figureStyle}${links}${input.markup}${cards.join('')}${output.markup}</svg>`;
}

// Arrange parallel branches on the same rank; fold long serial backbones into columns.
function overviewFor(data,selected){
  const {nodes,edges}=data,n=nodes.length;
  const serial=n>10&&edges.length===n-1&&edges.every(e=>e.to===e.from+1);
  const ranks=nodes.map(()=>0);
  for(let i=0;i<n;i++)for(const e of edges)if(e.to===i)ranks[i]=Math.max(ranks[i],ranks[e.from]+1);
  const levels=[];
  ranks.forEach((rank,i)=>(levels[rank]??=[]).push(i));
  const cols=serial?Math.ceil(n/10):Math.max(1,...levels.map(l=>l.length)),per=serial?Math.ceil(n/cols):0;
  const cell=cols>1?148:237,space=cols>1?24:20,step=cols>1?81:74,bh=52,top=64,pad=12;
  const surface=cols*cell+(cols-1)*space;
  const boxes=nodes.map((node,i)=>{
    const col=serial?Math.floor(i/per):levels[ranks[i]].indexOf(i),odd=serial&&col%2;
    const row=serial?(odd?per-1-i%per:i%per):ranks[i];
    const center=serial?0:(cols-levels[ranks[i]].length)*(cell+space)/2;
    return {x:pad+col*(cell+space)+center,y:top+row*step};
  });
  const tracks=[],paths=[],labels=[];
  const text=(x,y,s,cls,anchor='start')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;
  const arrow=(d,x,y,dir,cls='')=>{
    paths.push(`<path class="fig-line ${cls}" d="${d}"/><path class="fig-line ${cls==='fig-order'?'':cls}" d="M${x-3*dir} ${y-5*dir} l${3*dir} ${5*dir} ${3*dir} ${-5*dir}"/>`);
  };
  for(const e of edges){
    const a=boxes[e.from],b=boxes[e.to],ax=a.x+cell/2,bx=b.x+cell/2,css=e.order?'fig-order':e.branch?'fig-side':'';
    if(a.y===b.y){ // turn into the next folded column
      const yy=a.y+bh/2,end=b.x-2;
      paths.push(`<path class="fig-line" d="M${a.x+cell} ${yy} H${end} m-4 -3 4 3 -4 3"/>`);
    }else if(!serial&&ranks[e.to]-ranks[e.from]>1){
      let lane=tracks.findIndex(last=>last<e.from);if(lane<0)lane=tracks.length;tracks[lane]=e.to;
      const x=pad+surface+12+lane*16,y1=a.y+bh-9,y2=b.y+10,edge=b.x+cell+1;
      paths.push(`<g class="fig-branch"><title>${esc(e.label||'跨层连接')}</title><path class="fig-line fig-side" d="M${a.x+cell} ${y1} H${x} V${y2} H${edge} m4 -3 -4 3 4 3"/></g>`);
      if(e.label)labels.push(text(x+2,y2-4,e.label,'fig-caption'));
    }else{
      const dir=b.y>a.y?1:-1,from=a.y+(dir===1?bh:0),to=b.y+(dir===1?-2:bh+2),ym=(from+to)/2;
      arrow(`M${ax} ${from} V${ym} H${bx} V${to}`,bx,to,dir,css);
      if(e.label)labels.push(text(ax+4,dir>0?from+12:from-3,e.label,'fig-caption'));
    }
  }
  const bar=(x,y,w,s)=>`<rect x="${x}" y="${y}" width="${w}" height="30" rx="9" class="fig-terminal"/>${text(x+w/2,y+19,s,'fig-port','middle')}`;
  const cut=(s,len)=>{const v=lines(s,len);return v.length>1?v[0]+'…':v[0]||'';};
  const rootX=serial?boxes[0].x+cell/2:pad+surface/2;
  const head=bar(rootX-cell/2,8,cell,'输入 · '+cut(data.input,cols>1?9:17));
  const roots=boxes.filter((_,i)=>!edges.some(e=>e.to===i));
  for(const b of roots)arrow(`M${rootX} 38 V48 H${b.x+cell/2} V${b.y-2}`,b.x+cell/2,b.y-2,1,data.ordered?'fig-order':'');
  const last=boxes.at(-1),floor=Math.max(0,...boxes.map(b=>b.y+bh))+24;
  let lastX=last?last.x+cell/2:rootX,baseY=floor;
  if(serial&&Math.floor((n-1)/per)%2){
    baseY=8;arrow(`M${lastX} ${last.y} V40`,lastX,40,-1);
  }else if(last){arrow(`M${lastX} ${last.y+bh} V${floor-2}`,lastX,floor-2,1,data.ordered?'fig-order':'');}
  if(!n)baseY=66;
  const foot=bar(lastX-cell/2,baseY,cell,(data.mechanism?'末步':'输出')+' · '+cut(data.output,cols>1?8:17));
  const cards=nodes.map((node,i)=>{
    const {x,y}=boxes[i],accent=colors[node.group]||colors.shape;
    const brief=node.parts?.length?node.parts.map(p=>p.name).join(' · '):node.ports;
    return `<g class="fig-node" role="button" tabindex="0" aria-label="${esc(node.name)}" data-figure-node="${i}"><title>${esc(node.name+' · '+node.ports+' · '+node.config)}</title><rect x="${x}" y="${y}" width="${cell}" height="${bh}" rx="6" class="fig-card ${i===selected?'fig-selected':''}"/><rect x="${x+1}" y="${y+5}" width="3" height="${bh-10}" rx="1" fill="${accent}"/>${text(x+9,y+16,String(i+1).padStart(2,'0')+'  '+cut(node.name,cols>1?8:14),'fig-title')}${text(x+9,y+32,cut(brief,cols>1?11:19),node.bad?'fig-error':'fig-meta')}${text(x+9,y+46,cut(node.config||node.params||node.sub,cols>1?11:19),'fig-port')}</g>`;
  }).join('');
  const w=pad*2+surface+(tracks.length?tracks.length*16+40:0),h=Math.max(baseY+38,floor);
  return `<svg class="atlas-figure figure-overview" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="完整流程，${n} 个模块" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${figureStyle}${paths.join('')}${head}${cards}${labels.join('')}${foot}</svg>`;
}

export const figurePanel=`<aside class="figure-panel workshop-panel" aria-label="完整结构图"><header><div><h2>完整结构图</h2><p class="figure-caption"></p></div><button type="button" data-figure-open>放大查看 ↗</button></header><div class="figure-modes" role="group" aria-label="结构图视图"><button data-mode="overview" aria-pressed="true">全图</button><button data-mode="layers" aria-pressed="false">逐层细节</button></div><div class="figure-scroll" tabindex="0" aria-label="浏览完整结构图"></div><p class="figure-legend"></p></aside>`;
export function bindFigure(host,name,jump){
  const panel=host.querySelector('.figure-panel'),preview=panel.querySelector('.figure-scroll');
  let data,selected,mode='overview';
  function paint(){
    preview.classList.toggle('whole',mode==='overview');
    preview.innerHTML=mode==='overview'?overviewFor(data,selected):svgFor(data,selected);
  }
  for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{
    mode=b.dataset.mode;
    for(const tab of panel.querySelectorAll('[data-mode]'))tab.setAttribute('aria-pressed',tab===b);
    preview.scrollTop=0;paint();
  };
  host.addEventListener('keydown',e=>{
    const n=e.target.closest('[data-figure-node]');if(!n||!['Enter',' '].includes(e.key))return;
    e.preventDefault();n.closest('dialog')?.close();jump(Number(n.dataset.figureNode));
  });
  const caption=()=>name+' · '+data.nodes.length+' 个模块';
  const open=()=>{
    const d=document.createElement('dialog');d.className='atlas-figure-dialog';d.setAttribute('aria-label',name+' 完整结构图');
    d.innerHTML=`<header><div><h2>${esc(name)} · 完整结构图</h2><p>逐层查看参数、内部操作和连接</p></div><button data-close aria-label="关闭结构图">关闭 ×</button></header><div class="figure-dialog-body" tabindex="0">${svgFor(data,selected)}</div><footer><label>缩放 <select data-zoom><option value="1">适合宽度</option><option value="1.25">125%</option><option value="1.5">150%</option><option value="2">200%</option></select></label><button data-download>下载详细图 SVG</button></footer>`;
    host.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
    d.onclick=e=>{
      if(e.target===d||e.target.closest('[data-close]'))d.close();
      else if(e.target.closest('[data-download]')){
        const svg=svgFor(data,-1),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'})),a=document.createElement('a');
        a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'-')+'-结构图.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      }else{const n=e.target.closest('[data-figure-node]');if(n){d.close();jump(Number(n.dataset.figureNode));}}
    };
    d.querySelector('[data-zoom]').onchange=e=>d.style.setProperty('--figure-zoom',e.target.value);
    d.showModal();
  };
  panel.querySelector('[data-figure-open]').onclick=open;
  host.querySelector('.mobile-figure-link').onclick=open;
  preview.onclick=e=>{const n=e.target.closest('[data-figure-node]');if(n)jump(Number(n.dataset.figureNode));};
  return (next,index)=>{
    data=next;selected=index;
    panel.querySelector('.figure-caption').textContent=caption();
    panel.querySelector('.figure-legend').textContent=data.ordered?'虚线表示方案步骤顺序。每步标有自己的输入和输出。':'箭头表示数据流。点击模块可定位到左侧编辑器。';
    paint();
  };
}
