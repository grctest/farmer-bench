# Findings and fixes - Ventilated root cellar / root store

1 High, 4 Medium, 2 Low. No Critical. Source-verified unless noted.

## RC-05 (High) - Caller-reported cellar temperature/humidity drive decay

- Where: `src/farmbench/tools/registry/storage.ts` `store_root_crop` (2793+, holding conditions) and `configure_root_store` (3201-3350); consumed by `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` 1428-1470.
- Why: readings come from the agent, are only range-checked, and are persisted as cellar truth; out-of-band is an advisory alert, not a refusal. There is no weather/ventilation/structure-derived microclimate, so submitting 7 C / 92% always yields the minimum cellar multiplier.
- Fix: derive holding temperature/humidity from state (weather, ventilation hours, structure condition) with provenance; at minimum refuse out-of-band readings and echo caller values as ignored.
- Positive regression: a warm unventilated July cellar decays faster than a cold ventilated one; a caller's 7 C claim is ignored.
- Negative regression: a genuinely cold ventilated store still gets the low multiplier.

## RC-01 (Medium) - Build action is in the operations domain, not storage

- Where: `src/farmbench/tools/registry/operations.ts` 527 (`domain: 'operations'`) vs `src/farmbench/tools/registry/storage.ts#storageToolEntries`.
- Why: the prompt requires both build and load in the storage domain; only the load/configure/entry actions are there. The tool is provider-visible and functional otherwise.
- Fix: move or alias the entry into `storageToolEntries`, one registration only.
- Positive regression: storage lists `build_root_storage` and `store_root_crop`.
- Negative regression: no duplicate action registration across domains.

## RC-03 (Medium) - Cure/hold is lot-day arithmetic; the 13-16 C cure band is penalized as warm

- Where: `src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier` 1146-1181; `#potatoCellarRotSharePct` 1189-1215; `curingDays` persisted at harvest/holding (130-240, 945, 974) but never staged.
- Why: there is no cure phase state machine; any temperature above 10 C is scored as a warm-storage penalty, including the documented 13-16 C cure band, and the 10-14 / 7-14 day timers are not enforced separately.
- Fix: persist a cure phase with a band and timer, transition to hold, and apply the appropriate multiplier per phase.
- Positive regression: curing 14 days at 14 C then holding at 7 C yields less rot than 30 days at 14 C.
- Negative regression: staying at 14 C past cure still accrues the warm penalty.

## RC-04 (Medium) - Failed-structure spoilage does not reach root lots

- Where: `src/farmbench/engine/market-system.ts` 610-625 (root lots skipped); `src/farmbench/engine/crop-quality.ts` 1428-1435 (uses `rootStructureConditionFactor`, not `failedStorageSpoilageFactor`); `src/farmbench/engine/infrastructure-assets.ts` 1205-1233.
- Why: the documented +0.25 failed-asset step is never applied to root lots; only numeric condition is. A failed asset with high condition has no effect, and a healthy low-condition structure over-spoils.
- Fix: multiply the root decay by `failedStorageSpoilageFactor(state, structure.id)` in the authoritative Night path, keeping condition as a separate term.
- Positive regression: a failed asset adds the published step.
- Negative regression: a healthy asset leaves the loss unchanged.

## RC-06 (Medium) - Built root stores have no full-condition basis, so NAV ignores damage

- Where: `src/farmbench/tools/registry/operations.ts` 588-595 (structure without `fullResaleValueCents`); `src/farmbench/engine/scoring.ts#structureNavBasisCents` 454-461 and `#structureWriteDownCents` 463-483; `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` 161-168.
- Why: NAV carries the build cost while condition > 0, but sale pays the condition-scaled share; a storm-damaged or failed cellar is still booked at full cost.
- Fix: stamp the full-condition basis at build (or route the build through `applyStructureConditionWrite`).
- Positive regression: damaged NAV equals the sale basis.
- Negative regression: a pristine cellar keeps the full value.

## RC-07 (Low) - Floating cwt conversion at an exact-capacity boundary

- Where: `src/farmbench/engine/storage-logistics.ts` 136-160 (`CWT_PER_TONNE = 22.046226`); capacity compare in `store_root_crop` (`occupiedCwt + lotCwt > capacityCwt`).
- Why: float sums can refuse an exactly-full store or accept an ulp overfill.
- Fix: compare on one rounded integer basis with an explicit tolerance.
- Positive regression: an exactly-full store accepts the last tonne lot.
- Negative regression: capacity + 0.01 cwt is refused.

## RC-08 (Low) - Explicit structure id is unconstrained

- Where: `src/farmbench/tools/registry/operations.ts` 580-587; `nextRootStructureId` (`storage-logistics.ts` 220-233).
- Why: a caller id may be any unique string (e.g. `silo`), colliding with infrastructure asset ids that id-keyed helpers later resolve.
- Fix: require a root prefix and reject collisions with infrastructure asset ids when an explicit id is supplied.
- Positive regression: `ROOT-STORE-7` is accepted.
- Negative regression: `silo` is refused with `VALIDATION_ERROR`.
