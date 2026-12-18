# Findings and fixes — The row hoe (`row_hoe`)

Ranked Critical / High / Medium / Low. Every open finding names the exact file/symbol to change and a paired positive/negative regression scenario. Evidence classes are `source-verified` unless noted. No runtime probe was performed for this audit.

## Ranked open findings

| ID | Severity | Status | Title | Stage |
|---|---|---|---|---|
| RH-USED-NAV | Medium | Open | Used purchase mints NAV ~58.6% below its 210,000¢ price | 2 |
| HOE-01 | Medium | Open (partial) | Row-spacing/canopy refusal exists only in the explicit activation tool; booking and scheduler auto-dispatch bypass it | 10/12 |
| WEED-01 | Medium | Open (partial) | No persisted herbicide-resistance relief from a successful hoe pass | 10 |
| RH-DRY-ENABLER | Low | Open | Dry-tank pause/low-reserve notice lacks a structured `enablingTool: 'refuel'` | 6/12 |

Critical: 0. High: 0. Medium: 3. Low: 1.

---

## RH-USED-NAV — Medium (open)

**Claim.** A used `row_hoe` costs `used_price_cents = 210,000` but is minted at condition 58 / 2,000 h with `fullConditionValueCents = purchase_price_cents = 400,000` and `resaleValueCents = realisticResaleValueCents(...)`. That arithmetic yields **87,000¢** (400,000 × 0.58 = 232,000; ×(1 − 0.40 hours − 0.10 age) = 116,000; ×(1 − 0.25 haircut) = 87,000). The agent pays 210,000¢ and books 87,000¢ — a 123,000¢ (58.6%) instantaneous NAV gap not disclosed by the advertised price triplet. This is materially misleading used-entry economics (not a money mint).

**Evidence.** `src/farmbench/tools/registry/machinery.ts#buyMachine` (used mint at lines 1162–1196), `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`, `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`, `src/farmbench/engine/scoring.ts#scoreFarmRun` (NAV sums `machine.resaleValueCents`).

**Exact fix.** `src/farmbench/tools/registry/machinery.ts#buy_machine` handler and `src/farmbench/engine/machinery.ts#realisticResaleValueCents`: for a catalog used listing, set the minted `fullConditionValueCents` to the **used** price basis (or stamp an explicit `purchaseCostCents`-derived book basis) and compute `resaleValueCents` once from that basis at condition/hours, so the recorded NAV at acquisition equals the published condition/hours resale of the price paid. Disclose the residual in the buy result (`resaleValueCents`) so the entry economics are observable. Keep `realisticResaleValueCents` as the single sale authority; do not add a second haircut. Update the `USED_MACHINE_CONDITION` mint comment accordingly.

**Regression scenarios.**
- **Positive:** Buying a used `row_hoe` for 210,000¢ records a `resaleValueCents` consistent with the 210,000¢ used basis at condition 58 / 2,000 h, and an immediate `sell_machine` realises that same basis once (no unexplained NAV drop, no double haircut).
- **Negative:** A used purchase followed by immediate sale must not realise less than its published condition/hours basis, and the opening NAV delta must equal (sale quote − 210,000) exactly once. A new purchase must keep the 400,000¢ full-condition basis unchanged.

---

## HOE-01 — Medium (open, partial)

**Claim.** The explicit tool `activate_operation_work_order` refuses `ROW_SPACING_MISMATCH` (`rowSpacingM < 0.3`) and `CANOPY_CLOSED` (`lateCanopy` stages) for a hoe (registry-work-order-activation.ts:856–889), but `createOperationWorkOrder` (booking) has no such gate and scheduler auto-dispatch calls `activateWorkOrder` (work-orders.ts:748), which only checks the machine/operator capability verdict. A queued `weed` order can therefore be auto-dispatched on tight rows or a closed canopy and only incur after-the-fact `WEED_PASS_INJURY` / seedbank spread at completion, rather than a specific non-destructive refusal with an enabling tool.

**Evidence.** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (gate present), `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`/`#resolveOperationSeams` (no gate), `src/farmbench/engine/scheduler/work-orders.ts#activateWorkOrder` (capability verdict only), `src/farmbench/engine/scheduler/index.ts#runScheduler` (line 1417 auto-dispatch), `src/farmbench/engine/application-constraints.ts#weedPassTimingOutcome`.

**Exact fix.** Promote the two gates into the shared `ActivationCapabilityVerdict` (`src/farmbench/engine/scheduler/work-orders.ts#ActivationCapabilityVerdict` / `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`) so scheduler dispatch and direct activation agree (`scheduler.md#Activation parity`), and add an up-front check in `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` that reads `field.zones[].rowSpacingM` and `field.cropStand.stage` from state and returns `ROW_SPACING_MISMATCH` / `CANOPY_CLOSED` with `enablingTool` (`manage_work_windows`/`plant_field`) before the order is queued. Reuse `weedPassTimingOutcome` rather than duplicating stage logic.

