# Findings and fixes — pull-type sprayer (60 ft)

All findings are **source-verified** from current `src/`; none is runtime-probed. Severity: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

Counts: **Critical 1 · High 4 · Medium 5 · Low 4**.

---

## SPS-60-01 — Critical — Sprayer wear, breakdown and calibration consequences are applied to the bound machine, not the attached sprayer

**Reality.** For a `spray` order, `order.machineId` is the power unit auto-bound by `bindRunnableCropWorkOrder` (`tools/registry-work-order-zones.ts:269-340`) — the alphabetically-first free machine (e.g. `chisel_plow_12ft`). The sprayer is recorded only in `effectData.sprayerMachineId` or `configuredAttachmentId`. The machinery Night pass applies `applyMachineWear`, `breakdownHazard`, fuel and `applyCalibrationConsequences` exclusively to the machine found by `order.machineId` (`engine/machinery-system.ts:159-166, 218-259, 297, 637-644`). Consequently `machineWorkRateFactor(machine.condition)` at `engine/scheduler/index.ts:598-602` also uses the tractor/other machine. When the sprayer is the attached implement — the intended tractor-fed configuration — its condition, engine hours, resale, breakdown, grounded state and 180-day calibration debit **never change from spraying**. This blocks the advertised wear/calibration/breakdown life cycle for this entity.

**Fix.** In `engine/machinery-system.ts`, resolve the *working implement* for each active order before the per-machine loop: prefer `order.effectData.sprayerMachineId`, then `order.configuredAttachmentId`, then `machine.attachmentId`; apply wear/breakdown/calibration to that `MachineState` (and keep fuel/wear on the tractor where appropriate). In `applyCalibrationConsequences` (`:637-644`), look up that resolved sprayer machine and read `calibrationDays.sprayer` from it. Mirror the same resolver in `engine/scheduler/index.ts:598-602` so `machineWorkRateFactor` uses the sprayer's condition.

**Regression — positive:** calibrate a sprayer, let 180 days lapse, run a spray order with the sprayer attached to a 75 hp tractor; assert the sprayer's `calibrationDays.sprayer` is read, `SPRAYER_UNCALIBRATED` posts and its condition/hours move. **Negative:** a freshly calibrated sprayer attached to the same tractor posts no calibration waste and its condition changes only by the expected wear.

---

## SPS-60-02 — High — 75 hp tractor floor and tractor+implement binding are not enforced on the live spray path

**Reality.** `checkMachineConfigure` correctly rejects power < `required_power_hp` (`engine/machinery.ts:463-497`), but it is called only when an `attachmentId` argument is supplied (`tools/registry-work-order-activation.ts:146-149, 852-869`; `tools/registry/machinery-configure.ts:143-160`). Auto-binding passes only `machineId`/`operatorId` (`tools/registry-work-order-zones.ts:324-339`), and `machineCapabilityVerdict` lets **any** bound machine pass whenever *some* owned machine has `spray` capability (`engine/scheduler/machine-capability.ts:119-140`). `spray_field` accepts `machine_id` directly (`tools/registry/field-work.ts:124-132`), so the sprayer itself (power_hp null) or a chisel plow can be the work machine. A 50 hp tractor is never rejected.

**Fix.** Tighten `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:119-140`): require the bound machine's own catalog entry to include `order.operation`, **or** require a valid attachment binding with a power unit whose `power_hp >= attachment.required_power_hp` via `checkMachineConfigure`. In `bindRunnableCropWorkOrder` (`tools/registry-work-order-zones.ts:324-339`), select a tractor with sufficient `power_hp` and pass `attachmentId` for the sprayer so the power gate runs. Do not relax the explicit `configure_machine` path.

**Regression — positive:** `spray_field` with a 50 hp tractor bound and sprayer attached returns `IMPLEMENT_INCOMPATIBLE` with required/actual hp; binding the 75 hp tractor + sprayer succeeds. **Negative:** an explicit `configure_machine` with an underpowered tractor still returns the same code; a self-propelled capable machine still works without an attachment.

---

## SPS-60-03 — High — 18.3 m boom and 7 ac/h catalog capacity have no production consumer

