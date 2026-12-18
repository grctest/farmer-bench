# Findings and fixes — The potato planter (4-row) (`potato_planter_4row`)

Ranked Critical / High / Medium / Low. Each finding names an exact file/symbol fix and a paired positive/negative regression scenario. All findings are **source-verified**; no runtime probe was performed.

## Summary

| ID | Severity | Status | Title |
|---|---|---|---|
| PP4-ZONE-CAL | **High** | Open | Default zoned plant settlement ignores the planter calibration population error |
| PP4-AUTO-LAYUP | **Medium** | Open | Night lay-up auto-charges 8,500¢ per machine on any freezing night; explicit-request path is dead |
| PP4-ORDER-RATE | Low | Open | Published work-order rate is the catalog 3 ac/h before condition scaling |
| PP4-CONFIGURE-SCOPE | Low | Open | `configure_machine`/`checkMachineConfigure` pre-check crop scope only for headers; planter scope fires only at activation |

No Critical findings (no core-loop crash, state corruption or money mint found in static traces).

---

## PP4-ZONE-CAL — Default zoned plant settlement ignores the planter calibration population error

**Severity:** High  
**Status:** Open  
**Evidence class:** source-verified.

**Claim.** On a never-calibrated or 365-day-lapsed `potato_planter_4row`, `applyCalibrationConsequences` posts `PLANTER_UNCALIBRATED` saying the pass "seeds with 12% population error; uneven-emergence penalty 1.44%", and `applyPlantCompletion` really applies `(1 − seedErrorPct)` to population and `(1 − emergencePenalty)` to seed quality. But the default opening fields carry zones (`scenario.ts#buildOpeningStripZonesForField`), and `scheduler/index.ts:2644–2677` skips whole-field `applyCropWorkOrderCompletion` whenever `deGated && deZoned`. The zonal commit `crop-zone-commit.ts#applyZoneDECommit` case `'plant'` reads `populationFactor` and `seedQuality` straight from `effectData` (lines 823–849) and never consults the planter's `calibrationDays`. The notice therefore advertises a consequence the persisted zone stand does not suffer. `crop-zones.ts#zoneStandPlanterParity` is exported as a parity authority but has **no production caller**.

**Source evidence.** `engine/machinery-system.ts#applyCalibrationConsequences` (1313–1326); `engine/crop-completion.ts#applyPlantCompletion` (906–961); `engine/scheduler/index.ts:2644–2677`; `engine/crop-zone-commit.ts#applyZoneDECommit` (780–1005, especially 823–849); `engine/crop-zones.ts#zoneStandPlanterParity` (603–625, single match in `src/`); `catalog/data/crops/potato.json#typical_final_stand_fraction: null`.

**Fix.**
1. In `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`, `case 'plant'`: resolve the planter calibration source exactly as `applyPlantCompletion` does (`order.machineId` / `configuredAttachmentId` / configured implement against `state.machinery.machines`), then multiply `populationFactor` by `(1 - planterSeedErrorPct(calibrationOverdue('planter', source?.calibrationDays?.['planter'], dayOrdinal(completedClock.yearIndex, completedClock.day))))` and multiply `effectiveSeedQuality` by `(1 - unevenEmergencePenaltyPct(seedErrorPct))`. Import both helpers from `engine/calibration.ts`.
2. Wire `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` into the zonal plant commit (assert/carry `targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi` from the order effect) so the exported authority has a live consumer; otherwise remove it as dead.
3. Extend `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` with a zoned-stage variant (`standFor` currently stages a non-zoned field, so it exercises only the whole-field branch).

