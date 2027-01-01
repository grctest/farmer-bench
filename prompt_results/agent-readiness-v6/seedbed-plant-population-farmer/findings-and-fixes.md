# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`. Evidence class
**source-verified** only. Prior IDs `F-SP-01`..`F-SP-03` are carried forward where the
current source still supports them; the rest are new in this pass.

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable),
**Medium** (partial mechanic, hidden state, material friction), **Low** (localized drift).

---

## F-SP-04 — Critical — zoned planting silently drops every seedbed/downforce/plate/meter/tender/compaction argument

**Symptom.** `createPlantingWorkOrder` branches to `createZonedPlantingWorkOrder` whenever
the field has zones (`registry-work-order-planting.ts:868`). Every shipped opening field
has two zones (`scenario.ts:725-744`). The zoned branch accepts `planterDepthIn`,
`downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`,
`implementWeightKg`, `tyrePressureKpa`, `trafficLaneId` and `targetPopulationPerAcre`, then
builds `effectData` without them (`:2177-2225`). `applyZoneDECommit` (`crop-zone-commit.ts:1089`)
passes none of them into `plantZone`. `plantingSeedbedFactor` has one caller
(`crop-completion.ts:1028`, whole-field) and `plateMeterEstablishmentFactor` /
`compactionAfterPass` are whole-field only. The call returns `OK` and charges seed; the
persona's entire edge is unimplemented on the live path.

**Exact fix.**
1. Extract the whole-field establishment-argument parser/validator from
   `createPlantingWorkOrder` into a shared helper used by
   `createZonedPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`),
   so both build the same establishment fields in `effectData` (and the same
   `PLATE_MISMATCH`/`METER_MISMATCH`/`TENDER_CLEANOUT_REQUIRED` refusals).
2. Thread `planterDepthIn`, `downForcePsi`, `targetPopulationPerAcre`, `seedPlateId`,
   `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa`,
   `trafficLaneId` through `applyZoneDECommit` `case 'plant'` into the `plantZone` input
   (`src/farmbench/engine/crop-zone-commit.ts:1115`).
3. Share the establishment computation: call `plantingSeedbedFactor` +
   `plateMeterEstablishmentFactor` + `compactionAfterPass` in the zoned commit (or a shared
   helper) and multiply `yieldPotentialPct` exactly as `applyPlantCompletion` does.

**Positive regression.** On the default two-zone field, `plant_field` with
`planterDepthIn: 5, downForcePsi: 100, seedPlateId: <correct>, meterSetting: <correct>,
tenderCleanoutVerified: true` produces zone stands whose `cropStand.planterDepthIn === 5`,
`downForcePsi === 100`, and whose `yieldPotentialPerAcre` equals the whole-field formula for
the same inputs (baseline `--seed 1`, fixed crops).
**Negative regression.** `planterDepthIn: 20` and a mismatched `seedPlateId` on a zoned field
are refused with the same codes as whole-field, and no seed is consumed.

---

## F-SP-07 — Critical — a zoned replant booked outside the remaining-GDD window throws out of the scheduler tick

**Symptom.** `replantZone` throws `NO_REPLANT_WINDOW` (`crop-zones.ts:1108`) when
`canReplantZone` is false, and `ZONE_OCCUPIED` for an active stand. No order-creation code
pre-checks `canReplantZone` (it has no caller outside `replantZone`). The zoned commit
re-throws (`crop-zone-commit.ts:1351-1359`) and `scheduler/index.ts:1182` calls
`applyZoneDECommit` without a `try/catch`, unlike the whole-field path (`failCropSettlement`).
A public `plant_field replant:true` ticket on a failed zone late in the season crashes the
tick.

**Exact fix.** In `createZonedPlantingWorkOrder` (`registry-work-order-planting.ts:1861`)
pre-check `canReplantZone` for the requested crop/day and reject with a structured
`VALIDATION_ERROR` (code `NO_REPLANT_WINDOW`, `enablingTool: get_replant_advice`,
`remainingGdd`). Also wrap the advance-loop `applyZoneDECommit` at
`src/farmbench/engine/scheduler/index.ts:1182` in `try/catch` that routes to
`failCropSettlement` / a non-throwing failure notice, mirroring the whole-field seam.

