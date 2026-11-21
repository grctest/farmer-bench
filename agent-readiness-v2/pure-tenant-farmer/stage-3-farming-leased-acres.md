# Stage 3 — Farming the leased acres (fields, work orders, water, drainage)

This stage asks whether leased parcels become fields usable by `plant_field` and work orders, and whether water rights and drainage apply to tenant ground. Design intent is in `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md#Water rights`/`#Drainage`, `lat.md/tool-domains.md`, and `lat.md/simulation.md#Tick ordering`.

## Intended behavior (lat.md)

- Planting through harvest is handled by `fieldWorkToolEntries`; work orders are proposed, bound, scheduled and completed, with per-phase capacity and machine/operator binding (`lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`; `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/scheduler/work-orders.ts`).
- Water rights cap volume and gate irrigation by field; drainage changes trafficability and blowout risk (`lat.md/land-water.md#Water rights`, `#Drainage`; `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `src/farmbench/engine/tile-drainage.ts#installTile`).
- A work-order proposal that cannot bind resources is annotated with `workOrderId` and `enablingTool: activate_work_order` so the agent sees remaining work (`lat.md/tool-domains.md`; `src/farmbench/tools/registry-work-orders.ts`).

## What works now (verified)

- **The seeded leased field is fully plantable, and owner activation is FIXED since v1.** P2: `plant_field {fieldId:'F-001',cropId:'corn',seedUnits:100}` returned an **active** `WO-001` with `operatorId:'W-owner'`, `machineId:'chisel_plow_12ft'`, `status:'active'`; `activate_work_order {id:'WO-001',operator:'owner'}` → OK `alreadyScheduled:true`. v1 reported `NO_OPERATOR` for an owner operator; the Wave B capacity/work-order fix now binds a runnable machine/operator automatically (`src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`). Planting resolves fields purely by ID with no tenure check, so leased fields work.
- **Auction-acquired leased parcels become real fields.** Winning the day-250 rent auction adds a `tenure:'leased'` parcel and a new field via `fieldForParcel` (`src/farmbench/tools/registry/land-auctions.ts`). The two paths that attach a parcel to a lease (seeded opening, auction win) both produce farmable fields.
- **Water and drainage are field/feature-based, not tenure-gated.** `ensureFieldWater` creates a right when catalog parcel features include `irrigation_pivot`/`home_yard` (`src/farmbench/engine/water-rights.ts:122-156`, `parcelSupportsIrrigation` at `:63-71`); the starting lease parcel has `home_yard`, so irrigation works. `irrigate_field` passes `parcelFeatures` from `field.parcelId` (`src/farmbench/tools/registry/field-work.ts:125-138`), and `checkIrrigationFeasibility` gates on acres/right/well capacity only (`water-rights.ts:262-342`). P6: `irrigate_field {fieldId:'F-001',mm:5}` created `WR-F-001`/`WELL-F-001` successfully.
- **Work-order gating is agent-legible.** Proposals carry `workOrderStatus`, `enablingTool`, and warnings. P2's plant WO bound a machine and owner operator without a hired worker.

## What is broken or missing now

- **`irrigate_field` commits an invalid water date (NEW N2).** The handler commits `water: feasibility.water` (`src/farmbench/tools/registry/field-work.ts:200`), which comes from `checkIrrigationFeasibility` → `ensureFieldWater` → `normalizeWater`. `normalizeWater` writes `lastIrrigationYearIndex: yearIndex` but never `lastIrrigationDay` (`src/farmbench/engine/water-rights.ts:73-81`). The state invariant `assertSensingMarketingWaterState` requires both halves of an optional date (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:404-406`, `optionalDate` at `:576-587`), so P6 produced `state.water = {..., lastIrrigationYearIndex:0}` and the assertion threw `water.lastIrrigation date is invalid`. Note the correct completion path does set both (`water-rights.ts:862-863`) — the bug is the lazy-create/normalize commitment at order time.
- **Cropland acquired by `create_lease` cannot be worked at all** — no parcel, no field (Stage 2, F1). The agent can only farm the seeded 40 acres and, from day 250, auction acres.
- **AUM/pasture leases create no field** (Stage 2, F2). `lease_pasture` appends only an agreement (`registry/leases.ts:298-350`), so grazing acres cannot be assigned to a field or worked; there is no `animalUnitMonths`→pasture-field wiring.
- **Tile drainage is a pure cost leak for a tenant.** `install_tile` capitalizes cost as an expense, and `landMarketValueCents` ignores it because the parcel is not owned (`src/farmbench/engine/scoring.ts:482-492`). A tenant pays for an improvement whose value is never credited; the tool does not warn. Permanent improvements are out of scope for this persona, so the practical guidance is to avoid them.
- **No tenure information in the field view.** `get_fields`/`get_observation` return field id/parcelId/acres/soil but not `tenure`, so an agent cannot tell owned from leased fields through the observation surface without inference.

## Exact fixes

- **N2:** in `normalizeWater` (`src/farmbench/engine/water-rights.ts:73-81`), either set `lastIrrigationDay` alongside `lastIrrigationYearIndex` (e.g. the current day passed from `checkIrrigationFeasibility`) or do not write `lastIrrigationYearIndex` until an irrigation event is actually recorded; add a regression test that `irrigate_field` on the leased field leaves `assertSensingMarketingWaterState` green.
- **F1/F2:** make `create_lease`/`lease_pasture` attach a parcel and create a field (or grazing assignment) as in Stage 2, so every leased acre is workable.
- Guard `install_tile` to warn when the field's parcel is not owned, and add `tenure` to the field payload in `src/farmbench/engine/observe.ts#buildObservation`.

See `findings-and-fixes.md` F1, F2, F11, N2. Stage 3's activation blocker from v1 is **fixed**; the remaining blockers are upstream (landless leases) and the water-date invariant.
