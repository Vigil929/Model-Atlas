"""Build reviewed Q1 additions; source PDFs are intentionally not redistributed."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def write(path, data):
    (ROOT / path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

def jcr(category, attachment):
    return {'quartile': 'Q1', 'year': 2024, 'releaseYear': 2025,
            'category': category,
            'sourceUrl': f'https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID={attachment}&cmsDataID=0',
            'sourceLabel': 'Clarivate JCR 导出，Matej Bel 大学图书馆', 'verified': True}

AI = jcr('COMPUTER SCIENCE, ARTIFICIAL INTELLIGENCE', 6175)
MULTI = jcr('MULTIDISCIPLINARY SCIENCES', 6245)
METHODS = jcr('BIOCHEMICAL RESEARCH METHODS', 6169)
THEORY = jcr('COMPUTER SCIENCE, THEORY & METHODS', 6181)
STATS = jcr('STATISTICS & PROBABILITY', 6281)

journals = [
    {'key': k, 'name': n, 'jcr': q}
    for k, n, q in [
        ('nature', 'Nature', MULTI), ('science', 'Science', MULTI),
        ('nature-communications', 'Nature Communications', MULTI),
        ('scientific-reports', 'Scientific Reports', MULTI),
        ('nature-methods', 'Nature Methods', METHODS),
        ('nature-machine-intelligence', 'Nature Machine Intelligence', AI),
        ('tpami', 'IEEE Transactions on Pattern Analysis and Machine Intelligence', AI),
        ('tnnls', 'IEEE Transactions on Neural Networks and Learning Systems', AI),
        ('jmlr', 'Journal of Machine Learning Research', AI),
        ('medical-image-analysis', 'Medical Image Analysis', AI),
        ('artificial-intelligence-review', 'Artificial Intelligence Review', AI),
        ('information-fusion', 'Information Fusion', AI),
        ('ijcv', 'International Journal of Computer Vision', AI),
        ('expert-systems-applications', 'Expert Systems with Applications', AI),
        ('acm-computing-surveys', 'ACM Computing Surveys', THEORY),
        ('journal-of-big-data', 'Journal of Big Data', THEORY),
        ('annals-statistics', 'The Annals of Statistics', STATS),
        ('jrss-b', 'Journal of the Royal Statistical Society Series B: Statistical Methodology', STATS),
        ('technometrics', 'Technometrics', STATS),
    ]
]
audit = json.loads((ROOT / 'research/q1-topic-evidence.json').read_text())
journals += audit['journals']
extra_path = ROOT / 'research/q1-dl-final-coverage.json'
if extra_path.exists():
    journals += json.loads(extra_path.read_text()).get('journalsToAdd', [])
write('dist/data/journals.json', {
    'checkedAt': '2026-12-04', 'metric': 'JIF Quartile',
    'policy': '明确采用 2024 JIF / 2025 发布版核验证据；不声称为 2026 最新分区，也不代表所引论文发表当年的分区。JCR 是期刊按学科的年度分区，会议和预印本没有 JCR 期刊分区。',
    'journals': journals,
})

def ref(title, authors, year, venue, doi, pdf, q):
    return {'title': title, 'authors': authors, 'year': year, 'venue': venue,
            'url': 'https://doi.org/' + doi, 'doi': doi, 'pdfUrl': pdf,
            'publicationType': '已发表', 'jcr': q}

r1 = ref('DeepSeek-R1 incentivizes reasoning in LLMs through reinforcement learning',
         'Daya Guo, Dejian Yang, Haowei Zhang, et al.', 2025, 'Nature 645:633–638',
         '10.1038/s41586-025-09422-z',
         'https://www.nature.com/articles/s41586-025-09422-z.pdf', MULTI)
air = ref('Deep learning modelling techniques: current progress, applications, advantages, and challenges',
          'Shams Forruque Ahmed, Md. Sakib Bin Alam, Maruf Hassan, et al.', 2023,
          'Artificial Intelligence Review 56:13521–13617', '10.1007/s10462-023-10466-8',
          'https://opus.lib.uts.edu.au/bitstream/10453/177428/2/s10462-023-10466-8.pdf', AI)
rl = ref('Deep Reinforcement Learning Versus Evolution Strategies: A Comparative Survey',
         'Amjad Yousef Majid, Serge Saaybi, Vincent François-Lavet, R. Venkatesha Prasad, Chris Verhoeven',
         2024, 'IEEE Transactions on Neural Networks and Learning Systems 35(9):11939–11957',
         '10.1109/TNNLS.2023.3264540',
         'https://pure.tudelft.nl/ws/portalfiles/portal/225312599/Deep_Reinforcement_Learning_Versus_Evolution_Strategies_A_Comparative_Survey.pdf', AI)
gru = ref('The forecasting of surface displacement for tunnel slopes utilizing the WD-IPSO-GRU model',
          'Guoqing Ma, Xiaopeng Zang, Shitong Chen, Momo Zhi, Xiaoming Huang', 2024,
          'Scientific Reports 14:20717', '10.1038/s41598-024-71742-3',
          'https://www.nature.com/articles/s41598-024-71742-3.pdf', MULTI)

def figure(src, caption, number, page, reference, scope, note, license_text=None):
    return {'src': 'assets/figures/' + src, 'caption': caption,
            'figureNumber': number, 'paperTitle': reference['title'],
            'sourceUrl': reference['url'], 'pdfUrl': reference['pdfUrl'], 'page': page,
            'license': license_text or 'CC BY 4.0：https://creativecommons.org/licenses/by/4.0/；截取原论文图，未重绘。第三方材料以原文图注为准。',
            'verified': True, 'jcr': reference['jcr'], 'scope': scope, 'note': note}

r1fig = figure('q1-deepseek-r1.png', 'DeepSeek-R1-Zero 与 DeepSeek-R1 的多阶段训练流程', 'Fig. 2', 3, r1, 'original',
               '取自 Nature 正式发表版，PDF 第 3 页（期刊第 635 页）。只裁去图外正文，图中模块和箭头保持原样。R1 的多阶段训练包含监督微调与强化学习，不等同于仅用 GRPO 的单一步骤。')
grpofig = figure('q1-grpo.png', '语言模型后训练中 PPO 与 GRPO 的结构对照', 'Extended Data Fig. 2', 10, r1, 'application',
                 '取自 Nature 论文的扩展数据图。下半部分说明 GRPO 的组内奖励比较，上半部分是语言模型后训练中的 PPO 配置；参考模型与奖励模型并非所有一般控制任务中的 PPO 都必须具有的模块。图中文字保留原样。')

deepseek = {
    'id': 'deepseek-r1', 'name': 'DeepSeek-R1', 'fullName': 'DeepSeek-R1 reasoning model',
    'category': 'rl', 'family': '语言模型后训练', 'year': 2025,
    'tags': ['推理模型', '强化学习', 'GRPO', '蒸馏'], 'level': '前沿',
    'summary': '以多阶段监督微调与强化学习，提高语言模型处理可验证推理任务的能力。',
    'overview': 'DeepSeek-R1 是基于预训练语言模型进行后训练的推理模型。Nature 论文先研究直接强化学习的 R1-Zero，再通过冷启动监督微调、推理强化学习、拒绝采样与通用数据微调、后续对齐训练构建 R1。两者训练流程不同，不能把 R1 概括为从头训练或完全没有监督数据。[1]',
    'mechanism': '基础模型先用少量冷启动长推理示例进行监督微调，再以可检查的任务反馈训练推理能力。生成的候选经过筛选后与非推理数据组成后续监督训练集，最后继续强化学习。GRPO 对同一问题的一组回答计算相对优势，避免为该阶段单独训练与策略同规模的价值网络；蒸馏则把所得推理样本用于训练较小模型。[1]',
    'architecture': [
        {'name': '预训练基础模型', 'description': '以 DeepSeek-V3 Base 提供语言与知识表示；R1 论文研究的是后训练流程。[1]'},
        {'name': '冷启动与推理强化学习', 'description': '用冷启动示例稳定输出风格，再围绕可验证任务反馈优化推理策略。[1]'},
        {'name': '拒绝采样与监督微调', 'description': '筛选模型生成的推理样本，与非推理数据一起用于监督微调。[1]'},
        {'name': '后续强化学习与蒸馏', 'description': '继续优化多类任务的行为，并把生成的推理样本迁移到较小模型。[1]'},
    ],
    'strengths': ['适合有自动验证器的数学与代码任务，奖励信号较容易检查。', '把推理后训练流程公开为可研究的多阶段方案。', '可通过蒸馏把大模型产生的推理样本用于较小模型。'],
    'limitations': ['长回答会增加推理耗时与计算开销，延长思考不保证每次正确。', '奖励设计与数据分布会影响所学行为，不能把可验证任务结果外推到所有场景。', '完整后训练和评估需要较多算力、可靠验证器及数据治理。'],
    'useCases': ['研究语言模型的强化学习后训练。', '对带测试用例的代码与数学问题进行候选生成。', '构建领域推理数据，并评估蒸馏后的小模型。'],
    'inputs': '文本提示、问题及后训练阶段的验证或偏好反馈',
    'outputs': '文本回答与生成的推理过程；不保证推理文字完整反映内部计算',
    'complexity': '高', 'dataNeed': '大量', 'related': ['grpo', 'ppo', 'gpt', 'dpo'],
    'capabilities': ['reinforcement-learning', 'generative-modeling', 'transfer-learning'],
    'paradigms': ['reinforcement-learning', 'transfer-learning'],
    'references': [{'id': 1, **r1}], 'figure': r1fig, 'figureNote': '',
}
write('research/new-q1-root.json', [deepseek])

patches = []
def patch(model, reference, overview='', mechanism='', fig=None):
    p = {'modelId': model, 'reference': reference, 'overviewAppend': overview, 'mechanismAppend': mechanism}
    if fig: p['figure'] = fig
    patches.append(p)

patch('grpo', r1,
      'Nature 正式论文进一步记录了 GRPO 在 DeepSeek-R1 推理后训练中的使用，作为原始算法文献之外的 Q1 期刊依据。[REF]',
      '该论文的方法部分与扩展数据图 2 对比了 PPO 的价值估计和 GRPO 的组内相对优势；图中是语言模型训练配置，不是所有强化学习任务的通用网络拓扑。[REF]', grpofig)
patch('ppo', r1,
      'PPO 也用于语言模型后训练；DeepSeek-R1 的 Nature 论文在扩展数据图 2 中将这类 PPO 配置与 GRPO 进行比较。[REF]',
      '图中的 PPO 分支同时使用策略、价值、参考与奖励模块，其中价值估计用于计算优势。参考和奖励模型属于所示语言模型应用配置，而非 PPO 定义要求的通用组件。[REF]', grpofig)
for model, num, page, src, caption, note in [
    ('mlp', 'Fig. 2', 7, 'q1-mlp-review.png', '浅层与深层全连接网络的示意对照', '综述图 2，图注追溯到 Oka et al. (2021)；展示全连接层的组合，不代表某个唯一的 MLP 配置。'),
    ('rnn', 'Fig. 8', 18, 'q1-rnn-review.png', '沿时间维展开的循环神经网络', '综述图 8，原图注注明 LeCun et al. (2015)。用于解释共享循环权重与时间展开，不是该综述首次提出 RNN。'),
    ('lstm', 'Fig. 9', 18, 'q1-lstm-review.png', '具有遗忘门、输入门和输出门的 LSTM 单元', '综述图 9，原图注注明 Jenkins et al. (2018)；只提取原图，没有重新绘制网络。'),
]:
    patch(model, air, '该结构也由 Artificial Intelligence Review 的深度学习综述整理，并给出了相应网络单元或层次示意。[REF]',
          '', figure(src, caption, num, page, air, 'review', note))
patch('gru', gru,
      '一项发表在 Scientific Reports 的隧道边坡位移研究采用了 GRU，并在基础概念部分给出标准 GRU 单元图；其完整 WD-IPSO-GRU 预测系统包含额外的分解与优化步骤。[REF]',
      '此处仅选取该应用论文图 1 中的 GRU 单元：重置门影响候选状态，更新门组合历史状态与候选状态；未把论文的外层优化流程当作 GRU 本身。[REF]',
      figure('q1-gru-application.png', '应用论文基础部分中的标准 GRU 单元', 'Fig. 1', 4, gru, 'application',
             'Scientific Reports 正式 PDF 第 4 页，图注为 GRU Core Structure。截取的是基础单元，未包含该文 WD、IPSO 等额外模块。'))
patch('a3c', rl,
      'TNNLS 综述在并行深度强化学习部分比较了 A3C 等架构，并说明各工作进程与全局网络之间的参数和梯度交换。[REF]',
      '', figure('q1-a3c-review.png', 'A3C 的并行工作进程、独立环境与全局网络', 'Fig. 4(b)', 7, rl, 'review',
                 '原论文 PDF 第 7 页包含机构封面，期刊印刷页为 11944。仅裁取图 4 的 (b) 面板，保留原有模块、箭头及面板标记。'))
patch('q-learning', rl, '这篇 Q1 综述在基础部分将 Q-learning 归为基于价值的离策略方法，并与 SARSA 的更新目标作对照。[REF]')
patch('sarsa', rl, '这篇 Q1 综述在基础部分给出 SARSA 的状态—动作价值更新，说明其下一步动作来自当前行为策略。[REF]')
patch('ddpg', rl, '该 Q1 综述将 DDPG 列为 actor–critic 方法，并讨论可使用 DDPG 作为学习器的分布式采样架构。[REF]')
write('research/q1-root-supplements.json', {'sources': {'deepseek-r1': r1, 'deep-learning-review': air, 'rl-review': rl, 'gru-application': gru}, 'patches': patches})
