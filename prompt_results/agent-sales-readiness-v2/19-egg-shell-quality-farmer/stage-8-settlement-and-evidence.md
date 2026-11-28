# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show egg-quality value in cash/receivables/NAV.

Current source/artifact: `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]`; this lens's row is `{seed: "3", metric: "cash", deltaCents: 55910, pass: true}`. `scripts/check-reference-year.ts` enforces pass flags. Committed test `tests/unit/observation-completeness-sales.test.ts:53-73` asserts authoritative quote parity for sales observations.

Verdict: **value flow is real, not cosmetic.** Evidence: **committed-artifact** + **source-verified**, with helper-level **runtime-probed** values. No fresh 365-day `--seed 1` dispatcher probe was executed (the environment lacks Bun). [committed-artifact + source-verified + runtime-probed]
