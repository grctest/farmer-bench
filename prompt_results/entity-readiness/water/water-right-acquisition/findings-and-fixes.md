# Findings and fixes — water-right acquisition

Re-derived from current source; every finding is **source-verified**. No runtime probe was performed. Severity: Critical / High / Medium / Low as defined in the prompt.

## WRA-1 — High — free, non-expiring default right bypasses acquisition

- **Where**: `src/farmbench/engine/water-rights.ts#ensureFieldWater:275-284` → `#defaultRight:216-228` (25 ML, `priorityYear` only, **no** `expiresYearIndex`) → `#defaultWell:231-243`; `catalog/data/parcels.json#home_place_40` (`home_yard`); `scenario.ts#buildStartingState:707-728`; `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates:61-75`.
- **Why**: any parcel with `irrigation_pivot` or `home_yard` gets a synthesized right/well on first irrigation. The opening field `F-001` is such a parcel, so `irrigate_field` succeeds with no `buy_water_right` call, no catalog price (a domestic right costs 117,500¢) and no expiry. This defeats the persona's "acquire and keep a right before irrigating" premise and is economically exploitable.
- **Exact fix**: in `ensureFieldWater`, stop creating `defaultRight`/`defaultWell` when no `WR-<fieldId>` exists — return `undefined` (the existing `NO_WATER_RIGHT` path). If the legacy farmstead entitlement must be preserved, persist it at run creation only when explicitly configured, give it `expiresYearIndex: yearIndex + 1`, and require `buy_water_right` to renew; update `#defaultRight`/`#defaultWell` accordingly and the `land-water.md` prose that currently blesses the lazy grant.
- **Positive regression**: on opening `F-001` with no purchase, `irrigate_field`/`schedule_irrigation` → `NO_WATER_RIGHT` naming `buy_water_right`; after `buy_water_right`, the same pass succeeds with the catalog limit and expiry.
- **Negative regression**: `buy_water_right` on a non-irrigable field still succeeds; an expired purchased right still refuses with `WATER_RIGHT_EXPIRED`.

## WRA-2 — Medium — advisory capacity readouts drop the surface drought cutoff

- **Where**: `src/farmbench/tools/registry/water.ts:236-240` (`wellCapacityMm(well, field.acres, severity)`) and `src/farmbench/engine/observe-alerts.ts:3810-3818` (`wellCapacityMm(serviceWell, field.acres, droughtSeverity)`) omit the 4th `sourceType` argument.
- **Why**: `water-rights.ts#wellCapacityMm:366-384` applies the surface cutoff (zero at `0.35 + (1−reliability)·0.5`) only when given the right's `sourceType`; the live order gate and settlement do pass it, but these two readouts therefore advertise a well-style 25% cut for a surface right under drought — materially more deliverable water than the gate will allow.
- **Exact fix**: compute the field right before the capacity reduction in `get_water_status` (the `fieldRight` lookup currently at lines 258-260) and pass `fieldRight?.sourceType ?? 'well'` to `wellCapacityMm` at line 238; in `fieldDecisionProjection`, pass `serviceRight?.sourceType ?? 'well'` at line 3812.
- **Positive regression**: with a surface right and severe active drought, `get_water_status.fields[].wellCapacityMmAtAcres` and `waterService.flowPerHour` are 0, matching `WELL_CAPACITY_EXCEEDED`.
- **Negative regression**: a well right at the same severity shows the 25% cut, and a no-drought surface right shows full capacity.

## WRA-3 — Medium — queued winterisation can post the 6,000¢ fee twice

- **Where**: `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder:2499-2553` — the `status.winterised` guard reads only `field.winterisedYearIndex`, which `applyWinteriseCompletion:1232-1254` writes at completion; the `utilities`/`cash` posting at 2526-2542 happens at creation.
- **Why**: with `machineId` + `operatorId` the order is activated but not completed, so the field is not stamped. A second call before completion passes the guard and posts a second 6,000¢ debit. Dispatcher idempotency keys include round/args, so a later distinct call is not deduped.
- **Exact fix**: before posting, refuse when a non-terminal `winterise_irrigation` order already exists for the field (`state.workOrders.some(o => o.fieldId === fieldId && o.operation === 'winterise_irrigation' && !['complete','cancelled','failed'].includes(o.status))`) returning `ALREADY_CONTAINED` with `rejectionCode: 'WINTERISATION_PENDING'`; alternatively stamp a `winterisationFeeYearIndex` on the field at post time and check it. Keep the completion stamp for the burst stand-down.
- **Positive regression**: two queued `winterise_irrigation` calls in one day → first `OK`, second `ALREADY_CONTAINED`, exactly one 6,000¢ ledger pair.
- **Negative regression**: a fresh call after last year's completed winterisation posts once; a dryland field still returns `NO_IRRIGATION_SYSTEM`.

## WRA-4 — Low — expiry/acres absent from the budget view; no expiry deadline

