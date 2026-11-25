# Stage 5 — Shelf life

Stage verdict: Fully supported by source — dated shelf life, one-time spoilage haircut, and sale blocking are wired through the shared owner-only Night pass.

## Scope

`advanceProcessingNight` through the shared owner-only Night pass, dated shelf life, one-time expiry haircut, storage conditions, and `get_value_added_status`; spoiled goods remain observable and cannot bypass sale gates or be haircut twice.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Night advance is not a tool; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceProcessingNight` (line 554) | source-verified |
| Provider schema / fallback / aliases | n/a (Night system, not a tool) | source-verified |
| Dispatcher validation | night is non-interactive; `src/farmbench/runner/dispatcher.ts#invokeToolCore` refuses mutation tools outside interactive phases | source-verified |
| Handler | n/a | source-verified |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` marks `spoiled: true` once and haircuts `valueCents` by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (owner-only Night pass) | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | source-verified |
| Observation | `get_value_added_status` reports `spoiled` on batches and finished lots | source-verified |
| Ledger / NAV / scoring | haircut reduces inventory lot `valueCents` once; `src/farmbench/engine/scoring.ts#computeDetailedNav` reads it | source-verified |

## Positive path

At `producedDay + shelfLifeDays`, an unspoiled batch is marked spoiled and its output lot value is reduced by 60%; the `!batch.spoiled` predicate prevents a second haircut on later nights (`src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`).

## Negative / guard path

Spoiled lots are observable in status and blocked at every traced finished-good sale outlet with `EXPIRED_PRODUCT` (`markets.ts#sellFinishedGoodLot`, `market-channels.ts#sell_direct`, `markets-specialty.ts`). A farm with no `valueAdded` seam is unchanged by the Night pass.

## Source citations

- `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `#SHELF_LIFE_SPOILAGE_SHARE`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`

## Findings

No stage-specific finding.