**Regression scenarios.**
- **Positive:** a zoned potato field planted by a calibrated `potato_planter_4row` keeps `populationFactor = 1` and full `seedQuality` in every zone stand; a fresh calibrated purchase (stamped by `deliveredCalibrationDays`) posts no `PLANTER_UNCALIBRATED` notice.
- **Negative:** the same zoned field planted by a never-calibrated planter gets a thinner zone stand (population ≈ 0.88×, quality penalised ≈ 1.44%) and a `PLANTER_UNCALIBRATED` notice whose numbers match the stand; the calibrated-vs-uncalibrated yield potential differs in the same direction on the default zoned path.

---

## PP4-AUTO-LAYUP — Night lay-up auto-charges 8,500¢ per machine on any freezing night

**Severity:** Medium  
**Status:** Open  
**Evidence class:** source-verified.

**Claim.** `applyMachineLayUp` begins `const automatic = true;` (line 2443). With `automatic` true, every freezing night lays up *every* eligible machine automatically and posts 8,500¢ per machine; the `else` branch that requires `layUpRequested` and emits `NOT_REQUESTED` is unreachable dead code. A player who deliberately keeps the planter in service through a cold snap is charged for storage they never requested, and the documented "explicit `lay_up_machine` request" path is not the authority on the default run. The public tool itself is correct (one 8,500¢ line, explicit refusal codes), so this affects the Night path only.

**Source evidence.** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` lines 2442–2459 (`automatic`), 2460–2564 (per-machine 8,500¢ post); `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1517–1745); `lat.md/machinery-labor.md#Acquisition and auctions` (describes `lay_up_machine` setting `layUpRequested` and laying up via the shared night pass).

**Fix.** In `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, replace the hard-coded `const automatic = true` with a state/options-derived predicate (e.g. `const automatic = options.layUpAutomatically === true`) passed from `MachinerySystemOptions`/`createMachinerySystem`, and restore the `layUpRequested` gate so a machine is laid up (and charged) only when the agent explicitly requested it or an explicit automation flag is set. Keep the once-per-year protection stamp. If automatic lay-up is a deliberate product decision, delete the dead `else`/`NOT_REQUESTED` branch and document the automatic 8,500¢ charge in `lat.md/machinery-labor.md` (doc change is out of scope for this audit and must be done separately).

**Regression scenarios.**
- **Positive:** an agent calls `lay_up_machine` before a freeze → one 8,500¢ line and `laidUp` set; a later Night pass does not charge again. An agent that does not request lay-up sees `MACHINE_LAID_UP` only after its own call.
- **Negative:** a machine kept in service across a freezing night is **not** silently charged 8,500¢; either it stays working (with disclosed cold exposure) or it gets a `NOT_REQUESTED` notice naming `lay_up_machine`, with cash unchanged.

---

## PP4-ORDER-RATE — Published order rate is the catalog 3 ac/h before condition scaling

**Severity:** Low  
**Status:** Open (carried as Low by the prompt's notes, "PLANTER-01")  
**Evidence class:** source-verified.

**Claim.** `createOperationWorkOrder` publishes `areaRateAcH = catalog acres_per_hour` (3 for this planter), but `runScheduler` multiplies actual progress by `machineWorkRateFactor(machine.condition)` (0.8–0.9 at condition 40–69, 0 below 40). A worn or grounded planter therefore books more acres in the readout than it can execute, which can distort an agent's planting plan.

**Source evidence.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (696–707); `src/farmbench/engine/scheduler/index.ts:1109–1115`; `src/farmbench/engine/machinery.ts#machineWorkRateFactor` (375–382); `src/farmbench/catalog/data/equipment.json#potato_planter_4row.acres_per_hour: 3`.

