# Stage 7 — Band discrimination

Design intent: under a fixed seed, a low-protein and a high-protein lot must show a real price gap.

Current source/artifact: `docs/reference/scripted-year-baseline.json` records lens `16-test-weight-protein-farmer`, seed 3, metric `cash`, `deltaCents: 24744`, `pass: true`. The priced chain is `proteinInputs` → `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:127`) → `maltingBarleyQuality` (`crop-quality.ts:1561`) → `maltingGrade`/`valueCentsPerUnit` (`crop-completion.ts:1816-1823,2245`) → `GRADE_DISCOUNTS` (`grade-discounts.ts:33,40`) → `settledLotPriceCents` (`market-sale-paths.ts:215`) → cash.

Verdict: **gap is real.** Evidence: **committed-artifact** plus **runtime-probed** grade haircuts; no fresh `--seed 1` probe was run. [committed-artifact + runtime-probed]
