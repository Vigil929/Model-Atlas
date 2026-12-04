# 深度学习目录：来源与原图核验

核验日期：2026-12-04。目录包含 40 个架构或方法条目；这是核心模型整理，不是全部现有模型或 2026 全量新论文清单。

年份以所引用代表论文的正式发表年份为主；历史通用概念不据此声称首次发明。MobileNet V1、TCN、Reptile、GPT 初代报告明确标为预印本/技术报告。MAML、Reptile 和 PINN 在正文明确为方法或框架。

复杂度和数据需求为选型用的相对总结，不是普适量化结论。PINN 的“少量”指可用观测量，训练还需大量方程配点；预训练模型微调的数据需求与从头训练不同。

## 文献

### MLP
- [1] David E. Rumelhart, Geoffrey E. Hinton, Ronald J. Williams. Learning representations by back-propagating errors. Nature, 1986. 已发表. https://doi.org/10.1038/323533a0
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### CNN / LeNet
- [1] Yann LeCun, Léon Bottou, Yoshua Bengio, Patrick Haffner. Gradient-Based Learning Applied to Document Recognition. Proceedings of the IEEE, 1998. 已发表. https://bottou.org/papers/lecun-98h
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### AlexNet
- [1] Alex Krizhevsky, Ilya Sutskever, Geoffrey E. Hinton. ImageNet Classification with Deep Convolutional Neural Networks. NeurIPS, 2012. 已发表. https://proceedings.neurips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### VGG
- [1] Karen Simonyan, Andrew Zisserman. Very Deep Convolutional Networks for Large-Scale Image Recognition. ICLR, 2015. 已发表. https://arxiv.org/abs/1409.1556
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### ResNet
- [1] Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun. Deep Residual Learning for Image Recognition. CVPR, 2016. 已发表. https://openaccess.thecvf.com/content_cvpr_2016/html/He_Deep_Residual_Learning_CVPR_2016_paper.html
- 原图：Figure 2，所链接 PDF 第 2 页。文件：`assets/figures/dl-resnet.png`。
- 处理：PyMuPDF 按原始页面坐标 [82, 74, 251, 154] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`1e0651b6810ecba34a3dbc5b5b0209226f889004607c1f203540a48d64e5a93a`。
- PDF：https://arxiv.org/pdf/1512.03385

### DenseNet
- [1] Gao Huang, Zhuang Liu, Laurens van der Maaten, Kilian Q. Weinberger. Densely Connected Convolutional Networks. CVPR, 2017. 已发表. https://arxiv.org/abs/1608.06993
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### EfficientNet
- [1] Mingxing Tan, Quoc V. Le. EfficientNet: Rethinking Model Scaling for Convolutional Neural Networks. ICML, 2019. 已发表. https://proceedings.mlr.press/v97/tan19a.html
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### MobileNet
- [1] Andrew G. Howard et al.. MobileNets: Efficient Convolutional Neural Networks for Mobile Vision Applications. arXiv 技术报告, 2017. 预印本. https://arxiv.org/abs/1704.04861
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### U-Net
- [1] Olaf Ronneberger, Philipp Fischer, Thomas Brox. U-Net: Convolutional Networks for Biomedical Image Segmentation. MICCAI, 2015. 已发表. https://arxiv.org/abs/1505.04597
- 原图：Fig. 1，所链接 PDF 第 2 页。文件：`assets/figures/dl-unet.png`。
- 处理：PyMuPDF 按原始页面坐标 [136, 111, 480, 342] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`a3172b2124f38e260dc2c7ed968d87c31bc94dbc19a42a7ab3dcbd7534319c44`。
- PDF：https://arxiv.org/pdf/1505.04597

