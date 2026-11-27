# Stage 1: Orientation — food-safety traceability farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Withdrawal countdowns, lot holds, lineage, holds and enabling tools visible before sale, without previewing a seeded buyer-test outcome.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_food_safety_status` in `tools/registry/w3-read-tools.ts#w3ReadToolEntries`; `get_herd_status` in `tools/registry/foundation.ts#herdStatus`; `get_observation` in `observe.ts` — all phase `'*'` reads | source-verified |
| Provider schema / fallback | Read tools take `fieldId`/`herdId` only; no result-code mutation | source-verified |
| Dispatcher validation | Reads pass phase/schema gates; no state mutation | source-verified |
| Handler | `foodSafetyStatusTool` derives from `engine/food-safety.ts#withdrawalTicksRemaining`, `#apiaryWithdrawalActive`, `RESIDUE_TEST_FINE_CENTS` | source-verified |
| Engine mutation | None on reads | source-verified |
| Scheduler / Night caller | Night treatment-tick advances withdrawal counters consumed by the status read | source-verified |
| Persisted state / invariants | Treatment ticks and lot holds persisted on herd/lot state; `assertStateInvariants` checks lot integrity | source-verified |
| Observation / alert | `buildObservation` publishes holds, alert enabling tools and deadlines | source-verified |
| Ledger / NAV / scoring | No posting on reads | source-verified |

## Positive path

An agent reads herd withdrawal countdowns and any lot holds before attempting a sale; `get_food_safety_status` reports `RESIDUE_TEST_FINE_CENTS` basis without exposing the buyer's seeded draw.

## Negative / guard path

A lot with an active `lotHoldUntilTick` is shown as held; the read is a catalog/state-derived estimate, not a previewed test outcome.

## Exact source citations

- `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`
- `src/farmbench/tools/registry/foundation.ts#herdStatus`
- `src/farmbench/engine/food-safety.ts#withdrawalTicksRemaining`, `#apiaryWithdrawalActive`, `#lotHoldActive`
- `src/farmbench/engine/observe.ts#buildObservation`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; the read surface is honest about being an estimate.
