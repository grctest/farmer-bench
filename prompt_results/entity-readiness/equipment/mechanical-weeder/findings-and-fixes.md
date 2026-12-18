# Findings and fixes — The mechanical weeder (`mechanical_weeder`)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change, a paired positive and negative regression scenario, and an evidence class. No source, test, catalog, config or `lat.md/` file was modified by this audit.

| ID | Severity | Status | Title |
|---|---|---|---|
| MW-USED-NAV | Medium | Open (source-verified) | Used weeder mints NAV ≈59% below its 472,500¢ price |
| MW-NO-WEEDER-CALIBRATION | Medium | Open (source-verified) | No calibration kind applies to the weeder; depth/tine/tyre settings are never checked before a `weed` pass |
| MW-DOUBLE-BOOK-CODE | Low | Open (source-verified) | No explicit implement double-booking rejection code at activation; only an implicit scheduler filter |
| MW-RESISTANCE-PERSISTENCE | Low | Historical, resolved-in-effect (source-verified) | Resistance treadmill relief is derived from work orders, not a mutated persisted chemical-resistance field |

Critical: 0. High: 0. Medium: 2. Low: 2.

---

## MW-USED-NAV — Used weeder mints NAV ≈59% below its price

**Severity:** Medium. **Status:** Open. **Evidence class:** source-verified arithmetic.

**Claim.** `buy_machine` with `used: true` pays 472,500¢ but mints `fullConditionValueCents = 900000` (new price) and `resaleValueCents = realisticResaleValueCents(...)` at condition 58, 2,000 h. `appraisalResaleCents` applies wear 2,000/5,000 = 0.40, age 2×0.05 = 0.10 and the 0.25 used haircut: 900,000 × 0.58 × 0.50 × 0.75 = **195,750¢**. About 276,750¢ (58.6%) of the paid price is absent from NAV at acquisition. This is deliberate in the code comment ("Used units mint at the engine's sale-quote basis from day 0") but is a material economic caveat for an agent reasoning about buying/keeping/selling this implement.

**Evidence.** `tools/registry/machinery.ts#machineryToolEntries` buy handler lines 1162–1196; `engine/machinery.ts#realisticResaleValueCents` line 580, `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` line 1897; `engine/transaction-friction.ts#appraisalResaleCents` lines 122–136.

**Exact fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` / `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (used-unit mint): when minting a used unit, stamp `fullConditionValueCents` from the **used price basis** (or separately record the acquisition book value) so the condition/hours/haircut stack is applied once, not layered on top of an already-used price; alternatively disclose the resale-basis haircut explicitly in the `buy_machine` result (`data.openingNavCents`, `data.basis: 'used-sale-quote'`) so the agent can price the immediate NAV gap. Do **not** simply raise `resaleValueCents` without a matching ledger/basis stamp — that would mint NAV.

**Regression scenarios.**
- Positive: Buy used weeder at 472,500¢; opening `machine.resaleValueCents` reconciles to one disclosed basis (no unexplained ~59% drop), and an immediate `sell_machine` realizes the published condition/hours quote exactly once.
- Negative: A used purchase followed by an immediate sale must not realize below the published used basis nor mint NAV; `scoreFarmRun` machinery bucket delta equals (sale quote − price paid) once, with cash ↔ ledger parity.

---

## MW-NO-WEEDER-CALIBRATION — No calibration applies to the weeder

**Severity:** Medium. **Status:** Open. **Evidence class:** source-verified.

**Claim.** `calibrationKindsForMachine` has no `weeder` byKind entry and no `mechanical_weeder` byId entry, so `calibrate_equipment` on the weeder returns `VALIDATION_ERROR` with `validKinds: []`. `applyCalibrationConsequences` fires the `CULTIVATOR_DEPTH_UNCALIBRATED` notice only when `order.operation === 'till'`; there is no `weed` branch. No bogus planter/sprayer/combine interval is invented (correct — the weeder is none of those), but working depth, tine spacing and tyre pressure are never checked or disclosed before acreage is worked, so a mis-set depth can appear later as an unexplained efficacy/seedbed effect rather than an actionable pre-pass warning.

**Evidence.** `tools/registry/machinery-logistics.ts#calibrationKindsForMachine` lines 84–103, `#calibrateToolEntry` lines 133–158; `engine/machinery-system.ts#applyCalibrationConsequences` lines 1356–1366; `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#cultivatorDepthFuelUpliftPct`.

**Exact fix.** Add a closed weeder calibration kind (e.g. `weeder_depth`) to `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` and `#CALIBRATION_WORKER_HOURS`; add `weeder: ['weeder_depth', 'tyres']` (and/or `mechanical_weeder` byId) to `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`; add an `order.operation === 'weed'` branch in `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` that emits a `WEED_DEPTH_UNCALIBRATED` notice naming `calibrate_equipment {kind:'weeder_depth'}` and applies the published depth/tine efficacy or draft debit before the pass completes. Reuse `cultivatorDepthFuelUpliftPct`/`CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT` rather than inventing a rate.

**Regression scenarios.**
- Positive: An uncalibrated weeder working a field emits the depth notice with `enablingTool: calibrate_equipment` and the published tolerance; calibrating clears it and the next pass works at full efficacy.
- Negative: A weeder with a current depth/tine stamp works without the debit/notice; a planter/sprayer/combine interval is never applied to the weeder, and a `weed` pass never triggers the `till`-only cultivator-depth notice twice.