### RNN
- [1] Jeffrey L. Elman. Finding Structure in Time. Cognitive Science, 1990. 已发表. https://doi.org/10.1207/s15516709cog1402_1
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### LSTM
- [1] Sepp Hochreiter, Jürgen Schmidhuber. Long Short-Term Memory. Neural Computation, 1997. 已发表. https://doi.org/10.1162/neco.1997.9.8.1735
- [2] Felix A. Gers, Jürgen Schmidhuber, Fred Cummins. Learning to Forget: Continual Prediction with LSTM. Neural Computation, 2000. 已发表. https://doi.org/10.1162/089976600300015015
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### GRU
- [1] Kyunghyun Cho et al.. Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation. EMNLP, 2014. 已发表. https://aclanthology.org/D14-1179/
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### TCN
- [1] Shaojie Bai, J. Zico Kolter, Vladlen Koltun. An Empirical Evaluation of Generic Convolutional and Recurrent Networks for Sequence Modeling. arXiv 技术报告, 2018. 预印本. https://arxiv.org/abs/1803.01271
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### Transformer
- [1] Ashish Vaswani et al.. Attention Is All You Need. NeurIPS, 2017. 已发表. https://proceedings.neurips.cc/paper_files/paper/2017/hash/3f5ee243547dee91fbd053c1c4a845aa-Abstract.html
- 原图：Figure 1，所链接 PDF 第 3 页。文件：`assets/figures/dl-transformer.png`。
- 处理：PyMuPDF 按原始页面坐标 [184, 66, 455, 399] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`bdfaa68d8984f0dc02beaca527b76f207d99b666d31d1da728ee0728182df697`。
- PDF：https://arxiv.org/pdf/1706.03762

### BERT
- [1] Jacob Devlin, Ming-Wei Chang, Kenton Lee, Kristina Toutanova. BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding. NAACL-HLT, 2019. 已发表. https://aclanthology.org/N19-1423/
- 原图：Figure 1，所链接 PDF 第 3 页。文件：`assets/figures/dl-bert.png`。
- 处理：PyMuPDF 按原始页面坐标 [72, 60, 528, 246] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`5692a5514787a8c6727b4ff3b726a3385798bc68e12138d1d4af83947e2acf6e`。
- PDF：https://arxiv.org/pdf/1810.04805

### GPT / Decoder-only
- [1] Alec Radford, Karthik Narasimhan, Tim Salimans, Ilya Sutskever. Improving Language Understanding by Generative Pre-Training. OpenAI 技术报告, 2018. 预印本. https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf
- [2] Tom B. Brown et al.. Language Models are Few-Shot Learners. NeurIPS, 2020. 已发表. https://arxiv.org/abs/2005.14165
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### ViT
- [1] Alexey Dosovitskiy et al.. An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale. ICLR, 2021. 已发表. https://arxiv.org/abs/2010.11929
- 原图：Figure 1，所链接 PDF 第 3 页。文件：`assets/figures/dl-vit.png`。
- 处理：PyMuPDF 按原始页面坐标 [140, 78, 478, 251] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`8ce7b83971a14508ca711a27c875c9b6914c4f6767cf3150fb1ca6c07aa056d6`。
- PDF：https://arxiv.org/pdf/2010.11929

### Swin Transformer
- [1] Ze Liu et al.. Swin Transformer: Hierarchical Vision Transformer using Shifted Windows. ICCV, 2021. 已发表. https://arxiv.org/abs/2103.14030
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### GCN
- [1] Thomas N. Kipf, Max Welling. Semi-Supervised Classification with Graph Convolutional Networks. ICLR, 2017. 已发表. https://arxiv.org/abs/1609.02907
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### GAT
- [1] Petar Veličković et al.. Graph Attention Networks. ICLR, 2018. 已发表. https://arxiv.org/abs/1710.10903
- 原图：Figure 1，所链接 PDF 第 4 页。文件：`assets/figures/dl-gat.png`。
- 处理：PyMuPDF 按原始页面坐标 [106, 77, 505, 271] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`a7d811a44e1c65bf27da3a01859f23a8edbe33b8f96114b4b5066aedb078f284`。
- PDF：https://arxiv.org/pdf/1710.10903

### Autoencoder
- [1] Geoffrey E. Hinton, Ruslan R. Salakhutdinov. Reducing the Dimensionality of Data with Neural Networks. Science, 2006. 已发表. https://doi.org/10.1126/science.1127647
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### VAE
- [1] Diederik P. Kingma, Max Welling. Auto-Encoding Variational Bayes. ICLR, 2014. 已发表. https://arxiv.org/abs/1312.6114
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### GAN
- [1] Ian J. Goodfellow et al.. Generative Adversarial Nets. NeurIPS, 2014. 已发表. https://arxiv.org/abs/1406.2661
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### DDPM
- [1] Jonathan Ho, Ajay Jain, Pieter Abbeel. Denoising Diffusion Probabilistic Models. NeurIPS, 2020. 已发表. https://proceedings.neurips.cc/paper/2020/hash/4c5bcfec8584af0d967f1ab10179ca4b-Abstract.html
- 原图：Figure 2，所链接 PDF 第 2 页。文件：`assets/figures/dl-ddpm.png`。
- 处理：PyMuPDF 按原始页面坐标 [153, 68, 458, 119] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`aee5e07a802e8dfd2a386374c94fd61d1d056cb7e1e0fec4f28e8120ff5d8505`。
- PDF：https://arxiv.org/pdf/2006.11239

