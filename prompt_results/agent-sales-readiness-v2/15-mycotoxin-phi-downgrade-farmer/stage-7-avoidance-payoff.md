# Stage 7 — Avoidance payoff

Design intent: under a fixed seed, a compliant harvest must beat a wet-held/PHI-breached harvest by real money.

Current source/artifact: `docs/reference/scripted-year-baseline.json` records lens `15-mycotoxin-phi-downgrade-farmer`, seed 3, metric `cash`, `deltaCents: 28940`, `pass: true`, with careful/control hashes. The priced chain is `phiViolated`/mycotoxin → `sample` grade (`crop-completion.ts:2230`, `drying.ts:830`) → `GRADE_DISCOUNTS['sample']=0.15` → `settledLotPriceCents` (`market-sale-paths.ts:215`) → cash (`markets.ts:838-910`).

Verdict: **penalty costs real money.** Evidence is **committed-artifact** plus direct source chain; no fresh `--seed 1` probe was run. [committed-artifact + source-verified]
