# 05 — Operation, capacity and refuel

## Scope

Batch arithmetic (hours, gallons, cents), the 500 bu/h ceiling, overflow
handling, dry-matter conservation, idempotency, fuel metering, work-order
binding and rollback on interruption.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Batch plan | `manage_storage action=dry_batch` (`lotId`, `targetMoisturePct`, `availableHours`, `structureId`) | `storageToolEntries` 25, `M/A/E` | `dryBatch` | `planDryerBatch` caps acceptedBu at `500 × min(availableHours, 10)`; `dryerBatchHours`/`dryerBatchFuelGallons` pure | `dryingBatches` queue | batch payload | fuel + fee post once-keyed | `src/farmbench/engine/drying.ts#planDryerBatch` | `source-verified` |
| Shrink | inside batch | same | `dryGrainLot` | `output = qty × (100−m)/(100−target)` | lot `quantity`/`moisturePct`/`valueCents` | `shrinkBushels`, `outputQuantityBu` | none | `src/farmbench/engine/drying.ts#estimateDrying` | `source-verified` |
| Overflow | `dry_batch` when lot > window | same | `dryBatch` | dries accepted slice, leaves overflow at original moisture; code `CAPACITY_EXCEEDED` | blended `moisturePct`, record `storageQuality` | `requestedBu`, `acceptedBu`, `overflowBu` | accepted slice only | `src/farmbench/tools/registry/storage.ts#dryBatch` | `source-verified` |
| Fuel | `dry_batch` | same | `dryBatch` | requires `fuelGallons <= fuelGallonsAvailable` when a tank is persisted → `NO_DRYER_FUEL`; `withDryerFuelBurned` decrements | `state.dryer.fuelGallonsAvailable` | `fuelGallons`, `fuelCostCents`, `suggestedAmountCents` | `fuel_expense`/`cash` | `src/farmbench/tools/registry/storage.ts#withDryerFuelBurned` | `source-verified` |
| Refuel | `manage_storage action=refuel_dryer` (`amountCents`) | same | `refuelDryer` | buys whole litres at delivered price into tank | tank gallons | — | `fuel_expense`/`cash` | `src/farmbench/tools/registry/storage.ts#refuelDryer` | `source-verified` |
| Idempotency | replay of `dry_batch` | same | `dryBatch` | `dryingBatchId` + `dryerBatchOnceKey` + `dryerBatchFeeOnceKey` | `dryingBatches` record | `replayed: true` | once-keys block a second posting | `src/farmbench/engine/drying.ts#dryerBatchOnceKey` | `source-verified` |
| Interrupted batch | none | — | — | batches are synchronous; `startDryingBatch`/`progressDryingBatch`/`finishDryingBatch` exist but `direct` path records via `recordFinishedDryingBatch` | — | — | — | `src/farmbench/engine/drying.ts#recordFinishedDryingBatch` | `source-verified` |
| Work order / operator hours | none | — | — | no work order is minted; no operator hours charged | — | — | — | `src/farmbench/tools/registry/storage.ts#dryBatch` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | yes | action and arguments in schema |
| Reachable | yes | no prerequisite |
| Executed | yes | integer-cent/whole-bushel arithmetic; dry-matter conserving |
| Effective | yes | capacity ceiling throttles; fuel and fee hit the ledger |
| Observable | yes | full batch payload + observation dry rows |
| Settled / durable | yes | once-keyed ledger; `assertDryingBatchState` in invariants |
| Repeatable | yes | second batch after a dried/bought lot |
| Guard / rollback | partial | rejections are non-destructive; there is no mid-batch interrupt |

## Arithmetic check (source-derived)

A 10,000 bu corn lot at 20 % to 15 % on the provisional profile:
`acceptedBu = 500 × 10 = 5,000`, `overflowBu = 5,000`, `dryingHours = 10`,
`pointsRemoved = 5`, `fuelGallons = 5,000 × 5 × 0.02 = 500` gal, `shrink =
5,000 × 5/85 ≈ 294.1` bu. These are internally consistent.

## Status

- Outcome: **Partially functional**. Finding GD-09; unit drift GD-08.
