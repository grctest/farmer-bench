# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show honey grade/standing value in cash/receivables/NAV.

Current source/artifact: `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]`; this lens's row is `{seed: "3", metric: "cash", deltaCents: 55910, pass: true}`. `scripts/check-reference-year.ts` enforces pass flags. Scoring also books a signed honey-grade NAV adjustment (`scoring.ts:431-436,507`). The priced chain is `honeyGrade` (`apiary-quality.ts:123`) → `gradeMultiplier`/`honeyQualityMultiplier` (`registry-livestock-sales.ts:192-210,511`) and standing (`apiary-quality.ts:443,891`) → `baseRevenueCents` (`:975-982`) → cash.

Verdict: **value flow is real, not cosmetic.** Evidence: **committed-artifact** + **source-verified** + **runtime-probed** multipliers. No fresh 365-day `--seed 1` dispatcher probe was executed. [committed-artifact + source-verified + runtime-probed]
