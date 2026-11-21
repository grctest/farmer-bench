# Stage 3 — Farming the leased acres

Intended behavior: leased parcels must become ordinary fields usable by `plant_field` and the work-order/scheduler path, and water-right and drainage mechanics must apply to them. `lat.md/crops#Crop development` and `lat.md/scheduler#Work orders` describe planting through work orders advanced by a capacity-bounded scheduler; `lat.md/land-water#Water rights` and `#Drainage` describe rights, well flow, irrigation energy and tile drainage as field/feature-based mechanics. `lat.md/tool-domains#Work-order tools` documents that crop-work tools bind a machine/operator or queue rather than charging a `proposed` order that never runs.

## What works now (verified, seed 1)

- The seeded leased field `F-001` is plantable with no ownership check: `plant_field {fieldId:'F-001',cropId:'corn',seedUnits:100}` → `OK` with an **active** `WO-001` bound to `operatorId:'W-owner'` and `machineId:'chisel_plow_12ft'` (P8; `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`). This closes v1 F11 / v2 F11.
- A newly created lease's field is equally usable: `create_lease {parcelId:'hill_quarter_160',...}` creates `F-002`, and the field enters the same `state.fields` list that `plant_field` targets (`leases.ts:156-169`; `nextFieldId` at `:51-61`).
- Water rights are lazily created for leased fields: `irrigate_field {fieldId:'F-001',mm:5}` resolves a `WR-F-001` right and `WELL-F-001` well on the leased parcel and returns an active irrigation work order (P5; `src/farmbench/engine/water-rights.ts:132-168`).
- The v2 water-date invariant crash is fixed: `normalizeWater` now writes `lastIrrigationDay` alongside `lastIrrigationYearIndex`, so `assertStateInvariants`/`assertSensingMarketingWaterState` stay clean after irrigation on the leased field (P5; `src/farmbench/engine/water-rights.ts:74-91`, `:89`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:404-406`). This closes v2 N2.
- Field/feature paths (soil, drainage, FSA acreage, irrigation) are feature-based, not `tenure === 'owned'`-gated, so a tenant can use them.

## Broken / missing now

- The observation field payload still exposes no `tenure` flag, so an agent cannot distinguish a leased field from an owned one in `get_fields`/`get_observation`; this matters for the tile-drainage value-leak residual (F11 residual, out of scope for a zero-improvement tenant but a guidance gap).
- `install_tile` on a leased field remains a value-destroying cost: `landMarketValueCents` ignores non-owned parcels, so tenant-funded drainage never credits NAV (`src/farmbench/engine/scoring.ts:482-492`). Out of scope for this persona (no permanent improvements), so advisory only.

## Exact fixes

- Add `tenure` to each field entry in `buildObservation` (`src/farmbench/engine/observe.ts`) so a tenant can see which fields are leased.
- If drainage is ever in scope for tenants, warn on `install_tile` for leased fields (`src/farmbench/tools/registry/field-work.ts`) or credit a capped leasehold-improvement value in NAV; neither is required for the lease-only persona.
- Keep a regression test that `irrigate_field` on `F-001` leaves `assertStateInvariants` clean (the v2 N2 fix) so a future refactor cannot reintroduce the year-without-day water state.
