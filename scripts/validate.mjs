import {readFile, access} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors=[];
const warnings=[];
const models=[];
const fail=(id,message)=>errors.push(`${id}: ${message}`);
const isURL=value=>{try{return ['https:','http:'].includes(new URL(value).protocol)}catch{return false}};
for(const category of ['ml','dl','rl']){
  const list=JSON.parse(await readFile(resolve(root,`dist/data/${category}.json`),'utf8'));
  if(!Array.isArray(list)||!list.length)throw new Error(`${category}.json must be a nonempty array`);
  for(const m of list){
    models.push(m);
    if(m.category!==category)fail(m.id,'Incorrect category');
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.id))fail(m.id,'Invalid route ID');
    for(const key of ['name','fullName','family','summary','overview','mechanism','inputs','outputs'])if(typeof m[key]!=='string'||!m[key].trim())fail(m.id,`Missing ${key}`);
    if(!Number.isInteger(m.year)||m.year<1700||m.year>2026)fail(m.id,'Invalid year');
    for(const key of ['tags','architecture','strengths','limitations','useCases','references'])if(!Array.isArray(m[key])||!m[key].length)fail(m.id,`Missing ${key}`);
    for(const key of ['strengths','limitations','useCases'])if(m[key]?.length<3)fail(m.id,`${key} needs at least three specific points`);
    if(!['低','中','高'].includes(m.complexity))fail(m.id,'Unexpected complexity value');
    if(!['少量','中等','大量'].includes(m.dataNeed))fail(m.id,'Unexpected dataNeed value');
    if(!['入门','进阶','前沿'].includes(m.level))fail(m.id,'Unexpected level');
    const refIDs=new Set(m.references.map(r=>String(r.id)));
    if(refIDs.size!==m.references.length)fail(m.id,'Duplicate reference numbers');
    for(const r of m.references){
      if(!r.title||!r.authors||!r.venue||!r.year||!isURL(r.url))fail(m.id,`Incomplete reference ${r.id}`);
      if(r.pdfUrl&&!isURL(r.pdfUrl))fail(m.id,`Invalid PDF URL in reference ${r.id}`);
      if(!['已发表','预印本','专著','技术报告'].includes(r.publicationType))fail(m.id,`Unclear publication type in reference ${r.id}`);
    }
    for(const key of ['overview','mechanism']){
      const citations=[...m[key].matchAll(/\[(\d+)\]/g)].map(x=>x[1]);
      if(!citations.length)fail(m.id,`${key} has no inline reference`);
      for(const id of citations)if(!refIDs.has(id))fail(m.id,`Unknown reference [${id}]`);
    }
    for(const step of m.architecture){if(!step.name||!step.description)fail(m.id,'Incomplete architecture text');for(const match of step.description.matchAll(/\[(\d+)\]/g))if(!refIDs.has(match[1]))fail(m.id,`Unknown architecture reference [${match[1]}]`)}
    if(m.figure){
      const f=m.figure;
      for(const key of ['src','caption','figureNumber','paperTitle','sourceUrl','license'])if(!f[key])fail(m.id,`Figure missing ${key}`);
      if(f.verified!==true)fail(m.id,'Figure is not verified');
      if(!isURL(f.sourceUrl))fail(m.id,'Figure source URL invalid');
      if(f.pdfUrl&&!isURL(f.pdfUrl))fail(m.id,'Figure PDF URL invalid');
      if(f.page!==null&&f.page!==undefined&&(!Number.isInteger(f.page)||f.page<1))fail(m.id,'Figure has an invalid PDF page');
      if(f.src.startsWith('assets/figures/')&&!f.src.includes('..')){
        try{await access(resolve(root,'dist',f.src))}catch{fail(m.id,`Figure file does not exist: ${f.src}`)}
      }else if(!isURL(f.src))fail(m.id,'Figure must use a valid local asset or HTTP source');
    }else if(!m.figureNote)fail(m.id,'Missing explanation for absent figure');
  }
}
const ids=new Set();
for(const m of models){if(ids.has(m.id))fail(m.id,'Duplicate model ID');ids.add(m.id)}
for(const m of models)for(const id of m.related||[])if(!ids.has(id))warnings.push(`${m.id}: related model ${id} not yet included`);
for(const file of ['index.html','app.js','styles.css','assets/favicon.svg','.nojekyll'])try{await access(resolve(root,'dist',file))}catch{fail(file,'Missing static file')}
const papers=new Set(models.flatMap(m=>m.references.map(r=>r.url)));
console.log(JSON.stringify({models:models.length,categories:Object.fromEntries(['ml','dl','rl'].map(c=>[c,models.filter(m=>m.category===c).length])),references:papers.size,figures:models.filter(m=>m.figure).length,errors,warnings},null,2));
if(errors.length)process.exit(1);