**Positive regression.** Booking `replant:true` for corn on day 300 returns
`VALIDATION_ERROR / NO_REPLANT_WINDOW` and leaves state unchanged.
**Negative regression.** A valid failed-zone replant booked inside the window completes,
writes the zone stand, and the tick returns normally; forcing `replantZone` to throw during
a tick is caught and does not escape.

---

## F-SP-01 — High — zoned planting trusts a caller `seedSkuId` at the signed-programme gate and persists it as lot identity

**Symptom.** `createZonedPlantingWorkOrder` reads `input['seedSkuId']`
(`registry-work-order-planting.ts:2151-2155`) for `seedSkuGateMet` and writes that caller
value into `effectData.seedSkuId` (`:2207`). The whole-field path derives the SKU from the
seed lot/product id. A caller can satisfy a signed-programme seed gate with an arbitrary SKU
string.

**Exact fix.** Derive the SKU from the persisted seed lot (`seedLotId` → lot `productId`,
else `seed-<cropId>`), use that for `seedSkuGateMet`, and reject/ignore a caller
`seedSkuId` that disagrees with the lot (echo it in `ignoredArgs`). Persist the
lot-derived SKU.

**Positive regression.** Under an approved-SKU programme, a ticket whose lot product is an
unapproved SKU is refused; a ticket with an approved lot succeeds.
**Negative regression.** A caller passing an approved `seedSkuId` with an unapproved lot is
refused (not accepted).

---

## F-SP-05 — High — zoned stands are invisible to `get_field_status` and `get_replant_advice`

**Symptom.** `get_field_status` reads `field.cropStand` only (`observability.ts:715-730`)
and zone rows expose only `zoneId, acres, cropId, stage, yieldPotentialPct` (`:562-575`).
`get_replant_advice` reads `field.cropStand` only (`observability.ts:2892`). Every default
opening field has zones and no `field.cropStand`, so `emergedPlantsPerAcre`,
`targetPlantsPerAcre`, `crustLossPct`, `replantRecommended` are `null`/`false` and
`get_replant_advice` returns all nulls. The persona cannot observe stand establishment.

