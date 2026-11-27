# Stage 6: Label gates — sprayer-hygiene-farmer

## Stage verdict

Partially functional (blocking taxonomy and efficacy real; advisory cuts priced — source-verified)

## Scope

`spray_field` product/rate/zones/setup/operator/ticket terms: rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/resistance checks, advisory versus blocking reasons, inventory reservation, activation, completion and contamination debit; whole-field versus zoned parity and sale/harvest PHI gates.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` (`field_work`, M/A/E) plus `activate_work_order`; `applySprayLabelChecks` at booking and activation | source-verified |
| Provider schema / fallback / aliases | Fallback JSON exposes rate, zones, setup, ticket, `uncleanOverride` and `expiredStockOverride` keys | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency and certification gates at activation (`operatorQualifiedForOperation`) | source-verified |
| Handler | `createSprayWorkOrder` → `applySprayLabelChecks`, `checkStandardSprayBlocks`, `checkZoneSprayBlocks`, `applySprayTicketDriftTerm` | source-verified |
| Engine mutation | `checkApplicationLabel`, `CROP_STAGE_LADDER`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours` and `resistanceFactorAfterSpray` drive accepted/reduced/blocker outcomes | source-verified |
| Scheduler / Night caller | `applySprayWorkOrder` at scheduler completion consumes inventory, writes residue/REI/PHI and debits contamination; activation binds qualified machine/operator | source-verified |
| Persisted state / invariants | Work-order effectData and hygiene seam bounded; `assertStateInvariants` checks effect/operation coupling | source-verified |
| Observation / alert | `buildObservation` publishes work-order alerts with enabling tools and spray-stop status; rejection codes are specific | source-verified |
| Ledger / NAV / scoring | Advisory cuts post once, completion posts inventory/crop-quality effects, and `finishedGoodSaleBlock`/PHI sale gates enforce harvest restrictions | source-verified |

## Positive path

A legal spray with certified operator and adequate buffer books, activates, consumes inventory and improves `fieldPestQuality`; a `REI`/`BUFFER` reason refuses booking outright while rate/wind cuts are advisory and priced.

## Negative / guard path

An unknown product, missing operator certification or below-threshold scouting (IPM lens) returns a typed rejection with no inventory loss; a zoned spray applies `zoneFactor` proportionally.

## Exact source citations

- src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks#checkZoneSprayBlocks#checkStandardSprayBlocks#BLOCKING_LABEL_REASONS#isBlockingLabelReason
- src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS#checkApplicationLabel#stageAllowed#bufferMet#reiUntilTickFromHours
- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
