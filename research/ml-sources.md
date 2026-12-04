# Machine learning catalog: source and figure provenance

Checked: 2026-12-04 (Asia/Shanghai).

This catalog is a curated first collection, not an exhaustive inventory of every existing model or a promise of the latest model in every family. Overview and mechanism are paraphrased explanations grounded in the linked references. Strengths, limitations, and use cases are editorial synthesis. Architecture arrays are textual explanations, not newly drawn paper diagrams.

## Coverage

26 records: linear/logistic regression, Ridge, Lasso, Elastic Net, SVM, KNN, CART, Random Forest, Extra Trees, AdaBoost, GBDT, XGBoost, LightGBM, CatBoost, Naive Bayes, K-means, DBSCAN, GMM, PCA, Gaussian Process, KRR, TabPFN (Nature 2025), TabM, TabPFN-3.5 (2026 technical report), Isolation Forest.

Year means the associated milestone or representative publication; Naive Bayes (1997), GMM/EM (1977), and Gaussian Process/GPML (2006) are explicitly described as representative-reference years, not invention dates. Linear regression distinguishes 1805 least-squares history from the modern reference.

## Primary references

| Model | Reference | Publication | Link |
| --- | --- | --- | --- |
| 线性回归 | The Elements of Statistical Learning: Data Mining, Inference, and Prediction (2nd ed.) | 2009 · 专著 | https://doi.org/10.1007/978-0-387-84858-7 |
| 线性回归 | Nouvelles méthodes pour la détermination des orbites des comètes | 1805 · 专著 | https://catalogue.bnf.fr/ark:/12148/cb30775990h |
| 逻辑回归 | The Regression Analysis of Binary Sequences | 1958 · 已发表 | https://doi.org/10.1111/j.2517-6161.1958.tb00292.x |
| 逻辑回归 | The Elements of Statistical Learning: Data Mining, Inference, and Prediction (2nd ed.) | 2009 · 专著 | https://doi.org/10.1007/978-0-387-84858-7 |
| Ridge | Ridge Regression: Biased Estimation for Nonorthogonal Problems | 1970 · 已发表 | https://doi.org/10.1080/00401706.1970.10488634 |
| Ridge | The Elements of Statistical Learning: Data Mining, Inference, and Prediction (2nd ed.) | 2009 · 专著 | https://doi.org/10.1007/978-0-387-84858-7 |
| Lasso | Regression Shrinkage and Selection via the Lasso | 1996 · 已发表 | https://doi.org/10.1111/j.2517-6161.1996.tb02080.x |
| Elastic Net | Regularization and Variable Selection via the Elastic Net | 2005 · 已发表 | https://doi.org/10.1111/j.1467-9868.2005.00503.x |
| SVM | Support-Vector Networks | 1995 · 已发表 | https://doi.org/10.1007/BF00994018 |
| KNN | Nearest Neighbor Pattern Classification | 1967 · 已发表 | https://doi.org/10.1109/TIT.1967.1053964 |
| KNN | The Elements of Statistical Learning: Data Mining, Inference, and Prediction (2nd ed.) | 2009 · 专著 | https://doi.org/10.1007/978-0-387-84858-7 |
| 决策树 | Classification and Regression Trees | 1984 · 专著 | https://www.routledge.com/Classification-and-Regression-Trees/Breiman-Friedman-OlshenStone/p/book/9780412048418 |
| 随机森林 | Random Forests | 2001 · 已发表 | https://doi.org/10.1023/A:1010933404324 |
| Extra Trees | Extremely Randomized Trees | 2006 · 已发表 | https://doi.org/10.1007/s10994-006-6226-1 |
| AdaBoost | A Decision-Theoretic Generalization of On-Line Learning and an Application to Boosting | 1997 · 已发表 | https://doi.org/10.1006/jcss.1997.1504 |
| GBDT | Greedy Function Approximation: A Gradient Boosting Machine | 2001 · 已发表 | https://doi.org/10.1214/aos/1013203451 |
| XGBoost | XGBoost: A Scalable Tree Boosting System | 2016 · 已发表 | https://doi.org/10.1145/2939672.2939785 |
| LightGBM | LightGBM: A Highly Efficient Gradient Boosting Decision Tree | 2017 · 已发表 | https://papers.neurips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html |
| CatBoost | CatBoost: Unbiased Boosting with Categorical Features | 2018 · 已发表 | https://proceedings.neurips.cc/paper/2018/hash/14491b756b3a51daac41c24863285549-Abstract.html |
| 朴素贝叶斯 | On the Optimality of the Simple Bayesian Classifier under Zero-One Loss | 1997 · 已发表 | https://doi.org/10.1023/A:1007413511361 |
| K-means | Some Methods for Classification and Analysis of Multivariate Observations | 1967 · 已发表 | https://projecteuclid.org/download/pdf_1/euclid.bsmsp/1200512992 |
| DBSCAN | A Density-Based Algorithm for Discovering Clusters in Large Spatial Databases with Noise | 1996 · 已发表 | https://cdn.aaai.org/KDD/1996/KDD96-037.pdf |
| GMM | Maximum Likelihood from Incomplete Data via the EM Algorithm | 1977 · 已发表 | https://doi.org/10.1111/j.2517-6161.1977.tb01600.x |
| PCA | On Lines and Planes of Closest Fit to Systems of Points in Space | 1901 · 已发表 | https://doi.org/10.1080/14786440109462720 |
| PCA | The Elements of Statistical Learning: Data Mining, Inference, and Prediction (2nd ed.) | 2009 · 专著 | https://doi.org/10.1007/978-0-387-84858-7 |
| 高斯过程 | Gaussian Processes for Machine Learning | 2006 · 专著 | https://gaussianprocess.org/gpml/ |
| KRR | Ridge Regression Learning Algorithm in Dual Variables | 1998 · 已发表 | https://eprints.soton.ac.uk/258942/ |
| TabPFN | Accurate Predictions on Small Data with a Tabular Foundation Model | 2025 · 已发表 | https://www.nature.com/articles/s41586-024-08328-6 |
| TabM | TabM: Advancing Tabular Deep Learning with Parameter-Efficient Ensembling | 2025 · 已发表 | https://proceedings.iclr.cc/paper_files/paper/2025/hash/c1ba41c694834aeef91ae161711d4939-Abstract-Conference.html |
| TabPFN-3.5 | TabPFN-3.5: Technical Report | 2026 · 预印本 | https://arxiv.org/abs/2609.17895 |
| 孤立森林 | Isolation Forest | 2008 · 已发表 | https://doi.org/10.1109/ICDM.2008.17 |

