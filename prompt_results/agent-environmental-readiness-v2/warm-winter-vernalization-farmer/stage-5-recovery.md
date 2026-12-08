# Stage 5 - Recovery

Question: can the agent replant or switch to a spring crop after the failed winter, and does the year settle one real cash outcome?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Terminate tool exposed | Yes, `terminate_crop` | `src/farmbench/tools/registry/field-work.ts:558`; `src/farmbench/tools/registry.ts:308` | source-verified |
| Termination settles through work order | Yes, `terminate_crop` effect | `src/farmbench/tools/registry-work-orders.ts:328,2474`; `src/farmbench/engine/crop-completion.ts:1703` | source-verified |
| Status points at it when a stand stalls | **No**: a stalled vernalizing stand is only diagnosed with `get_field_status`; the cited lines are the cover-mix readouts | `src/farmbench/tools/registry/observability.ts:1028-1034` (stall diagnosis); `:1112-1116`, `:1826` are `cover_mix` termination | source-verified (corrected) |
| Replant after termination | Yes: no active stand remains, so planting is available again | `src/farmbench/tools/registry-work-order-planting.ts:762` (failed stands) | source-verified |
| Switch to spring crop | Yes, the same planting surface offers other crops | `src/farmbench/tools/registry-work-order-planting.ts` | source-verified |
| One real cash outcome for the year | Only if the agent acts or harvests something; a stalled stand alone settles nothing | `src/farmbench/engine/crop-valuation.ts:48` (non-failed stand keeps value) | source-verified |
| Warm-winter failure auto-recovers | No; no automatic failure transition | `src/farmbench/engine/agronomy.ts:1895-1929` | source-verified |

## Per-stage trace

- **Tool / schema:** `terminate_crop`, then planting tools.
- **Registration / availability:** `terminate_crop` alias registered (`tools/registry.ts:308`).
- **Handler:** work-order creation and completion (`registry-work-orders.ts:328`; `crop-completion.ts:1703`).
- **Engine mutation:** stand removed; field freed.
- **Scheduler / Night caller:** termination work order is scheduled and settled like any field operation.
- **Persisted state / invariants:** stand status transitions (`src/farmbench/engine/state/realism-contracts.ts:46`).
- **Observation / alert:** the stalled-stand diagnosis at `observability.ts:1028-1034` names `get_field_status`; `nextTool: 'terminate_crop'` exists only for `cover_mix` (`observe-views.ts:2050`, `observability.ts:1112-1116`).
- **Ledger / NAV:** termination settles its own cost; subsequent planting/harvest settle cash.
- **Source symbol:** `terminate_crop` handler (`field-work.ts:558`), `applyCropWorkOrderCompletion` (`crop-completion.ts:1703`).
- **Evidence class:** source-verified.

## What works

The agent can terminate the stalled stand, then plant a spring crop on the same field, so the year can still settle a real cash outcome. The cover-mix surface points at the terminate tool; for a stalled vernalizing stand the agent must infer termination from the diagnosis.

## What is broken or missing

- Recovery is entirely manual and the stalled stand is not labelled a failure; if the agent does nothing, the year settles no crop cash and the stand still carries book value. There is no automatic "warm winter failed" event, alert severity or deadline.
- No tool tells the agent how much of the season is left for a replacement crop from the chilling shortfall; it must work that out from the stage and day.

## Fixes

- Emit a high-severity warm-winter alert with a deadline and `terminate_crop`/replant guidance once the flowering GDD fraction is reached unsatisfied.
- Publish a remaining-season GDD estimate for candidate spring crops alongside the diagnose readout.
