# Stage 3 — Acre removal

**Question:** does `croppingAcresForLandEnterprise` fully commit fields so agronomy skips crop development?

## What the design promises

`lat.md/land-water.md#Reconsidered land enterprises`: `croppingAcresForLandEnterprise` subtracts committed acres and `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField` makes a fully committed field skip crop development inside the agronomy tick. `lat.md/crops.md#Crop development`: `createAgronomySystem` runs the per-tick field pass.

## What exists

- `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise` (36-41): `max(0, acres − enrolledAcres)`.
- `#croppingAcresZoneIds` (43-56): keeps zones in order while their cumulative acres fit the croppable remainder.
- `src/farmbench/engine/agronomy.ts#croppingFractionForField` (1233-1241) and `#cropFullyCommittedForField` (1245-1252); the agronomy tick skips a field when `energyUse`, `cropFullyCommittedForField`, a pond or a conservation-restricted lease applies (1332-1339).
- `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder` (33-54), used by `#planPlantFanout` (192-215) and `#planHarvestFanout` (269-294) only when the caller supplies `croppingAcresField`.
- `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` calls `planPlantFanout` at 1946-1959 without `croppingAcresField`; `src/farmbench/tools/registry-work-order-harvest.ts` calls `planHarvestFanout` at 700-705 with four arguments only.

## What works

- Full easement enrollment is a real skip: `enterpriseUse` is stamped, `cropFullyCommittedForField` is true, and the agronomy tick returns the field untouched (no GDD, no pest pressure, no soil flux).
- Whole-field planting on a fully committed field is refused with `PRECONDITION_FAILED` and `enablingTool: 'terminate_land_enterprise'` (probe: confirmed on the 40-acre full easement).
- The zone-level helpers themselves are correct and unit-pinned (`tests/land-enterprise-gates.test.ts`): croppable acres are respected when the field is supplied.

## What is broken or missing

1. **The acre gate has no live caller.** `croppingAcresField` is never supplied by any production caller (grep: only `zone-fanout.ts` internals and tests). Since every run has zones (`SPATIAL_DEFAULTS` zones on), planting and harvest go through the zoned paths, and those paths never enforce the croppable remainder. The protective wiring exists but is dead.
2. **Partial enrollment changes no crop development.** `croppingFractionForField` has no production caller (only `tests/land-enterprise-gates.test.ts`), and `cropFullyCommittedForField` requires `enterpriseUse`, which partial enrollment does not set. A field with 39.99 of 40 acres enrolled develops exactly like an unenrolled field.
3. **Harvest is not gated by `enterpriseUse` at all.** Only planting checks it. If a stand was planted (or already mature) before the easement, `harvest_field` still runs on an enrolled field; the easement payment and the crop sale can both land. The agronomy skip freezes development but does not remove the stand.
4. **Pasture is not gated either.** `src/farmbench/tools/registry/field-work.ts#manage_pasture` (action `assign`) validates through `src/farmbench/engine/housing.ts#validatePastureAssignment` (572-604), which checks `cropStand` and `energyUse` but not `enterpriseUse`, so a fully enrolled field can keep grazing while collecting the easement.
5. **The skip is all-or-nothing.** There is no proportional suppression for a partially enrolled field, even though `croppingAcresZoneIds` exists to express exactly that.

## How to fix

- Pass `croppingAcresField: field` into `planPlantFanout` in `createZonedPlantingWorkOrder` and into `planHarvestFanout` in the harvest handler, so the acre gate is live on the realism path.
- In `createPlantingWorkOrder` / the zoned path, treat any positive `enrolledAcres` as a partial commitment: either refuse orders whose acres exceed `croppingAcresForLandEnterprise(field)`, or scale the booked acres down and report it.
- Gate `harvest_field` on `enterpriseUse` (or on `croppingAcresForLandEnterprise` for the requested acres), or explicitly document that an existing stand may be harvested.
- Add the same `enterpriseUse` check to `validatePastureAssignment` in `src/farmbench/engine/housing.ts` that the pond and perennial builders already have.
- Add a regression test proving a 39.99-acre easement refuses (or reduces) a subsequent plant.

## Evidence

- `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise`, `#croppingAcresZoneIds`.
- `src/farmbench/engine/agronomy.ts#croppingFractionForField`, `#cropFullyCommittedForField`, tick skip at 1332-1339.
- `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder`, `#planPlantFanout`, `#planHarvestFanout`.
- `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (1946-1959); `src/farmbench/tools/registry-work-order-harvest.ts` (700-705).
- Fixed-seed probe (seed `1`): 39.99-acre easement → `enterpriseUse` absent and `plant_field` reached seed validation instead of the land gate; 40-acre easement → `PRECONDITION_FAILED` with `enablingTool: terminate_land_enterprise`.
