# Stage 4 - Zone blocks: do per-zone legal mirrors add to the decision?

## Intended behavior

`lat.md/tool-domains#Work-order tools` says `checkZoneSprayBlocks` "adds zone blocks" and `BLOCKING_LABEL_REASONS`/`isBlockingLabelReason` pin the rejection taxonomy. The comment in `work-order-label-checks.ts:217-225` describes a *legal-mirror* set that refuses a zoned spray rather than merely pricing it, while off-label rates stay on the BOOK path.

## What works now

- `checkZoneSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:262-380`) evaluates the full reason scan independently per target zone, with per-zone annual rate from `plot?.sprayRateByProduct` falling back to the field rate (`:315-356`), and returns one block per `(zoneId, reason)`.
- It is genuinely wired into creation: in `realism_v1` with a zoned order, `createSprayWorkOrder` calls it and returns `LABEL_VIOLATION` with a `blocks` array when anything fires (`src/farmbench/tools/registry-work-orders.ts:1034-1079`).
- Seed-1 probe: created a run with `rulesetId: 'realism_v1'`, called `soil_test` with `samplingMode: 'precision_grid'` to obtain zones, ordered 100 L, then:
  - `spray_field` with `zones: ['Z-01']` and no legal context -> `OK`, work order active.
  - same call plus `distanceToSensitiveM: 1` -> `LABEL_VIOLATION`, `blocks: [{zoneId:'Z-01', reason:'BUFFER'}]`.
  - same call plus `hoursSinceApplication: 1` -> `LABEL_VIOLATION`, `blocks: [{zoneId:'Z-01', reason:'REI'}]`.
- PLANT_BACK is correctly skipped when elapsed days are unknown (`plantBackKnown` at `:330` and the guard at `:368`), avoiding the whole-field false positive.

## What is broken or missing now

- The block path exists **only** when `state.runConfig.rulesetId === 'realism_v1'` *and* a `zones`/`zoneId` argument is supplied (`registry-work-orders.ts:1034-1037`). The default `standard` persona never reaches it.
- Only four reasons block: `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`:226-232`). WIND_SPEED, DRIFT_OFF_TARGET, POLLINATOR, STAGE_CUTOFF, CROP_UNLABELED, STAGE_WINDOW, MAX_RATE, ANNUAL_RATE, and RUP_UNCERTIFIED are explicitly priced, not refused - the opposite of the persona's expectation for "illegal" applications.
- The legal context is caller-supplied. Because observation does not publish distance-to-sensitive, REI, or plant-back elapsed time (stage 1), the agent must guess the very arguments that trigger the block; `field.distanceToWaterM` is only a fallback when no explicit value is passed (`work-order-label-checks.ts:319-320`).
- **Zone acreage bug (NEW):** in the probe, `soil_test` produced `managementZones` of 13.333 acres each and `field.zones` with a single 40-acre realism zone also named `Z-01`. `acresForZoneCreate` resolves through `resolveZoneRequest`, whose `lookupAcres` prefers `field.zones` (`src/farmbench/tools/registry-work-order-zones.ts:218-224`), so the zoned spray booked `acres: 40` and `zones: [{id:'Z-01', acres:40}]` - three times the intended zone area and product consumption. A direct probe of `acresForZoneCreate(field, {zones:['Z-01']})` returned `{acres: 40, zoneAcres: 40}` while `managementZones` was 13.333.

## Exact fixes

1. Change `lookupAcres` in `registry-work-order-zones.ts#resolveZoneRequest` to disambiguate zone namespaces (e.g. prefer `managementZones` when the id came from a `precision_grid` test, or namespace realism zone ids like `RZ-01`) so a zoned spray books only its own acres; add a regression test asserting inventory consumption equals zone acres.
2. Publish the legal context in `buildObservation`/`get_field_status` and have `createSprayWorkOrder` derive `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, and `distanceToSensitiveM` from state when the caller omits them, instead of leaving them unevaluable.
3. Offer a `legalMirror: true` opt-in for `standard` whole-field sprays that applies the same four blocking cuts, so legality does not depend on purchasing realism spatial data.
4. Document explicitly in `spray_field` which label reasons block and which are priced, and include the blocking reason set in the rejection `data` for discoverability.