## Published paper figures

Only original PDF crops are used. No generative images, third-party redraws, or unsourced flowcharts are included. The initial author-repository TabM schematic was replaced with the exact published Figure 1 before finalization.

| Asset | Paper and location | PDF crop box (points) | SHA-256 |
| --- | --- | --- | --- |
| assets/figures/ml-xgboost.png | XGBoost: A Scalable Tree Boosting System, Figure 1, PDF page 2 | (315,51,557,152) | 1c0ced3810e2e01908ab961bd81092db90e5d3678b14b7efe55e5dd634d95b04 |
| assets/figures/ml-tabpfn.png | Accurate Predictions on Small Data with a Tabular Foundation Model, Figure 1, PDF page 2 | (38,48,561,330) | 0d2c8fc044ae8accf15201df0de261f266e21abab4ee954a7f050c7985396eef |
| assets/figures/ml-tabm.png | TabM: Advancing Tabular Deep Learning with Parameter-Efficient Ensembling, Figure 1, PDF page 5 | (105,252,506,409) | 8668eea1aa11481b9cc1680d8856bdd5b336b71084946557326311ed529d1bcb |

All three crops were rendered from publisher/author PDFs with PyMuPDF at 4× scale and visually inspected; figure content is unchanged. Captions and surrounding body text are excluded from the crop and attribution is provided in site text.

- TabM: ICLR 2025 proceedings verifies publication; image extracted from https://arxiv.org/pdf/2410.24210v3 , page 5, Figure 1. arXiv version has a perpetual non-exclusive license; do not mislabel the paper figure as Apache-2.0 merely because the code repository uses that license.
- TabPFN: Nature 637, 319–326 (2025), Figure 1 on printed page 320 / PDF page 2. The PDF page 8 explicitly states Creative Commons Attribution 4.0. License link: https://creativecommons.org/licenses/by/4.0/ .
- XGBoost: KDD 2016 publisher-author PDF, Figure 1, PDF page 2. Copyright © 2016 ACM, as stated in PDF page 1. Figure is used for focused educational analysis with attribution; attribution does not itself transfer all redistribution rights.

## Boundaries and verified current update

- TabPFN-3.5: https://arxiv.org/abs/2609.17895 , submitted September 15, 2026; v4 revised November 26, 2026. Clearly classified as a technical report/preprint, not a verified peer-reviewed publication. Architecture summary checked against the report introduction and section outline. No old TabPFN figure is presented as the new architecture.
- LightGBM original paper numbered figures are performance curves; no unrelated tutorial tree diagram has been substituted. GOSS is described as a paper method and its activation is not assumed for every library configuration.
- Entries without a verified paper structure diagram have figure:null and an honest note; absence is not claimed to mean the original publication contains no figures.
- Some old sources provide only DOI/publisher entry links. Their pdfUrl is null when no direct PDF was verified.

## Validation

- JSON parse: passed.
- 26 unique model IDs; every entry has overview citation [1], complete references, and three strengths/limitations/use cases.
- Local existence of all three original figure assets: passed.
- Original figure crops visually inspected: passed.
