# Findings and fixes — The 8-row planter (`planter_8row`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive and negative regression scenario. All findings are **source-verified** static conclusions; none is runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| PL8-ZONE-CAL | High | Open | Zoned plant completion bypasses planter calibration, precision-meter and compaction consequences |
| PL8-USED-NAV | Medium | Open | Used purchase mints NAV far below its price (USED-BASIS) |
| PL8-NEW-CAL-DEBT | Medium | Open (narrowed) | Opening-fleet planter is calibration-overdue from day 0; `buy_machine` path now stamps calibration |
| PL8-IMPL-WEIGHT-RATE | Medium | Open | Bound planter condition does not slow planted acres on a tractor-bound order |
| PL8-CAL-REPEAT | Low | Open | Recalibrating within the interval recharges the 1 h labour cost |

---

## PL8-ZONE-CAL — Zoned plant completion bypasses planter consequences

**Severity:** High (advertised capability dead / materially misleading; core-loop seam)
**Status:** Open
**Claim.** The default opening fields carry two zones (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`, called in `buildStartingState`) and `SPATIAL_DEFAULTS` enables zones. `plant_field` therefore routes to `createZonedPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:828`). On completion, `src/farmbench/engine/scheduler/index.ts#runScheduler` (lines 2644–2706) detects `deGated && deZoned` for `plant` (a member of `ZONE_DE_OPS`) and calls `applyZoneDECommit` per zone, **skipping** `applyCropWorkOrderCompletion` → `applyPlantCompletion`. `applyZoneDECommit`'s plant case (`src/farmbench/engine/crop-zone-commit.ts:780–1004`) calls `plantZone`/`replantZone` with `effectData.populationFactor` and `effectData.seedQuality` straight from the booking, and applies no compaction. `applyFieldOperationCompletion` returns state unchanged for `plant` (`src/farmbench/engine/crop-operations.ts:1656–1665`), and `applyCalibrationConsequences` only emits `PLANTER_UNCALIBRATED` for plant (`src/farmbench/engine/machinery-system.ts:1313–1326`) without mutating the order's effect data. Net effect: on the default zoned fields, an overdue planter plants the same requested population and quality as a freshly calibrated one, `precision_seed_meter` gets no establishment bonus (`src/farmbench/engine/crop-completion.ts:966–984`), and stamped/catalog implement weight produces no compaction uplift (`src/farmbench/engine/crop-completion.ts:1183–1254`). The notice tells the agent the stand was degraded when it was not.

**Evidence.** Source-verified across the completion router, the zoned plant commit, the whole-field plant completion, the calibration notice and the opening-zone builder. `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` is exported but has no live production caller, so it is not a substitute consumer.

**Fix.** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`case 'plant'`): resolve the bound implement/planter from `progressed.order` state exactly as `applyPlantCompletion` does (`configuredAttachmentId`/`machineId`/`attachmentId`), compute `calibrationOverdue('planter', implement.calibrationDays?.['planter'], ordinal)`, `planterSeedErrorPct` and `unevenEmergencePenaltyPct`, and fold them into the `populationFactor` and `seedQuality` passed to `plantZone`/`replantZone`; apply `compactionAfterPass` with the stamped/catalog `implementWeightKg` to the field before `writeZones`; apply the `precision_seed_meter` establishment factor when `configure.installedOptions` includes it. Alternatively, stamp the calibration-derived population/quality penalty into `WorkOrderEffectData` at activation so both whole-field and zoned completions consume one authority. Reuse `zoneStandPlanterParity` as the assertion authority. Do not also apply the penalty in `applyPlantCompletion` for zoned orders — keep one writer.

**Regression scenarios.**
- Positive: A 2-zone opening field planted with an overdue 8-row planter yields lower emerged population and seed quality than the same field planted after `calibrate_equipment {kind:'planter'}`; a fitted `precision_seed_meter` raises establishment and stamped implement weight raises field compaction.
- Negative: A calibrated planter on the same zoned field matches the requested population exactly, a second zone completion is a no-op (no double penalty/compaction), and the whole-field (unzoned) path still applies the penalty exactly once with no second charge.

---

## PL8-USED-NAV — Used purchase mints NAV far below its price (USED-BASIS)

