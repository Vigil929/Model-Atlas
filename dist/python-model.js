// Static inspection only. All locations point into the original Python string.
import {torchParts} from './module-parts.js';
import {parser} from './vendor/lezer/python.js';

const identifiers=/^[\p{L}_][\p{L}\p{N}_]*$/u;
const nonValues=new Set(['(',')','[',']','{','}',',',':','Comment']);
const controls=new Set(['ForStatement','WhileStatement','IfStatement','TryStatement','WithStatement','MatchStatement']);
const kids=n=>{const a=[];for(let c=n?.firstChild;c;c=c.nextSibling)a.push(c);return a;};
const values=n=>kids(n).filter(c=>!nonValues.has(c.name));
const first=(n,k)=>n?.getChild(k);
const statementsIn=n=>values(n).flatMap(c=>c.name==='StatementGroup'?values(c).filter(s=>s.name!==';'):[c]);
const body=n=>statementsIn(first(n,'Body'));
function groups(n){
  const result=[];let current=[];
  for(const c of kids(n)){
    if(c.name===','){if(current.length)result.push(current);current=[];}
    else if(!nonValues.has(c.name))current.push(c);
  }
  if(current.length)result.push(current);
  return result;
}
function walk(n,visit){
  const stack=[n];
  while(stack.length){
    const node=stack.pop();
    if(visit(node)!==false)for(let c=node.lastChild;c;c=c.prevSibling)stack.push(c);
  }
}
const builtInContainers=new Set(['Sequential','ModuleList','ModuleDict','Pipeline','make_pipeline']);
const literal=/^(?:[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?|True|False|None)$/;
export function validLiteral(value){
  return literal.test(value)||/^(?:"[^"\\\r\n]*"|'[^'\\\r\n]*')$/u.test(value)||/^(?:\(\s*\d+(?:\s*,\s*\d+)*\s*,?\s*\)|\[\s*\d+(?:\s*,\s*\d+)*\s*,?\s*\])$/.test(value);
}

export function unwrapPython(text){
  const fence=text.match(/^\s*```(?:python|py)?[^\S\r\n]*\r?\n([\s\S]*?)\r?\n```\s*$/i);
  return fence?fence[1]:text;
}

export function inspectPython(source,entry){
  if(!source.trim())throw Error('请先粘贴模型定义。');
  if(source.length>200000)throw Error('请截取模型定义部分，每次可解析 20 万个字符。');
  const tree=parser.parse(source), top=tree.topNode;
  const lines=[0];for(let i=0;i<source.length;i++)if(source[i]==='\n')lines.push(i+1);
  function line(pos){let lo=0,hi=lines.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(lines[mid]<=pos)lo=mid;else hi=mid;}return lo+1;}
  walk(top,n=>{if(n.type.isError)throw Error('第 '+line(n.from)+' 行附近有 Python 语法错误，请检查括号、缩进或是否缺少代码。');});
  const raw=n=>n?source.slice(n.from,n.to):'';
  const short=n=>raw(n).replace(/\s+/g,' ').slice(0,160);
  const loc=n=>({from:n.from,to:n.to,line:line(n.from)});
  function splitAssign(n){
    const a=kids(n),i=a.findLastIndex(c=>c.name==='AssignOp');
    if(i<0)return null;
    const lhs=a.slice(0,i).filter(c=>!nonValues.has(c.name)&&!['AssignOp','TypeDef'].includes(c.name));
    const sources=a.slice(i+1).filter(c=>!nonValues.has(c.name));
    return {lhs,sources,rhs:sources[0],chained:a.slice(0,i).some(c=>c.name==='AssignOp')};
  }
  const nameOf=n=>raw(first(n,'VariableName'));
  const aliases=new Map([['nn','torch.nn'],['F','torch.nn.functional']]);
  const defs=new Map(),funcs=new Map(),topBindings=new Map(),roots=[];
  const statements=statementsIn(top).flatMap(n=>n.name==='DecoratedStatement'?[kids(n).at(-1)]:[n]);
  for(const n of statements){
    if(n.name==='ImportStatement'){
      const s=raw(n).replace(/#[^\n]*/g,'').replace(/[()\n\\]/g,' ');
      const m=s.match(/^from\s+([\w.]+)\s+import\s+(.+)/);
      for(const item of (m?m[2]:s.replace(/^import\s+/, '')).split(',')){
        const [path,as]=item.trim().split(/\s+as\s+/);
        if(path&&path!=='*')aliases.set(as||path.split('.')[0],m?m[1]+'.'+path:as?path:path.split('.')[0]);
      }
    }
    if(n.name==='ClassDefinition')defs.set(nameOf(n),n);
    if(n.name==='FunctionDefinition')funcs.set(nameOf(n),n);
    if(n.name==='AssignStatement'){const a=splitAssign(n);if(a?.lhs.length===1&&a.lhs[0].name==='VariableName')topBindings.set(raw(a.lhs[0]),a.rhs);}
  }
  const canonical=s=>s.replace(/^[\w]+/,head=>aliases.get(head)||head);
  const methods=(def,method)=>body(def).find(n=>n.name==='FunctionDefinition'&&nameOf(n)===method);
  function isModelClass(name,seen=new Set()){
    const d=defs.get(name);if(!d||seen.has(name))return false;
    seen.add(name);
    return !!methods(d,'forward')||values(first(d,'ArgList')).some(n=>/^(torch\.nn\.|tf\.keras\.|tensorflow\.keras\.|keras\.)/.test(canonical(raw(n)))||isModelClass(raw(n),seen));
  }
  function recognized(n){
    if(n?.name!=='CallExpression')return false;
    const callee=canonical(raw(n.firstChild)), last=callee.split('.').at(-1);
    return isModelClass(callee)||(/^(torch\.nn\.(?!functional\.)|(?:tensorflow\.|tf\.)?keras\.|sklearn\.)/.test(callee)&&(/^[A-Z]/.test(last)||last==='make_pipeline'))||builtInContainers.has(last);
  }
  const returns=fn=>body(fn).filter(n=>n.name==='ReturnStatement').map(n=>values(n).at(-1));
  function looksLikeFactory(name){
    const f=funcs.get(name);if(!f)return false;
    return returns(f).some(n=>recognized(n)||n.name==='VariableName'&&body(f).some(s=>{const a=splitAssign(s);return a&&raw(a.lhs[0])===raw(n)&&recognized(a.rhs);}));
  }
  for(const [name,def] of defs)if(isModelClass(name))roots.push({key:'class:'+name,name,n:def});
  for(const [name,fn] of funcs)if(looksLikeFactory(name))roots.push({key:'fn:'+name,name:name+'()',n:fn});
  for(const [name,n] of topBindings)if(recognized(n)||n.name==='CallExpression'&&looksLikeFactory(raw(n.firstChild)))roots.push({key:'var:'+name,name,n});
  for(const n of statements){
    const e=n.name==='ExpressionStatement'&&n.firstChild;
    if(e&&recognized(e))roots.push({key:'expr:'+e.from,name:short(e.firstChild),n:e});
  }
  const fragmentAttrs=statements.filter(st=>{
    const a=st.name==='AssignStatement'?splitAssign(st):null;
    return a?.lhs.length===1&&/^self\.\w+$/.test(raw(a.lhs[0]))&&a.rhs.name==='CallExpression';
  });
  const looseForward=funcs.get('forward'),looseInit=funcs.get('__init__');
  if(fragmentAttrs.length||looseForward||looseInit)roots.push({key:'fragment',name:'模块片段',n:top});
  if(!roots.length)throw Error('没有找到模型入口。可粘贴 nn.Module 类、nn.Sequential(...) 或 sklearn Pipeline 定义；仅有训练循环时请附上模型类。');
  const active=roots.find(r=>r.key===entry)||roots.find(r=>/^var:(model|net|network)$/.test(r.key))||
    roots.find(r=>r.key==='fn:build_model')||roots.at(-1);
  const issues=new Set();
  let count=0;
  const argInfo=(expr,env)=>{
    const args=first(expr,'ArgList');
    return groups(args).map(group=>{
      const kw=group.findIndex(c=>c.name==='AssignOp'),value=group.at(-1);
      const val=raw(value);
      return {key:kw>=0?raw(group[0]):'',value:val,shown:env.get(val)||val,editable:validLiteral(val)&&!group.some(c=>c.name==='*'||c.name==='**'),...loc(value)};
    });
  };
  function bind(def,expr,env,constructor,modules){
    const parameters=groups(first(def,'ParamList')).filter(g=>g.some(c=>c.name==='VariableName'));
    const args=expr?argInfo(expr,env):[], positionals=args.filter(a=>!a.key);let index=0;
    const bound=new Map(env);
    for(const p of parameters){
      const key=raw(p.find(c=>c.name==='VariableName'));if(constructor&&key==='self')continue;
      const val=args.find(a=>a.key===key)||positionals[index++], hasDefault=p.some(c=>c.name==='AssignOp');
      if(val){
        bound.set(key,val.shown);
        if(modules){
          const arg=groups(first(expr,'ArgList'))[args.indexOf(val)].at(-1);
          if(arg.name==='CallExpression')modules.set(key,arg);
        }
      }
      else if(hasDefault)bound.set(key,raw(p.at(-1)));
      else bound.delete(key);
    }
    return bound;
  }
  function node(name,type,n,props={}){
    if(++count>2400)throw Error('结构超过 2400 个节点，请选取一个子模型单独解析。');
    return {name,type,children:[],args:[],...loc(n),...props};
  }
  function buildClass(def,name,call,env,stack,fragment=false){
    const type=fragment?'模块片段':nameOf(def),init=fragment?looseInit:methods(def,'__init__'),forward=fragment?looseForward:methods(def,'forward');
    const initScope=new Map(topBindings);
    const bound=init?bind(init,call,env,true,initScope):env;
    const result=node(name,type,call||def,{args:call?argInfo(call,env):[],definitionLine:line(def.from),forward,kind:'class'});
    if(stack.includes(type)){result.note='递归引用，展开到本层。';return result;}
    const attrs=new Map();
    function assignments(stmts,target,scope){
      for(const stmt of stmts){
        if(stmt.name==='AssignStatement'){
          const a=splitAssign(stmt);if(!a||a.lhs.length!==1)continue;
          const dest=raw(a.lhs[0]);
          if(!dest.startsWith('self.')){if(identifiers.test(dest))scope.set(dest,a.rhs);continue;}
          const label=dest.slice(5);
          if(a.rhs.name==='CallExpression'||a.rhs.name==='ConditionalExpression'||scope.has(raw(a.rhs))){
            const v=build(a.rhs,label,bound,[...stack,type],scope);
            if(v){target.push(v);attrs.set(dest,v);}
          }
        }else if(controls.has(stmt.name)){
          if(repeatedAppend(stmt,attrs,bound,[...stack,type],scope))continue;
          const region=node(short(stmt).split(':')[0],'条件 / 循环声明',stmt,{note:'静态展示各代码分支；实际注册的模块取决于运行条件。'});
          for(const b of stmt.getChildren('Body'))assignments(statementsIn(b),region.children,new Map(scope));
          const conditionalNames=new Set();
          walk(stmt,c=>{if(c.name==='AssignStatement'){const a=splitAssign(c);for(const lhs of a?.lhs||[])if(attrs.has(raw(lhs)))conditionalNames.add(raw(lhs));}});
          for(const dest of conditionalNames)attrs.set(dest,{...region,name:dest.slice(5)});
          if(region.children.length)target.push(region);
          else issues.add('第 '+line(stmt.from)+' 行的动态初始化保留在源码中。');
          walk(stmt,c=>{if(c.name==='CallExpression'){const dest=raw(c.firstChild).split('.').slice(0,-1).join('.');if(attrs.has(dest))attrs.get(dest).dynamic=true;}});
        }else if(stmt.name==='ExpressionStatement'){
          const e=stmt.firstChild;if(e?.name!=='CallExpression')continue;
          const handled=attach(e,attrs,bound,[...stack,type],scope);
          if(!handled&&/\.(?:append|extend|add_module)\s*\(/.test(raw(stmt)))issues.add('第 '+line(stmt.from)+' 行动态注册模块，需结合源码确认实例。');
        }
      }
    }
    if(init)assignments(body(init),result.children,initScope);
    if(fragment)assignments(fragmentAttrs,result.children,new Map(topBindings));
    if(!result.children.length&&!forward)result.note='继承的实现请参阅父类。';
    result.attrs=attrs;
    return result;
  }
  function build(expr,name,env,stack,scope){
    if(!expr)return null;
    if(stack.length>28)return node(name,'层次截断',expr,{note:'展开超过 28 层，请单独选择子类。'});
    if(expr.name==='VariableName'&&scope.has(raw(expr))){
      const key='var:'+raw(expr);
      if(stack.includes(key))return node(name,'变量引用',expr);
      const def=scope.get(raw(expr)),ref=build(def,name,env,[...stack,key],scope);
      if(ref)ref.referenceFrom=def.from;return ref;
    }
    if(expr.name==='ConditionalExpression'){
      const v=values(expr),result=node(name,'条件选择',expr,{note:short(expr)});
      for(const [label,e] of [['条件成立',v[0]],['其他情况',v.at(-1)]]){
        const child=build(e,label,env,stack,scope);if(child)result.children.push(child);
      }
      return result;
    }
    if(expr.name!=='CallExpression')return null;
    const symbolic=raw(expr.firstChild),callee=canonical(env.get(symbolic)||symbolic), type=callee.split('.').at(-1);
    if(defs.has(callee))return buildClass(defs.get(callee),name,expr,env,stack);
    if(funcs.has(callee)&&!stack.includes('fn:'+callee)){
      const result=buildFactory(funcs.get(callee),name,expr,env,[...stack,'fn:'+callee],scope);
      if(result)return result;
    }
    const result=node(name,type,expr,{qualified:callee,args:argInfo(expr,env),kind:builtInContainers.has(type)?'container':'op'});
    if(/^torch\.nn\./.test(callee)){
      const conceptual=p=>node(p.name,'内部计算',expr,{kind:'internal',note:[p.detail,'按 PyTorch 标准实现展开；行号对应构造调用。'].filter(Boolean).join(' '),children:p.children.map(conceptual)});
      result.children=torchParts(type,result.args).map(conceptual);
      if(['TransformerEncoder','TransformerDecoder'].includes(type)){
        const gs=groups(first(expr,'ArgList'));
        const layerKey=type==='TransformerEncoder'?'encoder_layer':'decoder_layer';
        const g=gs.find(g=>raw(g[0])===layerKey)||gs[0];
        const times=result.args.find(a=>a.key==='num_layers')?.shown||result.args[1]?.shown||'?';
        const child=g&&build(g.at(-1),'堆叠层 × '+times,env,stack,scope);
        if(child)result.children.push(child);
        result.note='使用相同结构初始化各层，每层有独立参数。';
      }
    }
    if(!recognized(expr)&&!/^torch\.nn\./.test(callee)){result.note='外部或自定义调用，内部实现需查看其定义。';}
    if(!builtInContainers.has(type))return result;
    const children=result.children;
    function item(e,label){
      if(!e)return;
      if(e.name==='CallExpression'&&['OrderedDict','dict'].includes(raw(e.firstChild).split('.').at(-1))){
        for(const g of groups(first(e,'ArgList')))item(g.at(-1),g.length>1?raw(g[0]):null);
      }else if(['ArrayExpression','TupleExpression'].includes(e.name)){
        const contents=groups(e).map(g=>g.at(-1));
        if(e.name==='TupleExpression'&&contents.length===2&&contents[0].name==='String')item(contents[1],raw(contents[0]).slice(1,-1));
        else for(const c of contents)item(c,null);
      }else if(e.name==='DictionaryExpression'){
        for(const group of groups(e)){item(group.at(-1),raw(group[0]).replace(/^['"]|['"]$/g,''));}
      }else if(e.name.includes('Comprehension')){
        const all=values(e),i=all.findIndex(c=>c.name==='for');
        const times=all.length===i+4?rangeCount(all[i+3],env):null;
        const repeat=node(label??'重复构造',times===null?'推导式':'重复 × '+times,e,{note:raw(e).slice(all[i]?.from-e.from||0,-1),kind:'repeat',times});
        const pattern=build(all[0],'每次构造',env,stack,scope);if(pattern)repeat.children.push(pattern);
        children.push(repeat);
      }else{
        const child=build(e,label??String(children.length),env,stack,scope);
        children.push(child||node(label??String(children.length),'待解析表达式',e,{note:short(e)}));
      }
    }
    for(const g of groups(first(expr,'ArgList'))){
      if(g.some(c=>c.name==='AssignOp')&&!['steps','layers','modules'].includes(raw(g[0])))continue;
      item(g.at(-1),null);
    }
    if(['ModuleList','ModuleDict'].includes(type))result.note='此容器注册子模块，实际调用顺序由 forward 决定。';
    return result;
  }
  function attach(e,registry,env,stack,scope){
    const m=raw(e.firstChild).match(/^(.+)\.(append|add|add_module|extend)$/), container=m&&registry.get(m[1]);
    if(!container||!['Sequential','ModuleList','ModuleDict'].includes(container.type))return false;
    const gs=groups(first(e,'ArgList')),arg=gs.at(-1)?.at(-1);
    if(!arg)return false;
    const exprs=m[2]==='extend'&&arg.name==='ArrayExpression'?groups(arg).map(g=>g.at(-1)):[arg];
    for(const expr of exprs){
      const label=m[2]==='add_module'?raw(gs[0][0]).replace(/^['"]|['"]$/g,''):String(container.children.length);
      container.children.push(build(expr,label,env,stack,scope)||node(label,'待解析表达式',expr,{note:short(expr)}));
    }
    return true;
  }
  function rangeCount(range,env){
    if(range?.name!=='CallExpression'||raw(range.firstChild)!=='range')return null;
    const args=argInfo(range,env);
    return args.length===1&&/^\d+$/.test(args[0].shown)?Number(args[0].shown):null;
  }
  function repeatedAppend(st,registry,env,stack,scope){
    if(st.name!=='ForStatement'||st.getChildren('Body').length!==1)return false;
    const stmts=body(st),call=stmts[0]?.firstChild;
    if(stmts.length!==1||stmts[0].name!=='ExpressionStatement'||call?.name!=='CallExpression')return false;
    const target=raw(call.firstChild).match(/^(.+)\.append$/),container=target&&registry.get(target[1]);
    if(!container||!attach(call,registry,env,stack,scope))return false;
    const pattern=container.children.pop(),times=rangeCount(values(st)[3],env);
    pattern.name='每次构造';
    const repeat=node('重复构造',times===null?'循环注册':'重复 × '+times,st,{
      kind:'repeat',times,children:[pattern],note:short(st).split(':')[0]
    });
    container.children.push(repeat);
    if(times===null)issues.add('第 '+repeat.line+' 行的循环次数由运行时决定。');
    return true;
  }
  function registrations(statements,registry,env,stack,scope){
    for(const st of statements){
      if(st.name==='ExpressionStatement'&&st.firstChild?.name==='CallExpression')attach(st.firstChild,registry,env,stack,scope);
      else if(controls.has(st.name)&&!repeatedAppend(st,registry,env,stack,scope))walk(st,c=>{
        if(c.name!=='CallExpression')return;
        const found=raw(c.firstChild).match(/^(.+)\.(add|append|extend|add_module)$/),item=found&&registry.get(found[1]);
        if(item){item.dynamic=true;item.note='容器含受条件或循环控制的注册调用，列出已明确声明的部分。';issues.add('第 '+line(c.from)+' 行的动态注册请查看源码。');}
      });
    }
  }
  function buildFactory(fn,name,call,env,stack,scope){
    const ret=returns(fn);if(ret.length!==1)return null;
    const vars=new Map(scope);
    for(const st of body(fn)){const a=st.name==='AssignStatement'?splitAssign(st):null;if(a?.lhs.length===1)vars.set(raw(a.lhs[0]),a.rhs);}
    const bound=bind(fn,call,env,false),result=build(ret[0],name,bound,stack,vars);
    if(result&&ret[0].name==='VariableName'){
      const key=raw(ret[0]),registry=new Map([[key,result]]);
      registrations(body(fn).filter(st=>st.from>(vars.get(key)?.from??-1)&&st.to<=ret[0].from),registry,bound,stack,vars);
    }
    return result;
  }
  const env=new Map();
  for(const [name,n] of topBindings)if(validLiteral(raw(n)))env.set(name,raw(n));
  const root=active.key==='fragment'?buildClass(top,active.name,null,env,[],true):active.n.name==='ClassDefinition'?buildClass(active.n,active.name,null,env,[]):
    active.n.name==='FunctionDefinition'?buildFactory(active.n,active.name,null,env,['fn:'+nameOf(active.n)],topBindings):
    build(active.n,active.name,env,[],topBindings);
  if(root&&active.key.startsWith('var:')){
    const registry=new Map([[active.key.slice(4),root]]);
    registrations(statements.filter(st=>st.from>active.n.from),registry,env,[],topBindings);
  }
  if(!root)throw Error('该入口的返回结构依赖运行时数据，请改选模块类或粘贴它的具体定义。');
  // The block editor represents a single tensor at each step. Keep richer Python outputs in the source editor.
  function isLinearForward(owner){
    function single(n){
      if(n?.name==='VariableName')return true;
      if(n?.name==='ParenthesizedExpression')return single(values(n)[0]);
      if(n?.name!=='CallExpression'||!owner.attrs?.has(raw(n.firstChild)))return false;
      const args=groups(first(n,'ArgList'));
      return args.length===1&&args[0].length===1&&single(args[0][0]);
    }
    return body(owner.forward).every(st=>{
      if(st.name==='ReturnStatement')return kids(st).length===2&&single(st.lastChild);
      if(st.name!=='AssignStatement')return st.name==='ExpressionStatement'&&st.firstChild?.name==='String';
      const a=splitAssign(st);
      return a?.lhs.length===1&&a.lhs[0].name==='VariableName'&&a.sources.length===1&&single(a.rhs);
    });
  }
  function flow(owner){
    if(!owner.forward){
      if(!owner.dynamic&&['Sequential','Pipeline','make_pipeline'].includes(owner.type)){
        const nodes=[{id:0,label:'输入',inputs:[],...loc(active.n)}];
        for(const c of owner.children)nodes.push({id:nodes.length,label:c.name+' · '+c.type,inputs:[nodes.length-1],line:c.line,from:c.from,to:c.to,note:c.note,module:c});
        nodes.push({id:nodes.length,label:'输出',inputs:[nodes.length-1],line:owner.line,from:owner.from,to:owner.to});
        return nodes;
      }
      return [];
    }
    const fn=owner.forward,nodes=[],vars=new Map(),loopLayers=new Map();
    function add(label,n,inputs=[],note=''){
      const id=nodes.length;if(id>=800)throw Error('当前 forward 超过 800 个操作，请分段查看。');
      nodes.push({id,label,inputs:[...new Set(inputs)],note,...loc(n)});return id;
    }
    for(const g of groups(first(fn,'ParamList'))){const v=g.find(c=>c.name==='VariableName');if(v&&raw(v)!=='self')vars.set(raw(v),add('输入 · '+raw(v),v));}
    function deps(n){
      const found=new Set();walk(n,c=>{if(c.name==='VariableName'&&vars.has(raw(c)))found.add(vars.get(raw(c)));});
      return [...found];
    }
    function expr(n){
      if(!n)return [];
      if(n.name==='VariableName')return vars.has(raw(n))?[vars.get(raw(n))]:[];
      if(n.name==='CallExpression'){
        const callee=n.firstChild;
        const nested=callee.name==='MemberExpression'&&!owner.attrs?.has(raw(callee))?expr(callee.firstChild):[];
        const args=groups(first(n,'ArgList')).flatMap(g=>expr(g.at(-1)));
        const attr=loopLayers.get(raw(callee))||owner.attrs?.get(raw(callee));
        const label=attr?attr.name+' · '+attr.type:callee.name==='MemberExpression'&&callee.firstChild.name==='CallExpression'?raw(callee.lastChild):short(callee);
        const note=attr?.note||(!attr&&/^self\.\w+$/.test(raw(callee))?'请结合该成员的定义确认内部结构。':'');
        const id=add(label,n,[...nested,...args],note);
        if(attr)nodes[id].module=attr;
        return [id];
      }
      if(n.name==='BinaryExpression'||n.name==='ConditionalExpression'){
        const parts=values(n);
        const op=n.name==='ConditionalExpression'?'条件选择':raw(parts[1]);
        return [add(op==='+'?'Add · 相加':op,n,parts.flatMap(expr),n.name==='ConditionalExpression'?short(n):'')];
      }
      if(n.name==='MemberExpression'&&first(n,'Subscript'))return [add('索引 / 切片',n,values(n).flatMap(expr))];
      if(n.name==='MemberExpression'&&raw(n).startsWith('self.'))return [add(short(n),n)];
      if(n.name==='UnaryExpression')return [add(raw(n.firstChild),n,expr(n.lastChild))];
      if(['TupleExpression','ArrayExpression','DictionaryExpression'].includes(n.name))return [add(({TupleExpression:'元组',ArrayExpression:'列表',DictionaryExpression:'字典'})[n.name],n,values(n).flatMap(expr))];
      return values(n).flatMap(expr);
    }
    for(const st of body(fn)){
      if(st.name==='AssignStatement'){
        const a=splitAssign(st);if(!a)continue;
        const sources=a.sources.flatMap(e=>{const inputs=expr(e);return inputs.length===1?inputs:[add(short(e),e,inputs)];});
        const unpack=!a.chained&&a.lhs.length===sources.length;
        const id=unpack?null:sources.length===1?sources[0]:add('组合输出',st,sources);
        a.lhs.forEach((lhs,i)=>{if(lhs.name==='VariableName')vars.set(raw(lhs),unpack?sources[i]:a.chained||a.lhs.length===1?id:add('解包 · '+raw(lhs),lhs,[id]));});
      }else if(st.name==='UpdateStatement'){
        const parts=values(st);const key=raw(parts[0]);vars.set(key,add(raw(parts[1]),st,[...(vars.has(key)?[vars.get(key)]:[]),...expr(parts.at(-1))]));
      }else if(st.name==='ReturnStatement'){add('输出',st,values(st).slice(1).flatMap(expr));break;}
      else if(controls.has(st.name)){
        if(st.name==='ForStatement'){
          const parts=values(st),container=owner.attrs?.get(raw(parts[3])),inner=body(st);
          const a=inner.length===1&&inner[0].name==='AssignStatement'?splitAssign(inner[0]):null;
          const loopName=raw(parts[1]);
          if(container&&['ModuleList','Sequential'].includes(container.type)&&!container.dynamic&&a?.lhs.length===1&&a.lhs[0].name==='VariableName'&&a.rhs.name==='CallExpression'&&raw(a.rhs.firstChild)===loopName){
            const sequence=[];
            const bounded=container.children.every(c=>{
              if(c.kind==='repeat'){if(!Number.isInteger(c.times)||c.times>64||c.children.length!==1)return false;for(let i=0;i<c.times;i++)sequence.push(c.children[0]);}
              else if(c.note&&c.type==='待解析表达式')return false;
              else sequence.push(c);
              return sequence.length<=64;
            });
            if(bounded){for(const [i,c] of sequence.entries()){
              loopLayers.set(loopName,{...c,name:container.name+'['+i+']'});vars.set(raw(a.lhs[0]),expr(a.rhs)[0]);
            }loopLayers.delete(loopName);continue;}
          }
        }
        const id=add(short(st).split(':')[0],st,deps(st),'控制流范围，实际路径或次数取决于输入。');
        let early=false;
        walk(st,c=>{if(c.name==='ReturnStatement')early=true;
          if(c.name==='AssignStatement'){const a=splitAssign(c);for(const lhs of a?.lhs||[])if(lhs.name==='VariableName')vars.set(raw(lhs),id);}
          if(c.name==='UpdateStatement')vars.set(raw(c.firstChild),id);
        });
        if(early){nodes[id].note+=' 内含提前返回，后续流程请查看源码。';break;}
      }else if(st.name==='ExpressionStatement')expr(st.firstChild);
    }
    return nodes;
  }
  return {root,entries:roots.map(({key,name})=>({key,name})),entry:active.key,issues:[...issues],flow,isLinearForward};
}
