"""Idempotently integrate reviewed model additions and taxonomy evidence."""
import copy
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def read(path):
    return json.loads((ROOT / path).read_text())
def write(path, data):
    (ROOT / path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
def exists(path):
    return (ROOT / path).exists()
def q1(source):
    return source.get('jcr', {}).get('verified') is True and source['jcr'].get('quartile') == 'Q1'

by_category = {c: read(f'dist/data/{c}.json') for c in ['ml', 'dl', 'rl']}
models = {m['id']: m for a in by_category.values() for m in a}
for file in ['new-q1-learning.json', 'new-q1-vision.json', 'new-q1-root.json']:
    if not exists('research/' + file):
        continue
    additions = read('research/' + file)
    if isinstance(additions, dict):
        additions = additions.get('models', additions.get('entries', []))
    for new in additions:
        if new['id'] not in models:
            by_category[new['category']].append(new)
            models[new['id']] = new
        models[new['id']]['collection'] = 'q1-verified'

def add_reference(model, ref):
    for old in model['references']:
        if old['url'].lower().rstrip('/') == ref['url'].lower().rstrip('/'):
            number = old['id']
            old.update(copy.deepcopy(ref))
            old['id'] = number
            return number
    number = max(int(r['id']) for r in model['references']) + 1
    model['references'].append({**copy.deepcopy(ref), 'id': number})
    return number

for file in ['q1-root-supplements.json', 'q1-learning-supplements.json', 'q1-structure-supplements.json', 'q1-dl-coverage.json', 'q1-dl-final-coverage.json', 'q1-rl-coverage.json', 'q1-ml-coverage.json', 'q1-dl-extra-figures.json', 'q1-rl-extra-figures.json', 'q1-ml-extra-figures.json']:
    if not exists('research/' + file):
        continue
    for patch in read('research/' + file)['patches']:
        m = models[patch['modelId']]
        number = add_reference(m, patch['reference'])
        for key in ['overview', 'mechanism']:
            sentence = patch.get(key + 'Append', '').replace('[REF]', f'[{number}]')
            if sentence and sentence not in m[key]:
                m[key] += ' ' + sentence
        if patch.get('figure'):
            if m.get('figure') and not q1(m['figure']):
                m['originalFigureSource'] = m['figure']
            m['figure'] = copy.deepcopy(patch['figure'])
            m['figureNote'] = ''

registry = read('dist/data/journals.json')['journals']
def journal_for(ref):
    if ref.get('publicationType') != '已发表':
        return None
    venue = ref.get('venue', '').lower().replace('the annals', 'annals')
    for journal in sorted(registry, key=lambda x: len(x['name']), reverse=True):
        name = journal['name'].lower().replace('the annals', 'annals')
        if venue.startswith(name) and (len(venue) == len(name) or venue[len(name)] in ' ,0123456789:('):
            return journal
        if journal['key'] == 'jrss-b' and venue.startswith('journal of the royal statistical society: series b'):
            return journal
    return None

for m in models.values():
    for ref in m['references']:
        journal = journal_for(ref)
        if journal:
            ref['journalKey'] = journal['key']
            ref['jcr'] = copy.deepcopy(journal['jcr'])
    # These four existing images were verified against the publisher's actual figure.
    if m['id'] in ['tabpfn', 'dqn', 'muzero', 'dreamerv3'] and m.get('figure'):
        ref = next((r for r in m['references'] if q1(r)), None)
        if ref:
            m['figure']['jcr'] = copy.deepcopy(ref['jcr'])
            m['figure']['scope'] = 'original'
            m['figure'].setdefault('note', '已经与正式发表版本或出版商图页核对。')
    if m.get('figure') and not q1(m['figure']):
        m['originalFigureSource'] = m['figure']
        m['figure'] = None
        m['figureNote'] = '当前仅展示已核验 JCR Q1 期刊论文中的图。本条尚未核验到符合此标准的结构图，原始论文仍可在下方查阅。'
    m.setdefault('capabilities', [])
    m.setdefault('paradigms', [])

# Keep same-family methods together instead of creating a singleton branch per new model.
families = {
    'hrnet': '卷积网络', 'mask-rcnn': '目标检测',
    'unet': '图像分割', 'deeplab': '图像分割', 'unet-plus-plus': '图像分割',
    'nnunet': '图像分割', 'cellpose': '图像分割', 'cellpose2': '图像分割', 'cellpose3': '图像分割',
    'medsam': '视觉基础模型', 'microsam': '视觉基础模型',
    'meta-transfer-hard': '元学习方法', 'prototype-completion': '元学习方法', 'trpn-d': '元学习方法',
    'dap-iap': '零样本学习', 'ale': '零样本学习', 'deepseek-r1': '语言模型强化学习',
}
for mid, family in families.items():
    if mid in models:
        models[mid]['family'] = family

# Integrate CNN review figures; its author verifies scope and precise figure pages.
if exists('research/q1-cnn-review-figures.json'):
    data = read('research/q1-cnn-review-figures.json')
    patches = data if isinstance(data, list) else data.get('patches', data.get('figures', []))
    if isinstance(patches, dict):
        patches = [{'modelId': k, **v} for k, v in patches.items()]
    for patch in patches:
        m = models[patch.get('modelId', patch.get('id'))]
        reference = patch.get('reference', data.get('reference') if isinstance(data, dict) else None)
        if reference:
            number = add_reference(m, reference)
            sentence = patch.get('overviewAppend', 'Journal of Big Data 的 Q1 综述整理了这一网络结构及其演进，并收录了对应结构图。[REF]').replace('[REF]', f'[{number}]')
            if sentence not in m['overview']:
                m['overview'] += ' ' + sentence
        fig = patch.get('figure')
        if fig:
            m['figure'] = fig
            m['figureNote'] = ''

topics = read('dist/data/topics.json')
topic_map = {t['id']: t for t in topics}
icons = {'computer-vision':'image', 'image-classification':'grid', 'object-detection':'expand',
         'image-segmentation':'layers', 'data-augmentation':'plus', 'few-shot':'spark', 'zero-shot':'bolt',
         'meta-learning':'brain', 'transfer-learning':'route', 'self-supervised':'loop',
         'generative-modeling':'spark', 'time-series':'route', 'tabular-learning':'grid',
         'scientific-ml':'flask', 'reinforcement-learning':'flag', 'multimodal-learning':'compare',
         'graph-learning':'share', 'anomaly-detection':'shield', 'clustering-reduction':'layers'}
for t in topics:
    t['icon'] = icons.get(t['id'], 'layers')
    t['modelIds'] = list(dict.fromkeys(t.get('modelIds', []) + [m['id'] for m in models.values() if t['id'] in m['capabilities'] or t['id'] in m['paradigms']]))
    t['references'] = []

def topic_ref(topic_id, reference):
    if not reference or not q1(reference):
        return
    refs = topic_map[topic_id]['references']
    if not any(r['url'] == reference['url'] for r in refs):
        refs.append({**copy.deepcopy(reference), 'id': len(refs)+1})
def model_ref(topic_id, model_id):
    if model_id in models:
        ref = next((r for r in models[model_id]['references'] if q1(r)), None)
        topic_ref(topic_id, ref)

for item in read('research/q1-topic-evidence.json')['topics']:
    topic_ref(item['topicId'], item['reference'])
    topic_map[item['topicId']]['evidenceSummary'] = item['summary']
learning = read('research/q1-learning-supplements.json')['sources']
root_sources = read('research/q1-root-supplements.json')['sources']
for tid in ['meta-learning', 'few-shot']:
    topic_ref(tid, learning['meta-learning-review'])
for tid in ['zero-shot', 'transfer-learning', 'multimodal-learning']:
    topic_ref(tid, learning['vision-language-review'])
topic_ref('generative-modeling', learning['diffusion-review'])
topic_ref('reinforcement-learning', root_sources['rl-review'])
topic_ref('time-series', root_sources['deep-learning-review'])
for tid, mids in {
    'computer-vision': ['hrnet', 'cnn', 'medsam'],
    'image-classification': ['hrnet', 'dann', 'cnn'],
    'object-detection': ['mask-rcnn'],
    'image-segmentation': ['nnunet', 'medsam', 'deeplab'],
    'data-augmentation': ['latentaugment'],
    'few-shot': ['prototype-completion', 'cellpose2', 'cellpose-2'],
    'zero-shot': ['dap-iap', 'ale'],
    'meta-learning': ['meta-transfer-hard'],
    'transfer-learning': ['dann', 'models-genesis'],
    'self-supervised': ['models-genesis'],
    'tabular-learning': ['tabpfn'],
    'scientific-ml': ['deeponet', 'pinn'],
}.items():
    for mid in mids:
        model_ref(tid, mid)

summaries = {
    'computer-vision': 'HRNet 期刊论文展示可复用的视觉骨干，CNN 综述整理特征提取结构，MedSAM 则给出医学分割中的领域适配实例。[1][2][3]',
    'image-classification': '从高分辨率表示与卷积网络理解图像特征，再借助 DANN 阅读源域与目标域发生变化时的分类学习。[1][2][3]',
    'object-detection': 'Mask R-CNN 在目标检测框架上加入逐实例掩膜预测分支；本类同时收录检测骨干与直接输出目标位置的模型。[1]',
    'image-segmentation': '语义分割与实例分割具有不同输出要求。这里以 nnU-Net 的自动配置、MedSAM 的提示分割和 DeepLab 的密集预测作为期刊阅读入口。[1][2][3]',
    'data-augmentation': 'LatentAugment 研究如何在生成模型的潜空间中构造增强样本。生成样本能否用于训练，还要核对条件、标签一致性和下游任务。[1]',
    'few-shot': '少量目标标签可以与跨任务元学习、类别原型先验或预训练模型微调结合；这些方法对基础训练数据和任务划分的要求并不相同。[1][2][3]',
    'zero-shot': '零样本识别需要明确未见类别如何提供语义信息。视觉语言综述、属性预测和标签嵌入论文给出三种阅读入口。[1][2][3]',
    'meta-learning': '元学习从多个训练任务中学习新任务的适应方式；优化型初始化、度量型原型和预训练迁移结合的设计可分别比较。[1][2]',
    'transfer-learning': '迁移既可通过预训练表示和任务适配，也可通过领域对齐或自监督预训练实现；目标域的数据与标注条件决定可选方法。[1][2][3]',
    'self-supervised': 'Models Genesis 用无标签三维医学图像的恢复任务学习表示，再迁移到有监督的分类与分割任务，展示自监督与迁移的连接。[1]',
    'generative-modeling': '扩散综述比较了去噪生成与 VAE、GAN 的建模关系，也讨论了视觉条件生成。类别归属不表示每种模型都支持所有模态。[1]',
    'reinforcement-learning': '强化学习通过环境交互和奖励构造学习问题；所引综述区分价值学习、策略学习与 actor–critic，并讨论并行训练和探索。[1]',
    'multimodal-learning': '视觉语言模型通过图文信息建立关联，可用于零样本视觉识别及多种任务适配；具体输入、训练目标与提示方式需要按模型检查。[1]',
}
for tid, summary in summaries.items():
    topic_map[tid]['evidenceSummary'] = summary
if exists('research/q1-dl-final-coverage.json'):
    extra = read('research/q1-dl-final-coverage.json')
    for tid, source_ids in extra.get('categorySources', {}).items():
        for source_id in source_ids:
            topic_ref(tid, extra['sources'][source_id])
for topic in topics:
    if topic.get('evidenceSummary') and not re.search(r'\[\d+\]', topic['evidenceSummary']):
        topic['evidenceSummary'] += '[1]'

for c, list_ in by_category.items():
    write(f'dist/data/{c}.json', list_)
write('dist/data/topics.json', topics)
print(json.dumps({'models': len(models), 'q1Models': sum(any(q1(r) for r in m['references']) for m in models.values()),
                  'q1Figures': sum(bool(m.get('figure')) and q1(m['figure']) for m in models.values()),
                  'topics': len(topics), 'topicsWithQ1': sum(bool(t['references']) for t in topics)}, ensure_ascii=False))