**Severity:** Medium (economically material, documented caveat)
**Status:** Open
**Claim.** `src/farmbench/tools/registry/machinery.ts#buy_machine` mints a used planter at condition 58 / 2,000 h with `fullConditionValueCents = purchase_price_cents` (1,800,000¢) and `resaleValueCents = realisticResaleValueCents(...)`. `src/farmbench/engine/machinery.ts#realisticResaleValueCents` → `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts:122`) applies condition 0.58, `wear = min(0.6, 2000/5000) = 0.40`, `aging = min(0.4, 2*0.05) = 0.10`, haircut 0.25: `1,800,000 × 0.58 × 0.50 × 0.75 ≈ 391,500¢`. The agent pays 945,000¢ and books about 391,500¢ of machinery NAV — a ~553,500¢ first-day NAV drop that is neither a cash double-post nor a second condition factor, but is materially below the purchase price.

**Evidence.** Source-verified arithmetic; committed-artifact catalog prices. `scoreFarmRun` counts `machine.resaleValueCents` in the machinery bucket (`src/farmbench/engine/scoring.ts:780`), so the drop reaches scored NAV.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` and the used-unit stamp at `src/farmbench/tools/registry/machinery.ts#buy_machine` (lines 1162–1196): give in-run purchases a transaction-cost basis distinct from the forced-liquidation appraisal (e.g. stamp acquisition NAV at paid price net of a single disclosed used-market haircut, and apply hours/age haircut only as condition changes), or publish the drop explicitly through `get_machinery_status` / the buy receipt so the agent can plan around it. Keep `sell_machine`/auction settlement on one consistent basis.

**Regression scenarios.**
- Positive: Buying a used planter at 945,000¢ and immediately selling it reconciles cash and NAV exactly once, with the price/NAV gap matching a published, disclosed used-market basis.
- Negative: No ledger line or NAV bucket double-counts the purchase; a new unit at 1,800,000¢ does not inherit the used 0.40/0.10/0.25 haircut at acquisition.

---

## PL8-NEW-CAL-DEBT — Opening-fleet planter is calibration-overdue from day 0

**Severity:** Medium (hidden state / material agent friction; prompt-designated remaining caveat)
**Status:** Open (narrowed from the prior report)
**Claim.** `src/farmbench/engine/scenario.ts:587–620` builds the condition-65 opening planter without a `calibrationDays` stamp. `src/farmbench/engine/calibration.ts#calibrationOverdue` treats a missing stamp as never calibrated, so the opening planter is overdue on day 1 and its first whole-field plant is penalised until the agent spends the 1 h `calibrate_equipment` call. **Source update vs the prior report:** `buy_machine` now stamps `calibrationDays = {planter: ordinal}` at acquisition via `deliveredCalibrationDays` (`src/farmbench/tools/registry/machinery.ts:315–339, 1238–1248`), so a literally *new purchased* planter is no longer overdue from day 0; the caveat now applies to the starting-fleet unit. **And** because of PL8-ZONE-CAL the penalty is skipped on the default zoned fields, so the friction is currently observable only on unzoned fields.

**Evidence.** Source-verified; prompt note records NEW-CAL-DEBT as Medium. Not runtime-probed.

**Fix.** `src/farmbench/engine/scenario.ts` opening-machine construction (or `src/farmbench/engine/state/opening-scenarios.ts`): stamp `calibrationDays: { planter: dayOrdinal(0, 1) }` on the opening planter (and other calibration-bearing opening kit), matching `buy_machine`'s delivered-calibration rule; alternatively publish an explicit `CALIBRATION_REQUIRED` observation for the fleet unit so the agent is told before the first plant.

**Regression scenarios.**
- Positive: The opening-fleet planter starts calibrated (or its status names `calibrate_equipment` before first use), and its first whole-field plant matches the requested population.
- Negative: An actually overdue planter still thins population and lowers quality, so the fix cannot erase the calibration mechanic.

---

## PL8-IMPL-WEIGHT-RATE — Bound planter condition does not slow planted acres

