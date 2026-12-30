# Stage 3 — Acre removal

Question for this stage: *does `croppingAcresForLandEnterprise` fully commit fields so
agronomy skips crop development?*

## What works (`runtime-probed`, seed 1)

- Full enrolment sets `field.enrolledAcres = field.acres` **and**
  `field.enterpriseUse = 'conservation_easement'`
  (`src/farmbench/engine/land-enterprises.ts:307-321`).
- `cropFullyCommittedForField` (`src/farmbench/engine/agronomy.ts:1194`) is true for a fully
  committed field, and `createAgronomySystem` returns the field untouched (no GDD, no pest
  pressure) at `agronomy.ts:1289`.
- `plant_field` refuses a fully committed field before any seed is booked:

```
plant_field {fieldId: "F-001", cropId: "corn", acres: 40, seed_units: 34000, frostOverride: true}
  -> PRECONDITION_FAILED { fieldId: "F-001", enterpriseUse: "conservation_easement",
                           enablingTool: "terminate_land_enterprise" }
```

  (`src/farmbench/tools/registry-work-order-planting.ts:685-695`).
- `croppingAcresForLandEnterprise` (`land-enterprises.ts:36`) and `croppingAcresZoneIds`
  (`:43`) compute the residual acreage correctly.

## What is broken or missing

### F3 — partial enrolment is free cash; committed acres stay in cropping

Nothing removes partially committed acres from cropping:

1. `enrollLandEnterprise` only writes `field.enterpriseUse` when the *whole* field is
   committed (`croppingAcresForLandEnterprise(...) <= 0`), so a 39/40-acre easement leaves
   `enterpriseUse` undefined (`src/farmbench/engine/land-enterprises.ts:307-321`).
2. `createPlantingWorkOrder` refuses on `field.enterpriseUse !== undefined` only
   (`src/farmbench/tools/registry-work-order-planting.ts:685`).
3. The one acre-aware gate, `ACRES_EXCEED_CROPPABLE` in
   `rejectOversizedCroppingOrder` (`src/farmbench/engine/zone-fanout.ts:33`), is never armed
   in production: `planPlantFanout` is called without `croppingAcresField`
   (`registry-work-order-planting.ts:2007`) and `planHarvestFanout` likewise
   (`registry-work-order-harvest.ts:585`). `zonesWithinCroppingAcres` (`zone-fanout.ts:56`)
   has no caller at all.
4. `croppingFractionForField` (`src/farmbench/engine/agronomy.ts:1182`) has no production
   caller: the agronomy tick advances the whole field, not `croppingAcres/field.acres`.

Runtime proof (`probes/probe-hunting-lease-partial.ts`, seed 1):

```
enroll_land_enterprise {acres: 39}  -> OK, amountCents 253500,
                                       enterpriseUse null, enrolledAcres 39
enroll status row                   -> { enrolledAcres: 39, croppableAcres: 1 }
plant_field {acres: 40}             -> reaches INSUFFICIENT_INVENTORY (order accepted),
                                       never ACRES_EXCEED_CROPPABLE
```

The audit also confirmed a unit test pins this behaviour:
`tests/land-enterprise-gates.test.ts` — "partial enrollment does not scale per-field crop
development" asserts the partial field has the same GDD as an unenrolled field. That test
documents the current design, so the fix must change the test with the engine.

Economic impact on seed 1: 39 acres of easement banks `253,500c` while the same 40 acres can
still be planted and harvested — the easement becomes a free subsidy rather than a land-use
trade.

Fix (exact):

- `src/farmbench/engine/land-enterprises.ts:307-321` — set `enterpriseUse` whenever
  `enrolledAcres > 0` (or add a `croppingRestricted` boolean seam used by the planting gate),
  keeping `croppingAcresForLandEnterprise` as the acreage authority.
- `src/farmbench/tools/registry-work-order-planting.ts:685` and
  `registry-work-order-harvest.ts` — refuse when
  `croppingAcresForLandEnterprise(field) <= 0` **or** requested acres exceed croppable acres
  (`rejectOversizedCroppingOrder`), on both standard and zoned paths.
- `src/farmbench/engine/agronomy.ts:1289` — multiply per-field crop development / yield by
  `croppingFractionForField(field)` so partial easement acres cannot be cropped.
- Update `tests/land-enterprise-gates.test.ts` accordingly.

### Note — hunting lease correctly does not restrict cropping

`LAND_ENTERPRISES.hunting_lease.restrictsCropping === false`, so no `enterpriseUse` is set
and planting stays open. That matches `lat.md/land-water.md#Reconsidered land enterprises`.
