# 强化学习栏目来源与图像核对记录

核对日期：2026-12-04。共 22 个条目，6 幅正式发表论文原图。本文档为维护说明，模型条目的介绍与机制中包含局部引用标记，优缺点及场景为编辑分析。

## 编排与边界

- PPO、DeepSeekMath/GRPO 标为预印本，没有虚构会议或期刊。
- DreamerV3 使用 Nature 2025 正式版本（不是只引用 2023 年预印本）。
- DPO 明确作为偏好优化方法，不称为交互式强化学习算法；优先回放明确为采样组件。
- SARSA 主解释使用 Sutton 与 Barto 第二版教材；另外列出 1994 年 Rummery 与 Niranjan 原始技术报告的作者发布记录。
- 复杂度、数据需求、优缺点、应用场景为定性选型概括，不能用于跨任务的定量排名。RL 数据需求指交互或轨迹数据。
- 没有核对到原图的条目保持 figure=null；未以示意图、AI 生图或无关性能曲线顶替。
- DQN、DreamerV3 已由正式 PDF 核对 Fig. 1 位于第 2 页；MuZero 的正式 PDF 未可访问，page 保持 null，直接链接出版方图页，避免臆造页码。

## 原图核对

| 条目 | 图 | 原图位置 | 本地图片 | 处理 |
| --- | --- | --- | --- | --- |
| DQN | Figure 1 | https://www.nature.com/articles/nature14236/figures/1 | assets/figures/rl-dqn.jpg | 出版方完整图片，未修改 |
| Dueling DQN | Figure 1 | https://proceedings.mlr.press/v48/wangf16.pdf#page=1 | assets/figures/rl-dueling.png | PDF 图区域裁取，未重绘 |
| Decision Transformer | Figure 1 | https://proceedings.nips.cc/paper/2021/file/7f489f642a0ddb10272b5c31057f0663-Paper.pdf#page=1 | assets/figures/rl-decision-transformer.png | PDF 图区域裁取，未重绘 |
| DPO | Figure 1 | https://papers.neurips.cc/paper_files/paper/2023/file/a85b405ed65c6477a4fe8302b5e06ce7-Paper-Conference.pdf#page=2 | assets/figures/rl-dpo.png | PDF 图区域裁取，未重绘 |
| MuZero | Figure 1 | https://www.nature.com/articles/s41586-020-03051-4/figures/1 | assets/figures/rl-muzero.png | 出版方完整图片，未修改 |
| DreamerV3 | Figure 1 | https://www.nature.com/articles/s41586-025-08744-2/figures/1 | assets/figures/rl-dreamerv3.png | 出版方完整图片，未修改 |

DreamerV3 的论文正文及图页确认采用 CC BY 4.0。其他图片保留原版权归属，没有声称公开可访问就等于开放许可。

## 文件处理记录

所有图片均已目视检查，确认完整无误裁。论文 PDF 和 HTML 下载件仅作临时核对，已移除，未随网站分发整篇文章。

## 文献目录

### Q-learning
- [1] Christopher J. C. H. Watkins; Peter Dayan. Q-learning. Machine Learning 8, 279–292, 1992（已发表）。https://www.gatsby.ucl.ac.uk/~dayan/papers/wd92.html

### SARSA
- [1] Richard S. Sutton; Andrew G. Barto. Reinforcement Learning: An Introduction, second edition, Chapter 6. MIT Press, 2018（专著）。https://mitpress.mit.edu/9780262039246/reinforcement-learning/
- [2] G. A. Rummery; M. Niranjan. On-line Q-learning using connectionist systems. Cambridge University Engineering Department, Technical Report CUED/F-INFENG/TR 166, 1994（技术报告）。https://groups.google.com/g/comp.ai.neural-nets/c/GtWN2rmxvME

### REINFORCE
- [1] Ronald J. Williams. Simple statistical gradient-following algorithms for connectionist reinforcement learning. Machine Learning 8, 229–256, 1992（已发表）。https://doi.org/10.1007/BF00992696

### DQN
- [1] Volodymyr Mnih et al.. Human-level control through deep reinforcement learning. Nature 518, 529–533, 2015（已发表）。https://doi.org/10.1038/nature14236

### Double DQN
- [1] Hado van Hasselt; Arthur Guez; David Silver. Deep Reinforcement Learning with Double Q-Learning. AAAI 2016, 2016（已发表）。https://doi.org/10.1609/aaai.v30i1.10295

