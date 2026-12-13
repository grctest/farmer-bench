# Gate 1 — Triggerable and reachable

**Verdict: Partially met (whole-field path met; interseed seam met with gaps).** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_crop` (cover branch, `src/farmbench/tools/registry-work-order-planting.ts`), `terminate_crop` → `terminate_cover` order (`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`), `plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`, `get_intercrop_status` (`src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`) |
| Registration/availability predicate | Tools are registered in `intercroppingToolEntries`; `graze_cover_crop` is available only when `state.livestock.length > 0` (`intercropping.ts`, tool order 152). `terminate_crop` requires `terminationAllowedForStand` → `coverTerminationEligible` (`registry-work-orders.ts#terminationAllowedForStand`). |
| Handler | `plantIntercrop`, `terminateIntercrop`, `grazeCoverCrop` (`src/farmbench/engine/intercropping.ts`); `applyFieldOperationCompletion` → `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts`) |
| Engine mutation | `plantIntercrop` writes `field.intercrop` + `forageKgHa`; `terminateIntercrop` calls `applyNutrients`; `applyCoverTermination` credits soil N, residue, `weedSeedbank × 0.85`, field history and the service ledger posting |
| Scheduler/Night caller | Cover stand biomass is refreshed nightly in `src/farmbench/engine/agronomy.ts` (`forageKgHa: coverMixBiomassKgHa`); the `terminate_cover` order is completed by `src/farmbench/engine/scheduler/index.ts` → `applyFieldOperationCompletion` |
| Persisted state | `field.intercrop`, `field.forageKgHa`, `field.soil.nitrogenKgHa`, `field.residueKgHa`, `field.weedSeedbank`, `field.fieldHistory`, `field.serviceCreditPostedYearIndex`, ledger postings |
| Observation/alert | `get_intercrop_status`, `intercropAlerts`; cover view in `src/farmbench/engine/observe-views.ts` (`coverMix`, termination window, expected service credit) |
| Recovery action | `terminate_crop` (whole field), `graze_cover_crop`, re-seed after a terminated seam (`plantIntercrop` allows re-plant once `terminatedYearIndex` is set) |
| Buyer/disposal gate | `settledLotPriceCents` null-price refusal; no cover sale outlet |
| Ledger/NAV settlement | `postLedgerEntry` with memo `cover_mix soil service credit: <field> year <n>`; read back by `soilServiceCreditCents` (`src/farmbench/engine/scoring.ts`) |
| Exact source symbol | `INTERCROP_PROFILES.cover_mix`, `plantIntercrop`, `terminateIntercrop`, `grazeCoverCrop`, `applyCoverTermination` |
| Evidence class | source-verified |

## Reachability findings

- The whole-field chain is reachable: a cover stand planted through `plant_crop` can be given a `terminate_cover` order because `coverTerminationEligible` includes `cover_mix` (`COVER_TERMINATION_CROP_IDS` in `src/farmbench/tools/registry-work-orders.ts`).
- The interseed chain is reachable but **ungated**: `plantIntercrop` checks field existence, fish-pond exclusion, duplicate seam, profile and cash only; it never checks the Sep 1–Oct 5 catalog window, soil temperature or GDD (CM-04).
- `terminate_intercrop` has a branch that advertises a bound `terminate_cover` work order as an enabling path, but it then calls `terminateIntercrop`, which returns `UNKNOWN_FIELD` when `field.intercrop` is undefined (CM-08).
- Not reachable: a `harvest` work order on a cover stand, because the harvest tool refuses a null base price (`UNPRICED_CROP`); the defensive cover branch in `crop-completion-harvest.ts` is therefore dead in a normal run.
