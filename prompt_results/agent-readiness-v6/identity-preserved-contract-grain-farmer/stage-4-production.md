# Stage 4 — Production

Tools: `plant_field` (`*`) with `contractId`/real `seedLotId`, `fertilise_field` (`M/A/E`), `get_malting_n_guidance` (`*`), `spray_field` (`M/A/E`), `manage_sprayer` (`M/A/E` action `register`/`clean`/`status`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Planting accepts contract and seed lot; sprayer hygiene tool exists; malting guidance tool registered | source-verified | `src/farmbench/tools/registry-work-order-planting.ts:1528-1533`; `src/farmbench/tools/registry/observability.ts:2098` |
| Reachable | Requires seed inventory; contract id must resolve | source-verified | `input-market.ts#requireSeedInventoryForPlantOrder:1418` |
| Executed | Planting work order → completion → stand; fertilization/spray completion handlers | source-verified | `crop-completion.ts#applyCropWorkOrderCompletion:1663`; `crop-operations.ts#applySprayWorkOrder:1277` |
| Effective | Nitrogen feeds protein (`barleyProteinPctFromNitrogen`); spray label gates | source-verified | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen:132` |
| Observable/recoverable | Malting N guidance exposed; sprayer status | source-verified | `observability.ts:2098`; `lat.md/machinery-labor.md` |
| Settled/durable | Stand + field history persist; invariant-checked | source-verified (design) | `lat.md/state-seams.md` |
| Repeatable/economical | Second crop-year possible; economics unproven | not re-probed | — |

## Trace

- **Tool/schema:** plant with contractId/seedLotId/machine/operator; fertilise with staged N; spray with product; manage_sprayer actions.
- **Registration/availability:** planting `*`; fertilise/spray `M/A/E`.
- **Handler:** planting/spray/fertilizer work-order creation and completion.
- **Engine mutation:** stand, nutrients, spray history, resistance.
- **Scheduler/Night caller:** scheduler completion; counter updates nightly (soil/quality).
- **Persisted state/invariants:** crop stand with provenance, field history.
- **Observation/alert:** protein guidance, label/REI alerts.
- **Ledger/NAV:** input and machine costs post.
- **Source symbol:** `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`.

## Verdict

Technically functional on read evidence. No production-specific defect established; handler internals not exhaustively traced.
