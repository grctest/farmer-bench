# Stage 3 — Cropping stop

## Verdict

**Partially functional** (source-verified). A full-field conservation easement
sets `field.enterpriseUse='conservation_easement'` and stops agronomy
development; planting, energy conversion, perennial-block establishment, pond
construction, contractor planting and livestock-enterprise paths check
`enterpriseUse`. Hunting leases do **not** set the flag and leave cropping
untouched. A **partial-acre** conservation easement does not stamp
`enterpriseUse`, so the entire field continues to develop, plant and harvest at
full acreage (CF-01). The harvest path has no `enterpriseUse` gate at all (CF-05).

## Evidence matrix

| Gate | Tool / action | Registration / availability | Handler → engine mutation | Night caller | Persisted / invariant | Observation / ledger | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Set restriction | `enroll_land_enterprise` | order 158, `M/A/E` | `enrollLandEnterprise`: `committed = croppingAcresForLandEnterprise({acres, enrolledAcres}) <= 0`; sets `enterpriseUse` only for `restrictsCropping` and `committed` | — | `field.enterpriseUse`, `field.enrolledAcres` | status view `enrolledAcresByField` | `enrollLandEnterprise` (`land-enterprises.ts:307-323`) | source-verified |
| Agronomy skip | tick system | always registered (`createStandardSystems`) | `createAgronomySystem` field map returns the field untouched when `field.energyUse !== undefined \|\| cropFullyCommittedForField(field) \|\| pondFieldIds.has(...) \|\| conservationFieldIds.has(...)` | every tick, both day phases and night | field unchanged | — | `cropFullyCommittedForField` (`agronomy.ts:1271`), tick gate (`agronomy.ts:1364-1367`) | source-verified |
| Zoned agronomy skip | tick system | zone path | second guard uses the same `cropFullyCommittedForField`; croppable zone ids from `croppingAcresZoneIds` | every tick | zone rows only advanced if inside croppable set | — | `agronomy.ts:2125-2145` | source-verified |
| Whole-field planting gate | `plant_field` (`createPlantingWorkOrder`) | `field_work`, `M/A/E` | rejects `enterpriseUse !== undefined` with `PRECONDITION_FAILED`, `enablingTool:'terminate_land_enterprise'`; then requires `acres === field.acres` | — | no order created | — | `createPlantingWorkOrder` (`registry-work-order-planting.ts:685-697`, `977-985`) | source-verified |
| Zoned planting gate | `plant_field` zoned path | same | calls `planPlantFanout` **without** `croppingAcresField`; no `enrolledAcres` check | — | — | — | `registry-work-order-planting.ts:2007`; `planPlantFanout` (`zone-fanout.ts:192`) | source-verified |
| Harvest gate | `harvest_field` | `field_work` | no `enterpriseUse` or `enrolledAcres` check anywhere | — | — | — | `registry-work-order-harvest.ts:585`; grep of `enterpriseUse` in harvest/ops | source-verified |
| Hunting lease | `enroll_land_enterprise` | same | `restrictsCropping:false` → field map skipped, no `enterpriseUse`, no `enrolledAcres`; agronomy and planting run normally | — | — | — | `LAND_ENTERPRISES.hunting_lease` (`land-enterprises.ts:69-77`), `enrollLandEnterprise:307` | source-verified |
| Other enterprises | finance/conversion/perennial/pond | `M/A/E` | block `enterpriseUse` in `diversified-enterprises.ts:849`, `perennial-blocks.ts:426`, `animal-enterprises.ts:397`, `hire-contractor.ts:326` | — | — | — | `convertFieldToEnergy`, `establishPerennialBlock`, `createFishPond` | source-verified |

## Trace

1. `enrollLandEnterprise` computes `enrolledAcres` and, only when
   `profile.restrictsCropping && croppingAcresForLandEnterprise(...) <= 0`,
   writes `enterpriseUse: 'conservation_easement'`.
2. The full-field condition is `cropFullyCommittedForField(field)` =
   `field.enterpriseUse !== undefined && croppingAcresForLandEnterprise(field) <= 0`.
   The agronomy tick returns early on it in both the whole-field and zoned
   passes, so no GDD, soil flux, pest pressure or quality update runs.
3. The whole-field planting tool rejects any `field.enterpriseUse !== undefined`.
   Because a partial easement leaves `enterpriseUse` undefined, the whole field
   plants, and `acres === field.acres` is enforced, so the field's full acreage
   enters production while the agent is paid on the enrolled acres.
4. The registry helper `rejectOversizedCroppingOrder` /
   `planPlantFanout({..., croppingAcresField})` exists but has **no live caller**
   from the planting or harvest tool. `croppingFractionForField` is also called
   only from tests. The zoned agronomy pass uses `croppingAcresZoneIds`, but the
   field-level whole-field crop stand is never scaled by the croppable fraction.
5. The harvest tool has no `enterpriseUse` gate, so a stand that was planted
   before enrollment (or a partial-enrollment field) still harvests.

## Gaps

- **CF-01 (High)**: partial-acre enrollment leaves the whole field croppable,
  developable and harvestable. The status read advertises `croppableAcres =
  acres - enrolledAcres` while the planting path never checks it. Fix: make
  `enrolledAcres` the stand acreage basis (scale planted/harvested acres or
  refuse orders above croppable acres) and gate harvest on it; or reject partial
  enrollments outright with a clear code.
- **CF-05 (Medium)**: enroll does not check for a standing crop / pending crop
  orders, and harvest does not check `enterpriseUse`; an agent can plant, enroll,
  then harvest. Fix: refuse enrollment when `field.cropStand !== undefined` or a
  live crop order exists, and gate harvest on `enterpriseUse`/`enrolledAcres`.
- **CF-09 (Low)**: `croppingFractionForField`, `rejectOversizedCroppingOrder`,
  `zonesWithinCroppingAcres` and the `croppingAcresField` parameter of
  `planPlantFanout` have no production caller (tests only).
- Runtime probe: not performed.