### Latent Diffusion
- [1] Robin Rombach, Andreas Blattmann, Dominik Lorenz, Patrick Esser, Björn Ommer. High-Resolution Image Synthesis with Latent Diffusion Models. CVPR, 2022. 已发表. https://arxiv.org/abs/2112.10752
- 原图：Figure 3，所链接 PDF 第 4 页。文件：`assets/figures/dl-latent-diffusion.png`。
- 处理：PyMuPDF 按原始页面坐标 [308, 72, 549, 193] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`46ede043a8dc07ca1f0f445620523fe1ad8b2436bd83856a3835612a47e9f79e`。
- PDF：https://arxiv.org/pdf/2112.10752

### Mamba
- [1] Albert Gu, Tri Dao. Mamba: Linear-Time Sequence Modeling with Selective State Spaces. COLM, 2024. 已发表. https://proceedings.colm.cc/paper_files/paper/2024/hash/12564fe3900e4e2cefb52d4b4ad40625-Abstract-Conference.html
- 原图：Figure 3，所链接 PDF 第 8 页。文件：`assets/figures/dl-mamba.png`。
- 处理：PyMuPDF 按原始页面坐标 [95, 67, 545, 248] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`adf70ed1803c85b1899dec3e21f3af0b124411439e8654b840ea65f7b9f52b2e`。
- PDF：https://arxiv.org/pdf/2312.00752

### Mamba-2
- [1] Tri Dao, Albert Gu. Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality. ICML, 2024. 已发表. https://proceedings.mlr.press/v235/dao24a.html
- 原图：Figure 6，所链接 PDF 第 23 页。文件：`assets/figures/dl-mamba2.png`。
- 处理：PyMuPDF 按原始页面坐标 [119, 68, 516, 275] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`6fe16414fa471a5ab150cddcba5840d3a94e347e96992c50c12c1fb8b919479f`。
- PDF：https://arxiv.org/pdf/2405.21060

### FNO
- [1] Zongyi Li et al.. Fourier Neural Operator for Parametric Partial Differential Equations. ICLR, 2021. 已发表. https://openreview.net/forum?id=c8P9NQVtmnO
- 原图：Figure 2，所链接 PDF 第 4 页。文件：`assets/figures/dl-fno.png`。
- 处理：PyMuPDF 按原始页面坐标 [107, 78, 508, 232] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`6cd2645d4a50d1a61a261529b33747c674d78851bdbe6993b0961f81a17dc6f2`。
- PDF：https://arxiv.org/pdf/2010.08895

### DeepONet
- [1] Lu Lu, Pengzhan Jin, Guofei Pang, Zhongqiang Zhang, George Em Karniadakis. Learning nonlinear operators via DeepONet based on the universal approximation theorem of operators. Nature Machine Intelligence, 2021. 已发表. https://www.nature.com/articles/s42256-021-00302-5
- 原图：Figure 1，所链接 PDF 第 2 页。文件：`assets/figures/dl-deeponet.png`。
- 处理：PyMuPDF 按原始页面坐标 [72, 291, 540, 597] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`4b0bea3d69cbcb044b4e6b754de87ad3dc6efe7e5f2606cb090bca0e00bbad4a`。
- PDF：https://arxiv.org/pdf/1910.03193

