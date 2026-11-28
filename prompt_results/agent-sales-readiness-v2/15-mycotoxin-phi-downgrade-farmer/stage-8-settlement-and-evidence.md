# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show penalty value landing in cash/receivables/NAV.

Current source/artifact: `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]`; this lens's row is `{seed: "3", metric: "cash", deltaCents: 28940, pass: true}`. `scripts/check-reference-year.ts` enforces the pass flags. Committed test `tests/unit/observation-completeness-sales.test.ts:53-73` proves the observed quote equals the engine quote, so the downgrade is observable at the price level.

Verdict: **mechanic is live, not cosmetic.** Evidence: **committed-artifact** (seed 3 counterfactual) and **source-verified** chain; helper numbers were **runtime-probed**. No fresh 365-day `--seed 1` dispatcher probe was executed. [committed-artifact + source-verified + runtime-probed]
