# Stage 9: Interaction with crops, livestock and storage

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `scout`, `beneficials`, `raise_transplants`, `plant_transplants`, postharvest/direct sale tools |
| Reachable | PASS | seam/crop/structure/readiness gates; storage capacities |
| Executed | PASS | `useTransplantBatch` runs only after a bound planting work order |
| Effective | PARTIAL | suppression and disease quality are real; transplant recovery hints point at the wrong enabling tool |
| Observable and recoverable | PARTIAL | `TRANSPLANT_REQUIRES_NURSERY`/`TRANSPLANT_NOT_READY` hints are misleading |
| Settled and durable | PASS | one batch consumed once; stand created by work-order settlement; graded-lot sale gate state-derived |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Scouting → observation.** `scoutGreenhouse` writes a sticky count; `STICKY_PEST_ALERT_THRESHOLD (20)` drives the beneficial-release alert. Counts are noisy bounded reads, never hidden pressure.
- **Beneficials → pest pressure.** `beneficialFieldFactor`/`cropRelevantBeneficialSuppression` (`beneficials.ts`) feed `agronomy.ts#fieldPestQuality` using the field's persisted `beneficials` records; greenhouse releases also reduce `greenhouseDiseaseFactor` through the seam's `beneficialReleases` count.
- **Disease → grade/quantity.** `greenhouseSettlementDiseaseFactor` multiplies into `fieldPestQuality` in `agronomy.ts` (line 1745), which feeds daily quality and eventually harvest grade/value (`crop-quality.ts#harvestQualityOverlay`, `harvest.ts#harvestToInventory`).
- **Storage gates.** `storage-logistics.ts#storageCapacityAvailable` and `drying.ts#binEntryAllowed` are live in `storage.ts`/`bin-entry.ts`/`crop-completion-harvest.ts`. Greenhouse transplants go to a *field stand*, not a bin; high-value produce sold through postharvest/direct channels is graded by `effectiveGradeForLot`/`settledLotPriceCents` from persisted lot truth, not a caller price.
- **Transplants.** `raiseTransplants` (`transplants.ts`) requires `field.protectedStructure.kind ∈ {nursery, greenhouse}`, a whole number of cells within `MAX_TRANSPLANT_CELLS`, cash for `cells × costPerCellCents`, and a bounded batch cap. `advanceTransplantNight` reduces batch health by `greenhouseDiseaseFactorForDay − 1` (recovery when clear). `plant_transplants` (`crop-animal-expansion.ts` lines 940-1010) creates a planting work order and calls `useTransplantBatch` **only after** the order is `active`/`reserved`; `useTransplantBatch` banks `transplantBonusPct`/`transplantHealthPct` on the destination field, and `applyPlantCompletion` creates the stand — no duplicate lot.
- **Enabling-tool defect.** `raiseTransplants` returns `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool: 'manage_greenhouse action=enable'` (line 243), but `enableGreenhouseClimate` refuses when `field.protectedStructure === undefined` (`PREREQUISITE`). `useTransplantBatch` returns `TRANSPLANT_NOT_READY` with `enablingTool: 'manage_greenhouse action=climate'` (line 457), which cannot advance a time-based readiness window.

## Entity-specific checks

- Transplants moved to a field become real stands, not duplicated lots. **PASS (source).**
- `storageCapacityAvailable`/`binEntryAllowed` gate produce sent to storage. **PASS (source) for bin/grain paths**; greenhouse produce typically uses the postharvest/direct graded-lot path, which applies the same settled-price authority.
- Postharvest/direct channels pay graded truth. **PASS (source).**
- Recovery hints for the greenhouse transplant path. **FAIL** — see `GH-TRANSPLANT-HINT`.

## Findings

- **GH-TRANSPLANT-HINT (Low):** fix `transplants.ts#raiseTransplants` to emit `enablingTool: 'build_protected_structure'` when the field has no `protectedStructure` (and keep `manage_greenhouse action=enable` only when a structure exists but no seam); fix `useTransplantBatch#TRANSPLANT_NOT_READY` to name waiting/`raise_transplants` rather than `manage_greenhouse action=climate`.

Back to the [pack index](README.md).
