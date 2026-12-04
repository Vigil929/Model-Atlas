# Q1 视觉模型资料与原图核验

## 交付内容

- `new-q1-vision.json`：10 个新的模型条目，沿用站点的完整模型 schema。介绍与机制包含 `[1]` 引用；优点、局限与场景为编辑总结。
- `q1-cnn-review-figures.json`：5 个已有 CNN 家族条目的期刊综述补图，可独立并入其 references / figure。
- `q1-vision-extraction-manifest.json`：每张 PNG 的源文件 URL、原图编号、PDF 页码或原图像素裁剪框，以及 SHA256。
- `dist/assets/figures/q1-*.png`：本批新增 14 张图片，均为论文已有内容的直接裁取或出版社原图下载。没有生成图，没有重绘图。

## 分区口径

所有 `jcr.year` 均为 2024 JIF 数据年，`releaseYear` 为 2025。来源为 Matej Bel University 图书馆托管的 Clarivate 原始 JCR 分类导出，首页标注数据更新于 2025-06-18。使用的是明确的 **JIF Quartile** 列。导出中的另一个 Rank 列为 AIS 排名，本批没有把它当成 JIF 排名。

| 期刊 | 核验类别 | 导出 URL |
| --- | --- | --- |
| IEEE TPAMI | COMPUTER SCIENCE, ARTIFICIAL INTELLIGENCE | https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6175&cmsDataID=0 |
| IEEE TMI | COMPUTER SCIENCE, INTERDISCIPLINARY APPLICATIONS | https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6179&cmsDataID=0 |
| Nature Methods | BIOCHEMICAL RESEARCH METHODS | https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6169&cmsDataID=0 |
| Nature Communications | MULTIDISCIPLINARY SCIENCES | https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6245&cmsDataID=0 |
| Journal of Big Data | COMPUTER SCIENCE, THEORY & METHODS | https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6181&cmsDataID=0 |

这些分区是统一年份的期刊属性，不声明这些论文在其最初发表当年的分区。会议不使用 JCR 分区。

## 新模型与原图

| id | 正式 DOI | 取图位置 | 校核说明 |
| --- | --- | --- | --- |
| hrnet | 10.1109/TPAMI.2020.2983686 | Fig. 2，作者公开已接受期刊稿 PDF p3 | 稿件首页有正式 DOI；图仅展示主体，不包含输入 stem。 |
| mask-rcnn | 10.1109/TPAMI.2018.2844175 | 暂空 | TPAMI 正式文章元数据已核验。可访问 arXiv 图尚未与期刊图完成逐图核对，不用预印本图冒充 Q1 图。 |
| deeplab | 10.1109/TPAMI.2017.2699184 | Fig. 1，作者公开 TPAMI 期刊稿 PDF p3 | 空洞卷积、双线性插值与 CRF 流程，不能标成 DeepLabv3+；图内没有展开 ASPP。 |
| unet-plus-plus | 10.1109/TMI.2019.2959609 | Fig. 1，正式期刊排版 PDF p2 / 印刷 p1857 | 完整 a–g，g 为 UNet++。 |
| nnunet | 10.1038/s41592-020-01008-z | 出版社 Fig. 2 上半部 | 精确保留上部配置流程，省略下方参数表；公开图页未提供可核对 PDF 页码，page=null。 |
| medsam | 10.1038/s41467-024-44824-z | Fig. 2b，正式 PDF p3 | 图为 MedSAM 架构。若用于原始 SAM 条目，须写成领域适配变体。 |
| cellpose | 10.1038/s41592-020-01018-x | 出版社 Fig. 1，完整 a–f | 流场目标、网络和掩膜恢复；未核验 PDF 页码，page=null。 |
| cellpose2 | 10.1038/s41592-022-01663-4 | Fig. 4a，正式 PDF p5 / 印刷 p1638 | 预训练初始化、人工纠正与重新训练的工作流。 |
| cellpose3 | 10.1038/s41592-025-02595-5 | 出版社 Fig. 1，与正式 PDF p2 核对 | 保留完整图，e 面板是复原网络训练流程。 |
| microsam | 10.1038/s41592-024-02580-4 | Fig. 1a，正式 PDF p2 / 印刷 p580 | μSAM 的自动/交互分割和适配工作流，不把工作流称为逐层网络结构。 |

`scope: original` 指图片属于当前条目的原始论文：例如 MedSAM 图对 MedSAM 是 original，对 SAM 则是 variant。当前 JSON 已明确每张图的语义范围。`year` 暂采用所引用的正式期刊卷期年份，并附 `yearNote`，不将其说成最早提出年份。

## 综述补图

论文：Alzubaidi et al., *Review of deep learning: concepts, CNN architectures, challenges, applications, future directions*, Journal of Big Data 8,53 (2021)，DOI 10.1186/s40537-021-00444-8。

| 现有模型 | 图号 | PDF 页码 | 图的范围 |
| --- | --- | --- | --- |
| cnn | Fig. 7 | 14 | 通用图像分类 CNN 示例 |
| alexnet | Fig. 15 | 28 | AlexNet 架构概括 |
| vgg | Fig. 18 | 31 | VGG 简化概览，重复块使用省略号 |
| resnet | Fig. 20 | 33 | 残差块，不是完整 ResNet-50 |
| densenet | Fig. 22 | 35 | 密集连接块，保留 adopted from [112] 原始信用标注 |

全部标 `scope: review`。DenseNet 图的 [112] 在 PDF p67 明确指 Huang et al., CVPR 2017, pp.4700–4708。因此只是该图被 Q1 期刊综述刊载，不能据此把原始会议论文改称为 Q1。

综述虽然讨论 MobileNet，但没有相应可直接使用的 MobileNet 流程图，本批没有强行配图。Xception 图不等同于 MobileNet 架构。

## 版权与开放许可记录

MedSAM、Cellpose 2.0、Cellpose3、μSAM 及 JBD 综述均明确 CC BY 4.0，已在 JSON 中保留许可链接、署名来源和裁剪说明。DenseNet 转载图单独保留第三方来源说明。

HRNet、DeepLab、UNet++ 的作者公开稿保留 IEEE 版权声明，不标 CC BY。nnU-Net 与初代 Cellpose 的出版社公开图片不意味着文章为 CC BY；JSON 对此明确记录，没有发明开放许可。

## 分类边界

- Cellpose 2.0 可归入少标注学习与迁移学习；它不是任务式元学习，不虚构 N-way K-shot 保证。
- MedSAM / μSAM 是清晰的 SAM 领域迁移案例。
- Cellpose3 使用人工退化增强训练复原器，但其输出任务是图像复原与分割；未把它当成通用合成数据模型。
- 在新图像上无需重新训练，不自动等同于语义类别意义的零样本学习，因此没有给这些显微分割模型机械添加 `zero-shot`。

## 校验

已核验 10 个模型 id 唯一、所有 related 指向已有或本批新条目、介绍与机制均有引用、14 张 PNG 均可解码且哈希一致。图片已在接触表中逐一检查，主图符号和原始来源标注没有被截断。仅 nnU-Net 和初代 Cellpose 的 `page` 为 null，Mask R-CNN 的 `figure` 为 null。