### Dueling DQN
- [1] Ziyu Wang et al.. Dueling Network Architectures for Deep Reinforcement Learning. ICML 2016, PMLR 48, 2016（已发表）。https://proceedings.mlr.press/v48/wangf16.html

### Prioritized Replay
- [1] Tom Schaul; John Quan; Ioannis Antonoglou; David Silver. Prioritized Experience Replay. ICLR 2016, 2016（已发表）。https://arxiv.org/abs/1511.05952

### A3C
- [1] Volodymyr Mnih et al.. Asynchronous Methods for Deep Reinforcement Learning. ICML 2016, PMLR 48, 2016（已发表）。https://proceedings.mlr.press/v48/mniha16.html

### TRPO
- [1] John Schulman et al.. Trust Region Policy Optimization. ICML 2015, PMLR 37, 2015（已发表）。https://proceedings.mlr.press/v37/schulman15.html

### PPO
- [1] John Schulman; Filip Wolski; Prafulla Dhariwal; Alec Radford; Oleg Klimov. Proximal Policy Optimization Algorithms. arXiv:1707.06347, 2017（预印本）。https://arxiv.org/abs/1707.06347

### DDPG
- [1] Timothy P. Lillicrap et al.. Continuous control with deep reinforcement learning. ICLR 2016, 2016（已发表）。https://arxiv.org/abs/1509.02971

### TD3
- [1] Scott Fujimoto; Herke van Hoof; David Meger. Addressing Function Approximation Error in Actor-Critic Methods. ICML 2018, PMLR 80, 2018（已发表）。https://proceedings.mlr.press/v80/fujimoto18a.html

### SAC
- [1] Tuomas Haarnoja; Aurick Zhou; Pieter Abbeel; Sergey Levine. Soft Actor-Critic: Off-Policy Maximum Entropy Deep Reinforcement Learning with a Stochastic Actor. ICML 2018, PMLR 80, 2018（已发表）。https://proceedings.mlr.press/v80/haarnoja18b.html

### Rainbow
- [1] Matteo Hessel et al.. Rainbow: Combining Improvements in Deep Reinforcement Learning. AAAI 2018, 2018（已发表）。https://doi.org/10.1609/aaai.v32i1.11796

### AlphaZero
- [1] David Silver et al.. A general reinforcement learning algorithm that masters chess, shogi, and Go through self-play. Science 362, 1140–1144, 2018（已发表）。https://doi.org/10.1126/science.aar6404

### MuZero
- [1] Julian Schrittwieser et al.. Mastering Atari, Go, chess and shogi by planning with a learned model. Nature 588, 604–609, 2020（已发表）。https://doi.org/10.1038/s41586-020-03051-4

### DreamerV3
- [1] Danijar Hafner; Jurgis Pasukonis; Jimmy Ba; Timothy Lillicrap. Mastering diverse control tasks through world models. Nature 640, 647–653, 2025（已发表）。https://doi.org/10.1038/s41586-025-08744-2

### CQL
- [1] Aviral Kumar; Aurick Zhou; George Tucker; Sergey Levine. Conservative Q-Learning for Offline Reinforcement Learning. NeurIPS 2020, 2020（已发表）。https://proceedings.neurips.cc/paper/2020/hash/0d2b2061826a5df3221116a5085a6052-Abstract.html

### IQL
- [1] Ilya Kostrikov; Ashvin Nair; Sergey Levine. Offline Reinforcement Learning with Implicit Q-Learning. ICLR 2022, 2022（已发表）。https://openreview.net/forum?id=68n2s9ZJWF8

### Decision Transformer
- [1] Lili Chen et al.. Decision Transformer: Reinforcement Learning via Sequence Modeling. NeurIPS 2021, 2021（已发表）。https://proceedings.nips.cc/paper/2021/hash/7f489f642a0ddb10272b5c31057f0663-Abstract.html

### DPO
- [1] Rafael Rafailov et al.. Direct Preference Optimization: Your Language Model is Secretly a Reward Model. NeurIPS 2023, 2023（已发表）。https://proceedings.nips.cc/paper_files/paper/2023/hash/a85b405ed65c6477a4fe8302b5e06ce7-Abstract-Conference.html

### GRPO
- [1] Zhihong Shao et al.. DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models. arXiv:2402.03300, 2024（预印本）。https://arxiv.org/abs/2402.03300

