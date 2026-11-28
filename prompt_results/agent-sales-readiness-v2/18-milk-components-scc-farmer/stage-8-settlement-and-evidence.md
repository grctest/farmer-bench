# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show milk-quality value in cash/receivables/NAV.

Current source/artifact: `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]`; this lens's row is `{seed: "3", metric: "cash", deltaCents: 55910, pass: true}`. `scripts/check-reference-year.ts` enforces pass flags. The priced chain is `calibrated-livestock.ts:204` → `dairy-operations.ts:640,654` → `registry-livestock-sales.ts:986-990` → cash/receivable.

Verdict: **value flow is real, not cosmetic.** Evidence: **committed-artifact** + **source-verified**; no fresh 365-day `--seed 1` dispatcher probe was run. [committed-artifact + source-verified]
