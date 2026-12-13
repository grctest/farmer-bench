# Gate 2 - Immediate and stateful

Verdict: **Functional.** Each pumpkin trigger changes persisted stand, lot, work-order or storage-quality state.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot`, `settle_specialty_contract` |
| Registration and availability predicate | standard crop tools |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts`; `markets-specialty.ts` |
| Engine mutation | stand; lot `lb` with `grade`/`bruisePct`/`frostInjuryPct`; `storageQuality` holding record and `chillingPct`; ledger |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `advanceStoredCropQuality` Night |
| Persisted state | `fields[].cropStand`, `inventory[]`, `storageQuality`, `ledger.postings`, `workOrders[]` |
| Observation/alert | frost/heat quality, holding notices, wet-limit |
| Recovery action | re-cool, sort, re-hand-pick, dispose |
| Buyer/disposal gate | `settledLotPriceCents`; `specialtyIdentityGates` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Source symbols | `crop-quality.ts#harvestQualityOverlay` (produce branch), `#advanceStoredCropQuality` (produce branch), `#produceHoldingLoss`; `harvest.ts#harvestToInventory`; `capacity.ts#HAND_HARVEST_LABOUR` |
| Evidence class | source-verified |

## First persisted mutation

| Trigger | First mutation |
|---|---|
| Plant | `CropStand` created; planting fitness from date slopes |
| Frost | lot `frostInjuryPct`, `quantityFactor = 1 - injury/100`, `valueFactor`, grade ceiling B/C |
| Rough hand-pick / stony ground | lot `bruisePct` (handling bruise 18 when `handHarvestHandling: 'rough'`) |
| Warm/cold/wet holding | `storageQuality.holdingTempC/holdingRhPct`; Night `storageLossPct` and `chillingPct`; grade `chilled`/`rotted` |
| Hand-pick labour | work order binds 3 crew x 8 h/ac and 12,000c/ac |
| Specialty sale/rejection | lot consumed; cash posted or refusal returned |

The `frostNightsBelowMinusOne` input is derived from seeded weather in the harvest handler, not from a caller claim, and the bruise is engine-derived from handling.