**Regression scenarios.**
- **Positive:** A `weed` order on a 0.25 m row crop or a flowering canopy is refused at booking with `ROW_SPACING_MISMATCH`/`CANOPY_CLOSED`, names the enabling tool, leaves state/cash/orders unchanged, and the same refusal occurs if the order reaches scheduler auto-dispatch.
- **Negative:** A medium-weed, aligned-row, vegetative row crop still books and dispatches normally, and a successful hoe pass still reduces `weedSeedbank`.

---

## WEED-01 — Medium (open, partial)

**Claim.** `weedResistanceForOrder` (crop-operations.ts:181) now writes a mechanical `weedResistance` stamp with `mode: 'hoe'|'weeder'` (partially resolving the old "resistance never moves on a hoe pass" claim). However, no path reduces persisted **chemical/herbicide** resistance memory (`field.sprayApplications` / agronomy resistance) when a hoe pass succeeds, so a farmer cannot use inter-row cultivation to relieve same-mode herbicide resistance — the specific capability in the prompt remains unimplemented.

**Evidence.** `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder` and `#applyFieldOperationCompletion` (weed block), `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass` (mechanical accrual), `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (chemical resistance via `sprayApplications`), `src/farmbench/engine/agronomy.ts` resistance model.

**Exact fix.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (weed block): when `decision.allowed` and `timing.injuryPct === 0`, apply a published cultivation credit to the persisted chemical-resistance memory (e.g. reduce `field.sprayApplications` by a bounded, once-per-order `WEED_HERBICIDE_RESISTANCE_RELIEF` value, stamped by `order.id` for idempotency) and expose the credit via `observe-views.ts` `weedControl` readout. Centralize the credit constant in `src/farmbench/engine/application-constraints.ts` beside `weedToolEconomics`; do not let caller labels set it.

**Regression scenarios.**
- **Positive:** A successful `row_hoe` pass on a field with accumulated `sprayApplications` reduces that persisted counter by exactly the published credit once, and `get_field_status` reports the relief.
- **Negative:** A sprayed field still accrues resistance per pass, and a rejected/failed hoe pass (large weeds, non-row, low skill) grants no relief.

---

## RH-DRY-ENABLER — Low (open)

**Claim.** When a machine tank hits the 5 L reserve, `applyMachineColdExposure`-adjacent `applyFuelReserveNotices` emits `FUEL_RESERVE_LOW` with the message "refuel before further field work" but no structured `enablingTool`; the dry-order pause reason is `machine refuel — tank dry`. Grounded and structural-break notices do carry structured `enablingTool: 'repair_machine'`, so the recovery hint is inconsistent for the most common field interruption.

**Evidence.** `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices` (lines 2313–2342), dry pause at lines 589–597, `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`/`#FUEL_RESERVE_LOW_ALERT_CODE`.

**Exact fix.** Add `enablingTool: 'refuel'` to the `FUEL_RESERVE_LOW` notice in `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices` (and to the dry-tank pause notice added for the `dry` set), then verify the reference with `validateRegisteredToolReference` as other notices do.

**Regression scenarios.**
- **Positive:** A dry tank pause/low-reserve notice carries `enablingTool: 'refuel'`, which passes registered-tool validation and is shown by `get_status`.
- **Negative:** A machine with fuel above the 5 L reserve emits no such notice, and calling `refuel` clears `lowReserve` on the next observation.

---

## Resolved since prior audit (do not re-report as open)

| ID | Resolution | Current source |
|---|---|---|
| COMMON-06 | `recommendationId` admitted in `buy_machine` schema; snake alias normalised | `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#TOOL_ARG_ALIASES` |
| COMMON-08 | Lay-up returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500¢ line | `machinery-logistics.ts#lay_up_machine` |
| "Invariants only at effect/tick boundaries" | Post-call invariants run on dispatcher state | `runner/dispatcher.ts#invokeToolCore` (assertStateInvariants), `engine/tick.ts#runTick` |
| F-EQ-02 | Odometer runs unconditionally every phase/ruleset | `machinery-system.ts#applyMachineOdometer` (line 671) |
| COMMON-03 / non-row, clean-field, large-weed gates | Aliases, post-call invariants and those activation gates resolved | `runner/dispatcher.ts`, `registry-work-order-activation.ts:832–919` |
| RH-COLD-CAP (prior row-hoe report) | Annual cold-exposure night cap now enforced | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, `machinery-system.ts#applyMachineColdExposure` line 2643 |
| "Calibration coverage gap for implements" | No fake weeder interval by design; row-spacing/depth/tyre checks exposed | `calibration.ts#CALIBRATION_KINDS`, activation gate, `machinery-system.ts#applyCalibrationConsequences` |

Historical items retained as open with partial status: HOE-01 and WEED-01 (prompt note line 106). No runtime probe was performed; committed artifacts are dated evidence, not proof of today's behavior.

Back to the [pack index](README.md).
