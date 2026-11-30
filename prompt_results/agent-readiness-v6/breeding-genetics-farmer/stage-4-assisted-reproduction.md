# Stage 4 — Assisted reproduction — breeding and genetics farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night caller / observation | Evidence class |
|---|---|---|---|---|
| `schedule_sync_protocol`, `transfer_embryo`, `manage_livestock action=breed method=ai` | `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | `engine/advanced-reproduction.ts#scheduleSyncProtocol/#transferEmbryo/#donorGeneticsStamp` | `advanceReproductionNight`; `advancedReproductionAlerts:431` | source-verified |
| alert enabling tool | engine | alerts carry only `id`/`kind`/`message`/`severity` | no `enablingTool` on due/overdue events | source-verified |

## Complete trace

Protocol IDs, breedable/open-herd prerequisites, costs, donor/recipient compatibility, seeded success, pending-AI resolution and duplicate-record guards are live. The only gap is BG-16: alerts do not name the resolving tool.

## Findings touching this stage

- **BG-16 (Low) — `advancedReproductionAlerts` has no `enablingTool`.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — BG-16 remains open in current source. Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`. Historical stage analysis above is retained; no runtime probe was run.
