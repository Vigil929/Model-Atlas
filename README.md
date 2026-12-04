# Model Atlas · 模型知识库

一个采用 iOS 风格的中文模型知识库，用来阅读、搜索和比较机器学习、深度学习与强化学习中的重点模型。首次整理日期：2026 年 12 月 4 日。

## 在线访问

- 网站：<https://Vigil929.github.io/Model-Atlas/>
- 源码：<https://github.com/Vigil929/Model-Atlas>

GitHub Pages 地址在首次部署成功后生效。

## 页面与功能

- 三类模型导航、模型家族筛选、全文关键词搜索、年份排序和列表/卡片视图。
- 独立模型详情页：介绍、工作机制、内部步骤、真实论文结构图、优缺点、适用场景、输入输出及参考文献。
- 文内引用可跳转到具体文献；结构图支持放大并链接到原始论文对应 PDF 页。
- 本地收藏、最多 4 个模型的并排对比、四条学习路径和可检索论文索引。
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
| `dist/data/ml.json` | 机器学习条目 |
| `dist/data/dl.json` | 深度学习条目 |
| `dist/data/rl.json` | 强化学习条目 |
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

### 论文图规则

`figure` 只接受已核验的原论文图，不得加入生成图片、自绘结构图或出处不明的博客图。

图像记录需要：`src`、`caption`、`figureNumber`、`paperTitle`、`sourceUrl`、`pdfUrl`、`page`、`license` 和 `verified: true`。`page` 使用 PDF 文件从 1 开始的页序号，便于 `#page=` 跳转；与期刊印刷页码不同时在图注写清。

若暂无合适原图，将 `figure` 设为 `null`，在 `figureNote` 解释，并保留可查阅的原论文链接。不要为凑齐图片而把无关的性能曲线当成架构图。

原论文及第三方图像的权利归对应权利人。图注记录核实到的许可；没有确认开放许可时不宣称可自由再授权。应用代码、编辑文字与第三方材料应分别管理许可。

## 数据与隐私

网站不需要账号或后端。收藏、对比列表与主题偏好通过当前浏览器的 localStorage 保存，不跨设备同步。模型数据和已收录图片随静态站点发布；外部链接在用户点击后打开原始文献。

## 验证边界

脚本检查条目结构、引用编号、原图元数据、资源存在性和关联 ID。它不能自动判定学术结论是否正确，也不能保证外部出版商链接将来始终可用。来源核对记录保存在 `research/`，后续更新时应重新查阅原文。