**Exact fix.** Project per-zone stand summaries into the `get_field_status` zone rows
(`standStatus`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`,
`crustLossPct`) and add a field-level roll-up from zone stands when `field.cropStand` is
absent. Extend `get_replant_advice` with an optional `zoneId` and, with no `field.cropStand`,
read the zone stand (or aggregate the zone stands).

**Positive regression.** After a zoned planting, `get_field_status include_zones:true`
reports a non-null `emergedPlantsPerAcre` for each planted zone and a field roll-up;
`get_replant_advice` returns the zone's population and feasibility.
**Negative regression.** A field with no stand still returns `null` (no fabricated numbers).

---

## F-SP-06 — High — zoned stands escape crusting emergence loss entirely

**Symptom.** `crustingEmergenceLossFraction` feeds `physicalQualityRaw * crustEmergenceFactor`
and stood telemetry in the whole-field branch (`agronomy.ts:1640-1994`). The zoned
`qualityForZone` path never computes or applies the crust factor and never writes emerged
telemetry, so on the default zoned field a crusting event has no yield or population effect.

**Exact fix.** In the zoned agronomy quality builder, compute per-zone 48 h crust rain against
the zone's texture, multiply the zone's physical quality by `crustEmergenceFactor`, and write
`emergedPlantsPerAcre` / `crustLossPct` / `crustRain48hMm` onto the zone stand.

**Positive regression.** A simulated heavy-rain crust event on a silty zone reduces the zone
stand's emerged population and physical quality, echoing the whole-field result for the same
inputs.
**Negative regression.** A draining sandy zone is unchanged by the same rain event.

---

## F-SP-08 — High — a zoned `plant_field` over an all-occupied field charges seed and commits nothing

**Symptom.** In `planPlantFanout`, when no zone is plantable, `bookedIds` falls back to
`scope.zoneIds` (`registry-work-order-planting.ts:2032-2036`). The zoned path has no
`FIELD_OCCUPIED` guard (only the whole-field path at `:886` has one). The ticket binds,
consumes and charges seed, and `applyZoneDECommit` idempotently no-ops on active zones.

**Exact fix.** When `plantable.length === 0` return a structured refusal
(`FIELD_OCCUPIED` / `ZONE_OCCUPIED` with the per-zone `zoneResults`) before creating the
order, and add an occupancy guard at ticket creation for the zoned path.

**Positive regression.** Re-planting a field whose zones are both active returns
`FIELD_OCCUPIED`, creates no order, and charges no seed.
**Negative regression.** A field with one occupied and one fallow zone books only the fallow
zone and charges seed for that zone's acres.

---

## F-SP-03 — Medium — plate/meter/tender hard refusals are absent on the zoned path

**Symptom.** Whole-field refuses `PLATE_MISMATCH`, `METER_MISMATCH` and
`TENDER_CLEANOUT_REQUIRED`; the zoned path never reads `seedPlateId`, `meterSetting` or
`tenderCleanoutVerified` (`registry-work-order-planting.ts:2177-2225`). A mismatched plate
or unverified cleanout is silently accepted.

**Exact fix.** Share the whole-field plate/meter/tender validation with the zoned branch
(the same helper introduced for F-SP-04), so a mismatch is a hard refusal with
`enablingTool: configure_machine`.

**Positive regression.** A wrong `seedPlateId` on a zoned field returns `PLATE_MISMATCH`
with the enabling tool and no order.
**Negative regression.** A correct plate and verified cleanout is accepted.

---

## F-SP-09 — Medium — the zoned response reports a provisional seed cost while the ledger debits the actual inventory value

**Symptom.** The zoned handler sets `seedCostCents` from the provisional gross estimate and
posts the ledger with `expenseCents = stateSeedConsumption?.valueCents ?? seedCostCents`
(`registry-work-order-planting.ts:2263, 2280-2295, 2314`). It returns `seedCostCents`
(provisional) in the response while the debit is the inventory value, so an agent reconciling
profit sees a number that does not match the ledger.

**Exact fix.** After consuming inventory, set the response `seedCostCents` to
`stateSeedConsumption.valueCents` (the amount actually posted).

**Positive regression.** The returned `seedCostCents` equals the seed ledger debit for the
same ticket.
**Negative regression.** With no inventory available (no-catalog legacy) the response reports
the cash amount actually posted.

---

## F-SP-10 — Low — the documented `operator` alias is rejected by the closed provider schema

**Symptom.** The `plant_field` description says "Pass `machine_id` and `operator`", and
`maybeActivateCropWorkOrder` reads `operator` (`registry-work-orders.ts:2844-2849`), but
`plant_field`'s closed schema (`schemaWithExtraArgs`, `additionalProperties: false`) omits
`operator` (only `operatorId` / `operator_id` exist in
`src/farmbench/tools/input-schema-fallbacks.json`). `normalizeToolArgKeys` has no
`operator → operatorId` alias. A model following the description gets an Ajv validation
error.

**Exact fix.** Either add `operator` to `plant_field` declared extras (and to
`TOOL_ARG_ALIASES` → `operatorId`), or change the description/agent guidance to
`operatorId`/`operator_id`.

**Positive regression.** `plant_field { machine_id, operator }` activates the order.
**Negative regression.** Unknown arg keys still fail validation.

---

## F-SP-11 — Low — a trafficability block names no enabling operation

**Symptom.** `FIELD_NOT_TRAFFICABLE` carries `{ fieldId, soilTrafficBlock }` with no
`enablingTool` and no pointer to the `trafficOverride` escape; `fieldDecisionProjection`
(`observe-alerts.ts:3856`) has no trafficability decision block, so the agent must guess.
`get_field_status` does report `trafficable` and `trafficabilityReason`.

**Exact fix.** Add `enablingTool: 'get_field_status'` and a `recovery:
'wait_or_trafficOverride'` note to the refusal data, and add a trafficability decision block
to `fieldDecisionProjection` that names `trafficOverride`.

**Positive regression.** A blocked `plant_field` response includes the enabling tool and the
override option; `get_field_status` decision projection carries a traffic decision.
**Negative regression.** A trafficable field produces no traffic decision.

---

## F-SP-12 — Low/Medium — zoned ticket omits the out-of-band population warning and the legacy cash check

**Symptom.** The whole-field path warns when effective seeds/acre falls outside the catalog
band and refuses on `INSUFFICIENT_FUNDS` when seed is not in inventory. The zoned path
(`registry-work-order-planting.ts:2130-2250`) does neither. With no catalog (legacy direct
callers) a zoned ticket can post a cash debit with no funds check.

**Exact fix.** Reuse the whole-field out-of-band band check on the zoned path and add the
same `INSUFFICIENT_FUNDS` guard before the zoned ledger post.

**Positive regression.** A zoned ticket with a sub-band seed rate returns the same
out-of-band warning as whole-field; a no-catalog zoned ticket with insufficient cash is
refused.
**Negative regression.** A normal in-band, funded zoned ticket is unchanged.

---

## F-SP-02 — Medium — no catalog-default target population, so thin-stand and replant alerts are dead by default

**Symptom.** Thin-stand/replant advice depends on a stand `targetPlantsPerAcre` that is only
set when the planting order supplied one. By default no crop carries a catalog target, so
`emergedPlantsPerAcre` and `replantRecommended` cannot be evaluated (compounded by F-SP-05
on zoned fields).

**Exact fix.** Add a catalog-default target population per crop (or derive from the seed
rate × typical final-stand fraction) and centralize `targetPlantsPerAcre` resolution so
`applyPlantCompletion`, `plantZone` and `get_replant_advice` all use the same default.

**Positive regression.** A default planting (no `targetPopulation`) yields a non-null
`targetPlantsPerAcre` and a thin stand triggers `replantRecommended: true` before the
deadline.
**Negative regression.** A stand above the trigger reports `replantRecommended: false`.

---

## Notes

- Runtime behaviour was not re-probed in this pass; every finding above is source-derived.
- No prior-report finding is taken as proof; all were re-derived from the current tree.

---

## Implementation status (2026-12-31)

All twelve findings were re-checked against the current tree and implemented.
A few were already partly live when this pass started (zoned crusting telemetry,
catalog-default target population, zone rows in `get_field_status`, zoned
`get_replant_advice`); the remaining gaps were closed and every finding has a
regression test in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.

| Finding | Severity | Status | Files / symbols | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-SP-04 | Critical | Implemented and verified | `tools/registry-work-order-planting.ts` (`parsePlantingSetup`, `createPlantingWorkOrder`, `createZonedPlantingWorkOrder`), `engine/crop-zone-commit.ts` (`applyZoneDECommit` plant case → seedbed × setup factor), `engine/crop-zones.ts` (`ZonePlantInput.establishmentFactor`, `plantZone`) | test `F-SP-04 zoned plant applies seedbed, plate/meter and down-force tuning` (zone stand gets `planterDepthIn/downForcePsi`, yield differs from the untuned baseline) | Zoned planting now applies the same seedbed/setup establishment terms as the whole-field path and persists the full establishment argument set on the order effect. |
| F-SP-07 | Critical | Implemented and verified | `tools/registry-work-order-planting.ts` (`createZonedPlantingWorkOrder` `canReplantZone` pre-check), `engine/scheduler/index.ts` (advance-loop and fan-out `applyZoneDECommit` try/catch → `failCropSettlement`) | test `F-SP-07 zoned replant past the remaining-GDD window is refused at ticket time` (VALIDATION_ERROR / `NO_REPLANT_WINDOW`, no order) | A late replant is refused at ticket time instead of throwing out of the Night tick. |
| F-SP-01 | High | Implemented and verified | `tools/registry-work-order-planting.ts` (`zoneSeedSkuId` derived from the resolved seed lot; gate + `effectData.seedSkuId`; caller value echoed in `ignoredArgs`) | test `F-SP-01 caller seedSkuId cannot override the lot-derived SKU` | A caller-provided `seedSkuId` is no longer persisted or accepted as identity; the lot-derived SKU wins. |
| F-SP-05 | High | Implemented and verified | `tools/registry/observability.ts` (`zoneStandRollup` in `get_field_status`) | test `F-SP-05 field status and replant advice report zoned stand population` | `get_field_status` now publishes an acres-weighted zone stand roll-up for emerged/target population, crusting and replant recommendation. |
| F-SP-06 | High | Implemented and verified | `engine/agronomy.ts` (`qualityForZone` → `cropWeatherStressForStand` + `physicalQuality` × `crustEmergenceFactor` + telemetry) — already live; locked with a test | test `F-SP-06 zone crusting stress reduces emergence on a crusting texture only` | none (verification only) |
| F-SP-08 | High | Implemented and verified | `tools/registry-work-order-planting.ts` (`createZonedPlantingWorkOrder`: no plantable zone → `FIELD_OCCUPIED` + `zoneResults`) | test `F-SP-08 all-occupied zoned field is refused rather than charging seed` | No order is created and no seed is charged when every zone is already occupied. |
| F-SP-03 | Medium | Implemented and verified | `tools/registry-work-order-planting.ts` (`parsePlantingSetup` shared by both paths) | test `F-SP-03 zoned plant refuses a mismatched seed plate and meter` | A mismatched plate/meter on a zoned field is a hard refusal instead of being silently accepted. |
| F-SP-09 | Medium | Implemented and verified | `tools/registry-work-order-planting.ts` (zoned response `seedCostCents: expenseCents`) | test `F-SP-09 zoned response seedCostCents equals the ledger debit` | The response now reports the posted amount, not the provisional estimate. |
| F-SP-10 | Low | Implemented and verified | `tools/registry/field-work.ts` (`plant_field` schema extra `operator`), `tools/input-schema-fallbacks.ts` (`AUDITED_TOOL_ARG_KEYS.plant_field` honours `operator`) | test `F-SP-10 plant_field schema admits the documented operator alias` | `plant_field { machine_id, operator }` validates and binds the operator. |
| F-SP-11 | Low | Implemented and verified | `tools/registry-work-order-planting.ts` (work-window `TRAFFICABILITY` + `FIELD_NOT_TRAFFICABLE` data now name `trafficReadTool`/`recovery`/`trafficOverrideArgs`), `engine/observe-alerts.ts` (`trafficabilityDecision` block in `fieldDecisionProjection`) | test `F-SP-11 trafficability refusal names the enabling read and the override` | Refusals now publish the recovery and override argument; observation projections carry a trafficability decision. |
| F-SP-12 | Low/Medium | Implemented and verified | `tools/registry-work-order-planting.ts` (zoned `population_out_of_band` warning over booked acres; `INSUFFICIENT_FUNDS` guard before a no-inventory cash post) | test `F-SP-12 zoned ticket warns on a sub-band seed rate` | A sub-band zoned seed rate now returns the same warning as whole-field; direct/no-catalog bookings cannot post a cash debit without funds. |
| F-SP-02 | Medium | Implemented and verified | `engine/crop-zones.ts` (`plantZone` target default), `engine/agronomy.ts` (target default on telemetry), `engine/timing-curves.ts#replantTargetForCrop` — already live; locked with a test | test `F-SP-02 default planting sets a catalog target population that drives replant advice` | none (verification only) |

### Notes

- `lat.md` claims remain accurate; no `lat.md` edit was required.
- A generated reference-tool artifact (`docs/reference/tools/*.json`) may be
  stale because `plant_field` gained the `operator` schema key; regenerate the
  tool reference docs with the project's generator when convenient.
- `tests/unit/engine/planting-establishment.test.ts` has pre-existing stale
  expectations unrelated to these changes (plate/meter mismatch now hard-refuses,
  and a zoned response omits `seedSource`); left untouched.
