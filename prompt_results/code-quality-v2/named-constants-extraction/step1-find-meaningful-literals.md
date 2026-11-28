# Step 1 — Find meaningful literals

Meaningful literals still present in current source: [source-verified]

| Literal | Location | Meaning |
|---|---|---|
| `365` | `engine/agronomy.ts:234,483,520,525,529` | crop-year stride / day fraction — duplicates `DAYS_PER_CROP_YEAR` |
| `21` | `engine/agronomy.ts:488` | spray-drift re-entry window (days) |
| `128` | `cli/commands/run.ts:19,37`; `cli/commands/smoke.ts:17` | seed/model string-length cap |
| `24` | `catalog/labour.ts:50,52` | owner-operator max hours/day |
| `40` | `catalog/loader.ts:531,533` | opening lease acres anchor |

Resolved literal: `catalog/crops.ts` no longer uses `365` — it imports `DAYS_PER_CROP_YEAR` (`:5`) and uses it at `:260`, `:269`, `:271` (including the error message via `String(DAYS_PER_CROP_YEAR)`). The prior K-01 crops example no longer reproduces. [source-verified]

Note: `engine/agronomy.ts:238` already has `WEED_CONTROL_FRESHNESS_DAYS = 21`, but that constant governs **weed-control freshness**, not spray-drift re-entry; the two are different rules and must not be merged (prompt §2 guardrail). [source-verified]