**Reality.** Catalog carries `working_width_m: 18.3` and `acres_per_hour: 7` (`catalog/data/equipment.json:147,149`), but `createOperationWorkOrder` builds every operation's implement plan from `numberArg(input,'implementWidthM',6)` and `speedKmh` default 6 (`tools/registry-work-orders.ts:316-326`). `working_width_m` is used only to report `transportWidthM` at activation (`tools/registry-work-order-activation.ts:877-879`), and `acres_per_hour` has no engine consumer. Time, distance, fuel and wear are therefore derived from a 6 m / 6 kph default, not the 60 ft boom.

**Fix.** In `tools/registry-work-orders.ts:316-326`, resolve the implement catalog record from the bound attachment (`attachmentId`/`sprayerMachineId`/`order.configuredAttachmentId`) and pass `implementWidthM: entry.working_width_m` and a speed derived from `acres_per_hour` or `working_speed_kph` to `planOperation`; fall back to 6 m / 6 kph only when no implement resolves. Keep `transportWidthM` reporting unchanged.

**Regression — positive:** a 60 ft sprayer order plans more acres/hour (fewer passes) than the 6 m default on the same field. **Negative:** an order with an unknown implement id falls back to the 6 m plan and does not crash.

---

## SPS-60-04 — High — Over-application and overlap waste never reach crop outcome

**Reality.** `applyCalibrationConsequences` posts `extraL × unitCents` to `crop_protection`/`cash` and a notice (`engine/machinery-system.ts:650-688`), but crop efficacy is computed only from hygiene residue, drift, scouting, setup, label and resistance (`engine/crop-operations.ts:563-635`; `engine/agronomy-spray-efficacy.ts:5-23`; `engine/agronomy.ts#fieldPestQuality:424-489`). No crop module reads `sprayerOverapplyPct`/`overlapWastePct`. An overdue sprayer thus wastes cash but controls pests exactly as well as a calibrated one.

**Fix.** Stamp a persisted `overapplyPct`/`overlapPct` on the `spray_field` effect at completion (or on the field) from `calibrationOverdue('sprayer', ...)` for the resolved sprayer, and have `sprayEfficacyForField` apply a bounded efficacy haircut, e.g. `×(1 - min(0.5, overapplyPct + overlapPct))`, so pest quality, disease and yield move with calibration. Keep the cash waste posting as the cost side.

**Regression — positive:** identical fields, one with a 200-day-overdue sprayer, produce lower `fieldPestQuality` and lower harvested value than the calibrated case. **Negative:** a calibrated sprayer produces full efficacy and no waste debit.

---

## SPS-60-05 — High — Starting-fleet 800,000¢ resale anchor is scaled by a 0.6 fleet factor

**Reality.** The catalog declares the starting sprayer at condition 60 and `resale_value_cents: 800000` (`equipment.json:925-929`). `buildStartingState` applies `STARTING_FLEET_VALUE_FACTOR = 0.6` (`engine/scenario.ts:42`), producing `fullConditionValueCents = 480,000` and `resaleValueCents = 288,000` at condition 60 (`scenario.ts:356-364`). `resaleValueAtCondition` then prices against that reduced basis, so the documented 800,000¢ reference never appears in NAV or sale quote.

**Fix.** Either set `STARTING_FLEET_VALUE_FACTOR` to 1 for assets whose catalog `resale_value_cents` is already the published condition-adjusted anchor, or recalibrate the catalog anchor so the effective basis matches the documented reference; update `lat.md/finance`/scoring prose and regenerate the reference baseline through the sanctioned script (this audit does not regenerate artifacts).

**Regression — positive:** `get_machinery_status` and `sell_machine` quote the condition-60 starting sprayer at the documented basis. **Negative:** other starting-fleet assets keep their intended bases and NAV reconciles.

---

## SPS-60-06 — Medium — No water-tank buffer and no short-tank refill queue

