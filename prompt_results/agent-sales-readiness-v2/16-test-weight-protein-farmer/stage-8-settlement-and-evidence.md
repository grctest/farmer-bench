# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show quality value landing in cash/receivables/NAV.

Current source/artifact: `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]`; this lens's counterfactual is `{seed: "3", metric: "cash", deltaCents: 24744, pass: true}`. `scripts/check-reference-year.ts` enforces the pass flags. Committed test `tests/unit/observation-completeness-sales.test.ts:53-73` asserts the observed quote equals the engine quote, so the quality-adjusted price is observable.

Verdict: **value flow is real, not cosmetic.** Evidence: **committed-artifact** and **source-verified** chain; helper numbers **runtime-probed**. No fresh 365-day `--seed 1` dispatcher probe was executed. [committed-artifact + source-verified + runtime-probed]