### PINN
- [1] Maziar Raissi, Paris Perdikaris, George Em Karniadakis. Physics-informed neural networks: A deep learning framework for solving forward and inverse problems involving nonlinear partial differential equations. Journal of Computational Physics, 2019. 已发表. https://doi.org/10.1016/j.jcp.2018.10.045
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### MAML
- [1] Chelsea Finn, Pieter Abbeel, Sergey Levine. Model-Agnostic Meta-Learning for Fast Adaptation of Deep Networks. ICML, 2017. 已发表. https://proceedings.mlr.press/v70/finn17a.html
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### Reptile
- [1] Alex Nichol, Joshua Achiam, John Schulman. On First-Order Meta-Learning Algorithms. arXiv 技术报告, 2018. 预印本. https://arxiv.org/abs/1803.02999
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### CLIP
- [1] Alec Radford et al.. Learning Transferable Visual Models From Natural Language Supervision. ICML, 2021. 已发表. https://proceedings.mlr.press/v139/radford21a.html
- 原图：Figure 1，所链接 PDF 第 2 页。文件：`assets/figures/dl-clip.png`。
- 处理：PyMuPDF 按原始页面坐标 [55, 65, 544, 245] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`6478b6e571a7d6fcd846d8ef77bfd60c285f1986abb8f475eedc43de403074f5`。
- PDF：https://arxiv.org/pdf/2103.00020

### YOLOv1
- [1] Joseph Redmon, Santosh Divvala, Ross Girshick, Ali Farhadi. You Only Look Once: Unified, Real-Time Object Detection. CVPR, 2016. 已发表. https://openaccess.thecvf.com/content_cvpr_2016/html/Redmon_You_Only_Look_CVPR_2016_paper.html
- 原图：Figure 3，所链接 PDF 第 3 页。文件：`assets/figures/dl-yolo.png`。
- 处理：PyMuPDF 按原始页面坐标 [97, 65, 498, 236] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`54bcd2dd05dc618849e8a94d8b88fe3eeb37f80e96e200600d38f1f733931678`。
- PDF：https://arxiv.org/pdf/1506.02640

### SAM
- [1] Alexander Kirillov et al.. Segment Anything. ICCV, 2023. 已发表. https://openaccess.thecvf.com/content/ICCV2023/html/Kirillov_Segment_Anything_ICCV_2023_paper.html
- 原图：Figure 1，所链接 PDF 第 1 页。文件：`assets/figures/dl-sam.png`。
- 处理：PyMuPDF 按原始页面坐标 [50, 194, 546, 318] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`c6ca524e47200c3e542587ca76ac1dbc89cc67340f948c819250d16fdbd90cfb`。
- PDF：https://arxiv.org/pdf/2304.02643

### DiT
- [1] William Peebles, Saining Xie. Scalable Diffusion Models with Transformers. ICCV, 2023. 已发表. https://openaccess.thecvf.com/content/ICCV2023/html/Peebles_Scalable_Diffusion_Models_with_Transformers_ICCV_2023_paper.html
- 原图：Figure 3，所链接 PDF 第 3 页。文件：`assets/figures/dl-dit.png`。
- 处理：PyMuPDF 按原始页面坐标 [49, 67, 546, 279] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`5fbb0ec35e3ae76826240171ca63ed4c27de6cb43180367453019e9d28a8b076`。
- PDF：https://arxiv.org/pdf/2212.09748

### GraphSAGE
- [1] William L. Hamilton, Rex Ying, Jure Leskovec. Inductive Representation Learning on Large Graphs. NeurIPS, 2017. 已发表. https://arxiv.org/abs/1706.02216
- 原图：Figure 1，所链接 PDF 第 2 页。文件：`assets/figures/dl-graphsage.png`。
- 处理：PyMuPDF 按原始页面坐标 [110, 48, 507, 190] 裁取，3 倍渲染；只去掉周边正文与页边，无重绘、无结构修改。
- 下载 PDF SHA-256：`e1f354eb12011cde24af1eb500d72463fc971b09d26b55688c7f918a86e31ce8`。
- PDF：https://arxiv.org/pdf/1706.02216

### KAN
- [1] Ziming Liu et al.. KAN: Kolmogorov-Arnold Networks. ICLR, 2025. 已发表. https://arxiv.org/abs/2404.19756
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### MoE（稀疏专家）
- [1] Noam Shazeer et al.. Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer. ICLR, 2017. 已发表. https://arxiv.org/abs/1701.06538
- [2] DeepSeek-AI et al.. DeepSeek-V3 Technical Report. arXiv 技术报告, 2024. 预印本. https://arxiv.org/abs/2412.19437
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

### DINOv2
- [1] Maxime Oquab et al.. DINOv2: Learning Robust Visual Features without Supervision. Transactions on Machine Learning Research, 2024. 已发表. https://openreview.net/forum?id=a68SUt6zFt
- 未收录经过本次核验的原论文结构图；前端应保留明确提示并链接原文，不生成替代示意图。