**Reality.** `waterVolumeLPerAc` is only passed to `sprayerCoverageFactor` (`engine/crop-operations.ts:563-568`) and stored on the effect; there is no water inventory/tank debit. Chemical shortfall returns a bare `INSUFFICIENT_INVENTORY` with `requestedL`/`availableL` and no `enablingTool` or `QUEUED` status (`tools/registry-work-orders.ts:1046-1051`), unlike work-order binding which queues with `maybeActivateCropWorkOrder`.

**Fix.** Add a persisted per-sprayer chemical/water tank seam (or reuse inventory lots) debited at completion in `applySprayWorkOrderCore`; when short, return `QUEUED` with `workOrderStatus`, `enablingTool` naming the refill/input-order tool and the missing litres, mirroring `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts`).

**Regression — positive:** a 10 L order with 5 L on hand queues with a refill hint and later sprays once after refill, debiting exactly the used litres. **Negative:** a full tank sprays once and posts one inventory debit.

---

## SPS-60-07 — Medium — Cold-start and cold-exposure branches cannot touch the sprayer

**Reality.** The sprayer's catalog `fuel_capacity_l: null` means `scenario.ts:365-371` stamps no `fuelTankL`. `applyMachineColdExposure` skips machines with `fuelTankL === undefined` (`engine/machinery-system.ts:1087`), and `coldStartFailureRisk` is consulted only for machines with positive fuelTankL (`machinery-system.ts:182-185`). So 0.25 summer-diesel freeze risk and the 8%/night, 6-night/year exposure loss never apply to this implement; lay-up charges 8,500¢ but protects nothing for it.

**Fix.** Introduce a machine-level `winterExposure` / `layUpEligible` flag independent of the fuel regime (set for all implements, including null-fuel ones), and gate `applyMachineColdExposure` and cold-start risk on that flag; model residual water/chemical freeze risk with a published helper rather than diesel gelling for the sprayer.

**Regression — positive:** an unlaid-up sprayer loses condition across freeze nights, capped at 6 nights/year and 8%/night; a laid-up sprayer is protected. **Negative:** a non-freezing day leaves sprayer condition unchanged.

---

## SPS-60-08 — Medium — Lease expiry/return does not remove the machine

**Reality.** `lease_machine` echoes `leaseExpiryYearIndex`/`leaseExpiryDay` in its result data (`tools/registry/machinery.ts:834-835`) but never writes them onto the `MachineState`, and no engine system consumes those fields (`engine/state/land-state.ts:41-42` declares them). There is no machine-return tool. A leased sprayer stays in the fleet indefinitely.

**Fix.** Stamp `leaseExpiryYearIndex/Day` (and a `leased: true` marker) on the machine in `lease_machine.invoke`; add a Night step in `createMachinerySystem` (or `finance/obligations-night.ts#machineryLeaseNight`) that removes lease-expired machines and emits a `MACHINE_LEASE_RETURNED` notice, respecting in-use work orders.

**Regression — positive:** at the expiry day the leased sprayer is removed from NAV and cannot be bound. **Negative:** an owned sprayer is never removed.

---

## SPS-60-09 — Medium — High wind, rain, inversion and pollinator cuts are advisory-only in standard runs

**Reality.** `applySprayLabelChecks` computes wind, inversion, rainfast, temperature and bloom and records violations/warnings (`tools/work-order-label-checks.ts:115-197`), but only `PHI`, `REI`, `PLANT_BACK` and `BUFFER` refuse a spray (`work-order-label-checks.ts:232-235`; `tools/registry-work-orders.ts:1108-1127`). The work-window gate covers smoke/lightning/trafficability, not wind or rain. The drift notice changes cash/standing/efficacy, so it is not decorative, but a high-wind or rain-fast-violating spray is still accepted.

**Fix.** Add `WIND`, `RAINFAST` and `POLLINATOR` to `isBlockingLabelReason`/`BLOCKING_LABEL_REASONS` when the agent passes `strict: true` (or a ruleset/knob), keeping the default advisory path for comparability; ensure `checkStandardSprayBlocks` returns those reasons so the agent sees a specific `LABEL_VIOLATION`.

**Regression — positive:** `strict` spray at wind > label `maxWindMs` or within rainfast hours returns `LABEL_VIOLATION` with reason. **Negative:** a calm, dry window still books and sprays.