**Fix.** In `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, publish both the catalog rate and a condition-scaled projection (multiply `publishedRate` by `machineWorkRateFactor(boundMachine.condition)` where a machine is bound), or rename the field to `catalogAreaRateAcH` and add `effectiveAreaRateAcH`; keep the scheduler's own scaling as the settlement authority.

**Regression scenarios.**
- **Positive:** a condition-55 planter's booking readout shows an effective rate below 3 ac/h and matches the hours the scheduler charges on the next tick.
- **Negative:** a full-condition (100) planter's readout remains 3 ac/h, unchanged from today's behavior.

---

## PP4-CONFIGURE-SCOPE — Planter crop scope is not pre-checked by `configure_machine`/`checkMachineConfigure`

**Severity:** Low  
**Status:** Open  
**Evidence class:** source-verified.

**Claim.** The prompt names `checkMachineConfigure` and `headerCoversCrop` as the `[potato]` activation validators, but `checkMachineConfigure` accepts no crop-scope argument and `configure_machine` calls `headerCoversCrop` only for a named header (lines 327–342). The `[potato]` gate actually lives in `machineCapabilityVerdict` (lines 801–828). Because that verdict is shared by activation and dispatch, the outcome is correct, but an agent configuring a planter sees no early scope feedback, and the opening `planter_8row` (empty crop scope = unrestricted) can still be configured and bound to plant potatoes. This is agent friction/authority drift, not a broken gate.

**Source evidence.** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (849–981), `#headerCoversCrop` (984–989); `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (327–366); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (801–828); `src/farmbench/catalog/data/equipment.json#starting_fleet[planter_8row].crop_scope: []`.

**Fix.** Add an optional `cropScope?: readonly string[]` and `cropId?: string` to `checkMachineConfigure`; when an attachment with `capabilities.includes('plant')` is bound and `cropId` is supplied, refuse with `CROP_SCOPE_MISMATCH` unless `headerCoversCrop(cropScope, cropId)`. In `tools/registry/machinery-configure.ts#configureMachineToolEntry`, pass the attachment's catalog `crop_scope` and the requested `cropId` for `plant` operations, so the configure step mirrors the activation gate.

**Regression scenarios.**
- **Positive:** `configure_machine` with the `potato_planter_4row` and `cropId: 'potato'` succeeds; with `cropId: 'corn'` it is refused up front with `CROP_SCOPE_MISMATCH` and `enablingTool: plant_field`.
- **Negative:** an unrelated machine without a `plant` capability, or a call with no `cropId`, behaves exactly as before (no new refusal); a generic unscoped planter remains unrestricted unless a product decision changes that policy.

---

## Resolved since prior audit (do not re-report as open)

| Prior ID | Status | Current-source evidence |
|---|---|---|
| PP-USED-NAV (prior Medium) | **Resolved** | `tools/registry/machinery.ts#buy_machine` 1175–1196 stamps used resale via `realisticResaleValueCents`; `scoring.ts:780–781` reads the same `resaleValueCents`. |
| PP-COLD-CAP (prior Medium) | **Resolved** | `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609), applied in `machinery-system.ts#applyMachineColdExposure` (2643). |
| PP-CAL-DEBT (prior Medium) | **Resolved** | `tools/registry/machinery.ts#deliveredCalibrationDays` (324–339) stamps `{planter: ordinal}` at purchase (1241–1248). |
| COMMON-06 | **Resolved** | `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` includes `recommendationId` (1367–1373). |
| COMMON-08 | **Resolved** | `tools/registry/machinery-logistics.ts#layUpToolEntry` with `NO_COVERED_STORAGE`/`SHED_FAILED` and one 8,500¢ post. |
| Invariants only at effect/tick boundaries | **Resolved** | `runner/dispatcher.ts:1618–1625` calls `assertStateInvariants` on post-invoke state. |
| F-EQ-02 (odometer realism-only) | **Resolved** | `machinery-system.ts:669–671` runs `applyMachineOdometer` unconditionally. |
| COMMON-03 alias, lead-window refusal, `[potato]` CROP_SCOPE_MISMATCH gate | **Resolved** | `dispatcher.ts#normalizeToolArgKeys` (1361); `machinery.ts#latePlantingWindowVerdict` (506–541); `machine-capability.ts#machineCapabilityVerdict` (801–828). |

Back to [index](README.md).
