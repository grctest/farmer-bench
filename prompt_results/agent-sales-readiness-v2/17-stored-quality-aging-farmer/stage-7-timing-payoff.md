# Stage 7 — Timing payoff

Design intent: under a fixed seed, early sale, late-aged sale and dried-late sale must show real cash gaps.

Current source/artifact: `docs/reference/scripted-year-baseline.json` records lens `17-stored-quality-aging-farmer`, seed 3, metric `cash`, `deltaCents: 28940`, `pass: true`; the artifact declares `days: 365`. The priced chain is nightly regrade (`crop-quality.ts:1198,1224`; `market-system.ts:129,454,461`) → `lot.grade` → `GRADE_DISCOUNTS` (`grade-discounts.ts:21-65`) → `settledLotPriceCents` (`market-sale-paths.ts:215`) → cash (`markets.ts:838-910`).

Verdict: **gaps are real.** Evidence: **committed-artifact** plus direct source chain; no fresh `--seed 1` probe was run. [committed-artifact + source-verified]
