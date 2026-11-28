# Stage 5: Conflict and disclosure — extension bulletin

**Stage verdict: Fully functional.** No conflict of interest, published beside the paid sources.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| No conflict | `src/farmbench/engine/info-network.ts:72 / info-advice.ts:321,613` | source-verified | `sellsRecommendation=false` |
| Comparison | `src/farmbench/tools/registry/info-advice.ts:313-329` | source-verified | all profiles including accuracy and lag disclosed |

## Complete end-to-end trace

- `adviceConflictDiscount` returns 1 for extension sources (`info-network.ts:365-368`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