- **Where**: `src/farmbench/engine/water-rights.ts#FieldWaterBudgetView:2114-2129` / `#fieldWaterBudgetView:2224-2256`; `observe.ts#buildObservation` deadline wall (contract/insurance/certification/lease/compliance only).
- **Why**: `get_water_status` and `fieldDecisionProjection.waterService` do expose `expiresYearIndex` (and full rights include `acres`), but the compact `get_field_status` budget row and the deadline wall do not, so an agent watching field status/opportunities gets no pre-expiry warning.
- **Exact fix**: add `readonly expiresYearIndex: number | null` and `readonly permittedAcres: number` to `FieldWaterBudgetView`, populate from `rights[0]`, and add a 60-day water-right expiry deadline row in `buildObservation` projecting `expiresYearIndex` with `enablingTool: 'buy_water_right'`.
- **Positive regression**: a right with `expiresYearIndex === yearIndex + 1` shows `yearsRemaining` in `get_field_status` and a deadline alert; irrigating after expiry → `WATER_RIGHT_EXPIRED`.
- **Negative regression**: a right with `expiresYearIndex > yearIndex + 1` shows no expiry alert; a free/legacy right without expiry reports `null` without a deadline.

## WRA-5 — Low — `get_water_status` planning arguments are not provider-advertised

- **Where**: `src/farmbench/tools/registry/water.ts:127-128, 254-273` reads `plannedMm`/`plannedAcres`; `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST:303-335` / `#readToolArgKeys:346+` narrows `get_*` schemas to identity/filter/paging keys.
- **Why**: a schema-driven provider cannot emit `plannedMm`/`plannedAcres`, so the `projectedEnergyCostCents` planning readout is unreachable through the advertised surface even though the handler implements it. Localized schema drift, not a state defect.
- **Exact fix**: either add `plannedMm`/`plannedAcres` to `READ_ARG_ALLOWLIST` and to `TOOL_ARG_KEYS_BY_NAME.get_water_status` (so `handlerArgSurfaceFor` records them), or delete the unused handler reads and the projected-energy branch if planning is not intended to be public.
- **Positive regression**: a provider call with `plannedMm: 10, plannedAcres: 20` passes boundary validation and returns `projectedEnergyCostCents`.
- **Negative regression**: an unknown key still fails validation; setting `plannedAcres` above `field.acres` clamps to `field.acres`.

## WRA-6 — Low — reclaimed-source branch unreachable and fallback cut wrong

- **Where**: `src/farmbench/catalog/data/water/water.json` (only `domestic_well`, `river_surface_right`); `src/farmbench/engine/water-rights.ts#droughtAvailabilityForSource:150-159` (unknown type fallback `1 − severity·0.25`).
- **Why**: `catalog/water.ts#waterSourceDroughtAvailability:75` publishes a 10% reclaimed cut, but no reclaimed source can be purchased, and the engine's unknown-type fallback would apply 25% if a reclaimed-typed right ever reached settlement.
- **Exact fix**: add a `reclaimed` row to `water.json` (with its own reliability/tariff) so the published 10% cut is purchasable, or remove the `reclaimed` branch from `WaterSourceLike`/`sourceType` unions; in `droughtAvailabilityForSource`, change the unknown-type fallback to `1 − severity·0.1` to match the published reclaimed curve.
- **Positive regression**: with a reclaimed source at `severity = 1`, availability is 0.9 and `selectWaterSource` can choose it when the well/surface are cut.
- **Negative regression**: well availability stays `1 − severity·0.25` and surface stays cutoff-bound.

## Resolved since prior audit (do not re-report as open)

- **WATER-B / WRA-02 (usage reset)**: resolved — `water-rights.ts#acquireWaterRight:330` carries `usedMl` (`Math.min(prior, new limit)`).
- **WATER-C / WRA-03 (surface drought cutoff)**: resolved — `wellCapacityMm` applies `right.sourceType` in both the order gate (`field-work-irrigation-gates.ts:73`) and settlement (`applyIrrigateCompletion:1800-1806`); `get_water_status` refuses a zero-capacity source at purchase.
- **WRA-01 (expiry observability)**: resolved for observability — `get_water_status` returns the full persisted rights and `observe-alerts.ts#fieldDecisionProjection:3878` publishes `expiresYearIndex`; the remaining deadline/budget-view gap is WRA-4.
- **RESOLVED-5/6**: `IRRIGATION_CAPACITY_CLAMPED` notice (requested vs deliverable mm) and caller-capacity regression refusal are present.
- **WF-02**: bounded setback producers (`withFieldSetbacks`) feed `fieldWaterSetbackCheck` at order/settlement.
- **Tariff overrides**: echoed in `ignoredArgs` at purchase and in `WATER_CALLER_INPUT_IGNORED` at settlement; price remains catalog-derived.
- **`fieldWaterBudgetView`/`frostGuardActiveOn`**: both are live readers with production callers (`observability.ts:635`, `water-operations.ts:485`).
- **`yield.ts#waterStressFactor` / `timing-curves.ts#lodgingLossFactor`**: advisory only (no production caller), as documented.
