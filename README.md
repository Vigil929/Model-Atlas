# Model Atlas · 模型知识库

一个采用 iOS 风格的中文模型知识库，用来阅读、搜索和比较机器学习、深度学习与强化学习中的重点模型。首次整理日期：2026 年 12 月 4 日。

## 在线访问

- 网站：<https://Vigil929.github.io/Model-Atlas/>
- 源码：<https://github.com/Vigil929/Model-Atlas>

网站由 GitHub Actions 自动部署到 GitHub Pages。

## 页面与功能

- 可展开的知识导图：模型家族、学习范式、任务能力三个视角；点击分支进入分类主页。
- 19 个可交叉的能力分类，包含计算机视觉、分类、检测、分割、数据增强、小样本、零样本、元学习、迁移学习、自监督、生成建模、时序、表格、科学机器学习、强化学习、多模态、图学习、异常检测和聚类降维。
- 三类模型导航、模型家族筛选、全文关键词搜索、年份排序和列表/卡片视图；支持 Q1 期刊来源及 Q1 论文图筛选。
- 独立模型详情页：介绍、工作机制、内部步骤、真实论文结构图、优缺点、适用场景、输入输出及参考文献。
- 文内引用可跳转到具体文献；结构图支持放大并链接到原始论文对应 PDF 页。
- 本地收藏、最多 4 个模型的并排对比、六条学习路径和可检索论文索引；新增计算机视觉、元学习与迁移路径。
- [具身智能学习路径](https://Vigil929.github.io/Model-Atlas/#embodied) 包含九课、浏览器掩膜练习、CPU 练习笔记本及本地学习进度。课程从图像数组与验证集出发，覆盖相机标定、机器人闭环、4D 跟踪、动作条件世界模型与研究选题。
- 每个模型详情均有「模型实验室」按钮。`#lab?model=resnet` 等地址载入对应的可编辑教学结构，各模型独立保存草稿。神经网络模板能推导形状、查看相对基线的参数变化并导出 PyTorch；工作机制编辑器支持替换、插入及自定义模块，并导出结构方案。具有对应实现的经典算法可按当前模块设置导出 Python。
- 在实验室展开复合模块，可查看残差分支、注意力、递归门与跳接，并按模块调整子层参数。工作机制编辑器支持保存多级子模块。
- Transformer 将编码器自注意力、解码器因果自注意力和交叉注意力分别列为积木。每处可切换 MHA、GQA、MQA，自注意力还可选一维滑动窗口。ViT 使用同一组注意力积木。替换后会更新 Q/K/V 头数、参数量和可下载的 PyTorch 实现。
- 所有模型实验室均可按位置浏览、搜索及替换模块。网络编辑器试算候选层及下游的形状，区分可连接、需配套和不兼容。工作机制编辑器按步骤的主要输入输出判断，显示需要的辅助输入，支持导出结构方案。在已有 scikit-learn 模板前插入标准化、区间缩放或 PCA，还可以直接导出相应的 Pipeline。
- [从代码生成模块](https://Vigil929.github.io/Model-Atlas/#lab?view=code) 在浏览器内通过 Python 语法树读取模块声明与前向调用。可切换模型入口、展开子类、查看数据流和行号，并编辑字面参数后下载源码。可等价映射的 PyTorch 顺序结构还能转入独立的积木草稿。动态路径标在图中，粘贴的 Python 源码只保留在当前页面会话内。
- 文献与图片的 JCR 标签可展开查看 JIF 数据年、发布年、学科与核验链接。
- 浅色/深色主题、手机导航及键盘快捷搜索（Ctrl / Cmd + K）。

模型目录不是对所有已发表模型的穷尽清单。年份通常对应原始工作，正式发表状态与后续版本在各条目中说明。优缺点与应用场景为编辑总结，不是跨数据集的统一性能排名。

## 本地运行

网页无需安装依赖，也没有编译步骤。需要通过 HTTP 服务运行，不能直接双击 HTML 后使用 `file://` 读取 JSON。

```bash
python -m http.server 8080 --directory dist
```

在浏览器访问 `http://localhost:8080`。

验证内容完整性：

```bash
node scripts/validate.mjs
node --check dist/app.js
node --check dist/taxonomy.js
```

## 部署到 GitHub Pages

1. 将项目完整推送到目标 GitHub 仓库的 `main` 分支。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 在 Actions 中运行 **Deploy Model Atlas to GitHub Pages**，后续对 `main` 的推送会自动更新。
4. 打开工作流返回的 `page_url`。用户站通常是 `https://用户名.github.io/`，项目站通常是 `https://用户名.github.io/仓库名/`。

工作流只发布 `dist`。所有网站资源采用相对路径，模型详情使用哈希路由，适配仓库子路径。

部署配置参考 [GitHub 官方说明](https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically)。仓库默认分支若不是 `main`，请修改工作流的 `on.push.branches`。

## 项目结构

| 路径 | 作用 |
| --- | --- |
| `dist/index.html` | 页面外壳、导航、弹窗 |
| `dist/styles.css` | iOS 风格、响应式与深色主题 |
| `dist/app.js` | 搜索、路由、筛选、收藏与模型对比 |
| `dist/taxonomy.js` | 可交叉的能力分类、范式与 Q1 判断 |
| `dist/taxonomy.css` | 导图、分类页和分区来源界面 |
| `dist/data/ml.json` | 机器学习条目 |
| `dist/data/dl.json` | 深度学习条目 |
| `dist/data/rl.json` | 强化学习条目 |
| `dist/data/topics.json` | 能力分类、相关模型与分类依据 |
| `dist/data/journals.json` | 已核验期刊与 JCR 证据登记 |
| `dist/assets/figures/` | 原论文图像，详情页附来源 |
| `research/` | 各栏目来源核验说明 |
| `scripts/validate.mjs` | 引用、条目和图像元数据检查 |
| `.github/workflows/pages.yml` | GitHub Pages 自动部署 |

## 增补一个模型

在对应 JSON 数组中新增条目，并填写：

- `id`：唯一、小写连字符标识，决定详情页地址，如 `#model/transformer`。
- `name`、`fullName`、`category`、`family`、`year`、`tags`、`level`：模型基本信息。
- `summary`：一句话描述。
- `overview`、`mechanism`：基于原文撰写，使用 `[1]` 等引用编号。
- `architecture`：若干 `{name, description}` 文字步骤，不伪装为原论文流程图。
- `strengths`、`limitations`、`useCases`：各至少三条具体总结。
- `inputs`、`outputs`、`complexity`、`dataNeed`：输入输出及定性需求。
- `references`：编号、标题、作者、年份、期刊/会议、URL、PDF URL 和发表状态。
- `related`：本站其他模型的 ID。
- `capabilities`、`paradigms`：`topics.json` 中存在的分类 ID；一个模型可属于多个分类。
- 新增 Q1 条目使用 `collection: "q1-verified"`，并至少提供一个已核验 Q1 期刊来源。

### JCR 来源标准

本次核验采用 **2024 年 JIF 数据 / 2025 年发布版**的公开证据。每条记录给出具体学科和来源，不能理解为论文发表当年的分区，也不声称是 2026 年最新版。采用 **JIF Quartile**，不混用 JCI 或 Article Influence Score 的分区和排名。

Q1 来源的 `jcr` 对象包含 `quartile: "Q1"`、`year`、`releaseYear`、`category`、`sourceUrl`、`sourceLabel` 与 `verified: true`。分区以期刊为单位；会议论文、预印本、专著不能套用 JCR 标签。

新模型、分类依据和展示图片采用已核验 Q1 来源。已有经典模型仍保留原始文献的真实发表类型；尚未补齐 Q1 支持的条目明确标为待核验，不进入 Q1 筛选。类别综述只支持分类介绍，不自动给该分类下每个模型授予 Q1 标签。

主要证据由机构公开托管的 Clarivate 原始导出提供，例如 [人工智能学科](https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6175&cmsDataID=0)、[多学科科学](https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6245&cmsDataID=0)、[生化研究方法](https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6169&cmsDataID=0)和[计算机理论与方法](https://kniznica.umb.sk/app/cmsSiteBoxAttachment.php?ID=6181&cmsDataID=0)。完整登记见 `dist/data/journals.json`。

### 论文图规则

`figure` 只接受已核验 Q1 期刊论文中的真实图，不得加入生成图片、自绘结构图或出处不明的博客图。允许使用解释该模型的 Q1 综述或应用论文图片，但必须说明图的适用范围。

图像记录需要：`src`、`caption`、`figureNumber`、`paperTitle`、`sourceUrl`、`pdfUrl`、`page`、`license`、`verified: true` 和完整 `jcr`。`scope` 使用 `original`、`review`、`application` 或 `variant`，`note` 说明哪些模块属于基础模型、哪些属于所引论文的扩展。

`page` 使用 PDF 文件从 1 开始的页序号，便于 `#page=` 跳转；与期刊印刷页码不同时在图注写清。如果只核验到出版社图页，`page` 设为 `null`，不编造 PDF 页码。裁剪图片需保留结构与箭头，记录所选面板。

若暂无合适原图，将 `figure` 设为 `null`，在 `figureNote` 解释，并保留可查阅的原论文链接。不要为凑齐图片而把无关的性能曲线当成架构图。

旧版非 Q1 图的溯源记录可保留在 `originalFigureSource` 中，界面不会展示此字段。作者接收稿与出版社正式排版版需明确区分；仅找到早期预印本图片，不能直接称为 Q1 正式期刊图。

原论文及第三方图像的权利归对应权利人。图注记录核实到的许可；没有确认开放许可时不宣称可自由再授权。应用代码、编辑文字与第三方材料应分别管理许可。

## 数据与隐私

网站不需要账号或后端。收藏、对比列表与主题偏好通过当前浏览器的 localStorage 保存，不跨设备同步。模型数据和已收录图片随静态站点发布；外部链接在用户点击后打开原始文献。

## 验证边界

脚本检查条目结构、引用编号、原图元数据、资源存在性和关联 ID。它不能自动判定学术结论是否正确，也不能保证外部出版商链接将来始终可用。来源核对记录保存在 `research/`，后续更新时应重新查阅原文。