---

## MW-DOUBLE-BOOK-CODE — No explicit implement double-booking refusal at activation

**Severity:** Low. **Status:** Open. **Evidence class:** source-verified.

**Claim.** Double-booking is prevented implicitly: the scheduler rebinds only orders with `machineId === null` and excludes `boundMachineIds(workingOrders)` from `capableMachineIds`. There is no explicit implement counterpart to `TRUCK_ALREADY_BOUND` returned by `machineCapabilityVerdict` or `activateOperationWorkOrder`, so a caller that explicitly binds an already-committed weeder to a second runnable order receives no specific, actionable code at activation — only silent non-selection at dispatch.

**Evidence.** `engine/scheduler/index.ts` lines 1264–1274; `engine/scheduler/capacity.ts#TRUCK_DOUBLE_BOOKING_CODE` line 259; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`.

**Exact fix.** Add a `MACHINE_ALREADY_BOUND` branch to `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` that checks `isResourceHoldingStatus` orders for the same `machineId` or `configuredAttachmentId`, returning `{ ok: false, code, data: { machineId, holdingOrderId, enablingTool: 'start_work_order' } }`; register the code in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`.

**Regression scenarios.**
- Positive: Activating a second `weed` order on a weeder held by an active order returns `MACHINE_ALREADY_BOUND` with the holding order id; no state change.
- Negative: A free, serviceable weeder with a qualified tractor/operator still activates normally; a truck double-book continues to return `TRUCK_ALREADY_BOUND` unchanged.

---

## MW-RESISTANCE-PERSISTENCE — Resistance relief is derived, not a mutated persisted field (historical/resolved-in-effect)

**Severity:** Low. **Status:** Historical, resolved-in-effect. **Evidence class:** source-verified.

**Claim.** The prior WEED-01 note ("no persisted herbicide-resistance change") is literally true: no `field.sprayResistance` value is mutated by a weeding pass. However, the treadmill consequence **is** modeled and consequential — `fieldMoaResistance` subtracts `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` per completed `weed` order from each spray mode and is consumed by `fieldPestQuality` in settlement; a separate `field.weedResistance` stamp is persisted for weeder/hoe passes. So the advertised capability is not dead; only the persistence shape differs from the literal wording. Reclassified from Medium to Low.

**Evidence.** `engine/agronomy.ts#fieldMoaResistance` lines 623–732, `#MECHANICAL_RESISTANCE_RELIEF_PER_PASS` line 496, settlement consumer line 1713; `engine/crop-operations.ts#weedResistanceForOrder` lines 181–250; `precision-agronomy.md` line 53.

**Exact fix (optional, clarity only).** In `src/farmbench/engine/observe-views.ts#fieldDecisionProjection` / `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`, label the resistance figure `basis: 'settlement-derived-from-work-orders'` so an agent does not expect a mutable persisted chemical-resistance field; or, if a persisted stamp is required by product, write the relief into `field.weedResistance` with `kind: 'herbicide-mode-relief'` via the same `withRecomputedResale`-style single-writer seam and have `fieldMoaResistance` read it. Do not double-count: if persisted, stop re-deriving the same relief from work orders.

**Regression scenarios.**
- Positive: A season of cultivation in place of a repeated MoA lowers the observed resistance figure and the priced pest-quality effect; a sprayed field raises it.
- Negative: Cultivation does not erase resistance from a past spray without the documented 0.1/pass decay; caller resistance labels remain `ignoredArgs`.

---

## Resolved since prior audit (verified in current source; do not re-report as open)

| Prior item | Current evidence | Verdict |
|---|---|---|
| MW-COLD-CAP — no annual cap on cold-exposure loss | `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is used in `engine/machinery-system.ts#applyMachineColdExposure` line 2643; decay `1/(1+0.25n)` retained | Resolved |
| COMMON-06 — `recommendationId` absent from closed `buy_machine` schema | `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` lists `recommendationId` for `buy_machine`; `registry-types.ts#normalizeToolArgKeys` supplies the snake_case alias | Resolved |
| COMMON-08 — lay-up is a silent Night no-op | `tools/registry/machinery-logistics.ts#lay_up_machine` is provider-visible with `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` and posts one 8,500¢ line; Night `applyMachineLayUp` skips a machine already laid up (no double charge) | Resolved |
| "Invariants only at effect/tick boundaries" | `runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` on post-invoke state (line 1620); `engine/tick.ts#runTick` asserts every tick | Resolved |
| F-EQ-02 — odometer live only in realism ruleset | `engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase (line 671) | Resolved |
| Weed activation gates | `tools/registry-work-order-activation.ts` returns `HOE_NON_ROW_CROP`, `WEED_PRESSURE_BELOW_THRESHOLD`, `WEED_TOO_LARGE_FOR_MECHANICAL` (lines 844–919); codes registered in `tools/tool-codes.ts` | Resolved |
| HOE-01 — row-spacing/canopy refusals partial | `tools/registry-work-order-activation.ts` returns `ROW_SPACING_MISMATCH` and `CANOPY_CLOSED` for hoes (lines 856–889); timing injury is also booked at completion. Out of scope for the weeder (broadcast implement) | Resolved / out of scope |
| WEED-01 — no persisted resistance change | Treadmill relief is live and consumed in settlement but derived from work orders; see MW-RESISTANCE-PERSISTENCE | Resolved-in-effect, downgraded to Low |

Back to the [index](README.md).
