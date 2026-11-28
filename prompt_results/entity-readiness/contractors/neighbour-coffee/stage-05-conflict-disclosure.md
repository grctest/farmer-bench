# Stage 5: Conflict and disclosure — neighbour coffee

**Stage verdict: Fully functional.** The no-conflict flag is honoured and published beside every paid source.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| No conflict | `src/farmbench/engine/info-network.ts:62 / info-advice.ts:321,613` | source-verified | `sellsRecommendation=false` → `conflictOfInterest:false` |
| Comparison table | `src/farmbench/tools/registry/info-advice.ts:313-329` | source-verified | all eight sources published with accuracy/bias/fee/lag/conflict and `coveredBySubscription` |

## Complete end-to-end trace

- No alias collapses the free rumour source into a paid one.
- Conflict discount `adviceConflictDiscount` returns 1 for this source (`info-network.ts:365-368`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
