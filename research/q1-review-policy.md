# Q1 expansion verification record

Checked on 2026-12-04. The data year is **2024 JIF** and the release year is **2025**. This is the evidence snapshot actually verified, not a claim to the newest 2026 release or to historical article-year quartiles.

## Evidence and scope

- `dist/data/journals.json` records the journal names, subject categories and evidence URLs. Most evidence is a Clarivate export publicly hosted by Matej Bel University. Proceedings of the IEEE uses IEEE's official December 2025 title list, with a university JCR record confirming its category.
- Models may have both their original conference reference and a later Q1 journal source. Neither a review nor a journal extension changes the original paper's publication type.
- Q1 evidence on a category does not certify every model in that category. Model badges are computed from their own references.
- Only verified Q1 figures are rendered. Archived earlier figure metadata remains available in data for traceability, but does not appear as a qualifying figure.
- New concepts are grouped on two independent axes: model families and capabilities/paradigms. A model can appear in several capabilities. No claim is made that ML, DL and RL form disjoint theoretical categories.

## Root-extracted figures

| Models | Journal source | Exact figure | PDF page | Scope |
| --- | --- | --- | --- | --- |
| DeepSeek-R1 | Nature, DOI 10.1038/s41586-025-09422-z | Fig. 2 | 3 | Original multi-stage training pipeline |
| GRPO / PPO | Same Nature paper | Extended Data Fig. 2 | 10 | LLM post-training configuration and comparison |
| MLP | Artificial Intelligence Review, DOI 10.1007/s10462-023-10466-8 | Fig. 2 | 7 | Review example of shallow/deep fully connected layers |
| RNN | Same AIR review | Fig. 8 | 18 | Review diagram, original caption credits LeCun et al. (2015) |
| LSTM | Same AIR review | Fig. 9 | 18 | Review cell schematic, caption credits Jenkins et al. (2018) |
| GRU | Scientific Reports, DOI 10.1038/s41598-024-71742-3 | Fig. 1 | 4 | Standard GRU cell shown in an application paper |
| A3C | IEEE TNNLS, DOI 10.1109/TNNLS.2023.3264540 | Fig. 4(b) | 7, including repository cover | Review comparison of parallel RL architectures |

These images were extracted from the source PDF's original image objects or cropped from the corresponding page. They were not redrawn. DeepSeek-R1 Fig. 2 uses PDF coordinates `[78, 508, 525, 722]` at 3× raster scale; A3C uses `[220, 51, 397, 171]` at 3× scale. The DeepSeek, AIR, Scientific Reports and TNNLS articles declare CC BY 4.0; third-party credits remain subject to their original credit lines.

## Rejected candidate

The 2023 AIR review's Fig. 10 is captioned “Gated recurrent unit cell” but the actual artwork contains a separate cell state and forget/input/output gates resembling LSTM. It was **not used for GRU**. The site instead uses the verified two-gate GRU figure from the 2024 Scientific Reports application. This records why matching a PDF caption alone is not sufficient.

## Additional verification records

- `q1-vision-source-notes.md` and `q1-vision-extraction-manifest.json`: vision models and CNN review crops.
- `q1-learning-supplements.json`: meta-learning, diffusion and vision-language review coverage.
- `q1-structure-supplements.json`: GCN, GAT, GraphSAGE, Mamba and TCN review passages and exact figure scope.
- `q1-topic-evidence.json`: category sources and journal evidence corrections, including the correct ACM TKDD identity of “Isolation-Based Anomaly Detection”.

The integration scripts are idempotent and preserve existing original sources. Validation checks topic IDs, citations, Q1 metadata and figure scope; a human reading of the relevant paper passages is still necessary for scientific correctness.