---

## SPS-60-10 — Medium — No winter boom drain/cleanout tied to lay-up

**Reality.** `manage_sprayer action=clean` charges labour/water/disposal and clears `residueProductId` (`engine/sprayer-hygiene.ts#cleanSprayer:341-359`), and status surfaces residue (`:601-605`), but `applyMachineLayUp` (`engine/machinery-system.ts:990-1057`) never checks or clears residue. Residual chemical/water left in the boom is silently preserved across the year boundary unless the agent manually cleans.

**Fix.** In `applyMachineLayUp`, for a sprayer with `residueProductId` or an active water volume, either require `cleanSprayer` first (return a notice naming `manage_sprayer clean`) or post a priced drain/cleanout and clear the seam as part of the lay-up posting.

**Regression — positive:** laying up a sprayer with residue emits an actionable notice or posts a cleanout and clears residue. **Negative:** laying up a clean sprayer posts only the 8,500¢ lay-up cost.

---

## SPS-60-11 — Low — `SPRAYER_UNCALIBRATED` notice has no enabling tool

**Reality.** The notice is created without `enablingTool` (`engine/machinery-system.ts:679-688`), and `observe-alerts.ts` maps only `SPRAY_STOP_BREACH` to `get_spray_stop_status` (`:1533`). `calibrate_equipment` exists but is not named in the notice.

**Fix.** Add `enablingTool: 'calibrate_equipment'` to the notice in `applyCalibrationConsequences`, and/or map `SPRAYER_UNCALIBRATED` in `engine/observe-alerts.ts` so `buildObservation` discloses the next tool.

**Regression — positive:** an overdue sprayer notice includes a registered enabling tool (`enabling-tool-integrity.ts` passes). **Negative:** notices for unrelated codes are unchanged.

---

## SPS-60-12 — Low — Stale `@intentional-unwired` comment in `calibration.ts`

**Reality.** `engine/calibration.ts:2` says helpers are "used by report/test consumers only, never a live tick", but `engine/machinery-system.ts:6-9,297,620-651` imports and calls `calibrationOverdue`, `sprayerOverapplyPct` and `overlapWastePct` every tick.

**Fix.** Delete or replace the comment at `engine/calibration.ts:2` with an accurate note that the debits are consumed by `applyCalibrationConsequences`.

**Regression — positive:** source comment matches the call graph. **Negative:** no behavior change.

---

## SPS-60-13 — Low — `dieselQuoteCentsPerL` symbol location drift

**Reality.** The prompt names `engine/fuel-pricing.ts#dieselQuoteCentsPerL`; the actual export is `engine/machinery.ts#dieselQuoteCentsPerL:843`. `engine/fuel-pricing.ts` holds `fuelBulkDiscountRate`, `fuelDeliveryCostCents`, `DIESEL_PRICE_CENTS_PER_L` and `FUEL_DELIVERY_FEE_CENTS_PER_L`. No functional defect — correct symbol recorded in every stage trace.

**Fix.** Update the prompt/reference link to `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (or re-export it from `fuel-pricing.ts` if the public seam is intended).

**Regression — positive:** the documented symbol resolves at the stated path. **Negative:** no behavior change.

---

## SPS-60-14 — Low — Unknown/unlabelled crop-protection product fails open

**Reality.** `checkZoneSprayBlocks` returns no blocks when `CROP_PROTECTION_LABELS[productId]` is undefined (`tools/work-order-label-checks.ts:310-313`), so an otherwise catalog-valid crop-protection product with no engine label would spray with zero PHI/REI/buffer enforcement. All five shipped products are currently covered (`application-constraints.ts:515-588` vs `catalog/data/products/crop_protection.json`), so no shipped data is affected.

**Fix.** Fail closed in `checkZoneSprayBlocks`/`applySprayLabelChecks`: when the product is `crop_protection` but has no engine label, return a `LABEL_VIOLATION`/`UNLABELLED_PRODUCT` block instead of an empty block list, with an enabling tool to select a labelled product.

**Regression — positive:** a synthetic unlabelled crop-protection product is refused. **Negative:** all five labelled products still behave identically.