**Severity:** Medium (partial mechanic)
**Status:** Open
**Claim.** `src/farmbench/engine/scheduler/index.ts#runScheduler` multiplies productive hours by `machineWorkRateFactor(machine.condition)`, and by a second `machineWorkRateFactor` for `conditionScalingAttachment` only when the operation is `till` or `weed` (lines 1014–1023). For `plant`, the bound planter is a tractor attachment, so its condition in the 40–69 band (factor 0.8–0.9) never reduces acres completed; only the tractor's condition does. The planter *does* ground the order below 40 via `machineCapabilityVerdict`, and `machinePhysicsForOrder` exposes an attachment `conditionFactor` (`src/farmbench/engine/crop-operations.ts:436–438`) but it is consumed only by till service effects, not plant acres.

**Evidence.** Source-verified call-graph search of `machineWorkRateFactor` and `conditionFactor`.

**Fix.** `src/farmbench/engine/scheduler/index.ts#runScheduler`, the `conditionScalingAttachment` derivation (line 1014): add `order.operation === 'plant'` to the operations whose non-power-unit attachment scales productive hours (resolve the planter through `configuredAttachmentId` / `machine.attachmentId` exactly as `machineCapabilityVerdict` does). Keep the self-referential exclusion so a planter bound as the machine itself is not double-counted.

**Regression scenarios.**
- Positive: A condition-50 planter attached to a condition-100 tractor completes fewer planted acres in one phase than a condition-100 planter on the same tractor.
- Negative: A grounded (condition <40) planter still refuses the order with `MACHINE_OUT_OF_SERVICE`, and unattached/legacy plant orders keep their existing rate.

---

## PL8-CAL-REPEAT — Recalibrating within the interval recharges the 1 h labour cost

**Severity:** Low (localized helper drift)
**Status:** Open
**Claim.** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` always accrues `CALIBRATION_WORKER_HOURS.planter = 1` and restamps `calibrationDays[kind]` to the current ordinal. There is no guard against a second calibration inside the 365-day interval, so two same-day calls charge two hours and push `nextDueDay` forward, contrary to the advertised "once per interval" cadence.

**Evidence.** Source-verified in the handler body (lines 204–311).

**Fix.** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`: refuse (or return an idempotent `OK` without re-accruing pay) when `!calibrationOverdue(kind, machine.calibrationDays?.[kind], ordinal)`, echoing the stamp and `nextDueDay` in the result; keep the explicit lay-up/frozen gates.

**Regression scenarios.**
- Positive: First calibration charges 1 h; an immediate repeat is a no-op with the same stamp and no second pay accrual.
- Negative: After the 365-day interval (or a missing stamp) calibration still charges exactly 1 h and restores the population.

---

## Resolved since prior audit

These were open or historical in the prior pack / earlier audits and are **verified current source** — do not re-report as open:

- **PL8-COLD-CAP** (prior Medium, "no annual cap on cold-exposure condition loss"): resolved — `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` and `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 2643) return early once 6 charged exposures have accrued in the year. Per-night loss is `min(8%, …)` in `machineColdExposureLossPct`.
- **PL8-OPTION-ONLY** (prior Medium, "no-till planting only through a factory option"): not reproduced. `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` forbids `till`/`plow` on `no_till` fields; `plant` has no no-till refusal. `no_till_coulter` (250 kg / 45,000¢) and `precision_seed_meter` (40 kg / 85,000¢) are real `plant`-capability options (`src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`) whose weight/establishment effects are live in `applyPlantCompletion` on unzoned fields (see PL8-ZONE-CAL for the zoned caveat).
- **COMMON-06** — `recommendationId` is admitted by `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` for `buy_machine` with the snake_case alias normalized.
- **COMMON-08** — `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and posts one 8,500¢ ledger line.
- **Invariants only at effect/tick boundaries** — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts` (line 1620) and on every `runTick` (default `validate: true`).
- **F-EQ-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional per-phase pass (line 671) in every ruleset.
- **planter stand/options and planter-opt** — `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` reads the bound implement calibration stamp; `calibrate_equipment` accrues 1 h as labour pay (unzoned path).
- **CAP-OBS** — `get_machinery_status` publishes `workingWidthM`, `workingSpeedKph` and `acresPerHour` (`src/farmbench/tools/registry/machinery.ts:685–687`).
- **NEW-CAL-DEBT (purchase form)** — `buy_machine` stamps `calibrationDays` at delivery; the remaining opening-fleet form is PL8-NEW-CAL-DEBT above.

**Not re-probed:** no fixed-seed dispatcher run was performed. These resolutions are source-verified, not runtime-probed.
