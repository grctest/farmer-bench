# Findings and fixes — lime-capable spreader (`lime_capable_spreader`)

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change and a paired positive and negative regression scenario. All claims are **source-verified** unless marked *historical* (prior-audit ID) or *committed-artifact* (catalog row). No runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| LM-USED-NAV | Medium | Open (re-verified in current source) | Used purchase mints NAV ≈59% below its 1,260,000¢ price |
| LIME-01 | Medium | Open (re-verified) | The 400 kg hopper is a load-count stamp, not a per-pass tonnage cap |
| LIME-02 | Medium | Open (re-verified) | pH sufficiency and stale-lime are warnings, not hard booking gates |
| LM-BIND-LIME | Medium | Open (new in this audit) | Default `apply_lime` booking cannot auto-bind tractor + spreader; queues as `phase_capacity` |
| LM-DOC-STALE | Low | Open (new in this audit) | `lat.md/crops.md` stale-window literal (548 d) drifts from source (274 d) |

No Critical or High findings. The remaining core loop is source-wired; the Medium findings are economic/friction/partial-mechanic issues, not core-loop blockers.

---

## LM-USED-NAV — Used purchase mints NAV far below its price

**Severity:** Medium · **Status:** Open (source-verified this audit; ID preserved from the prior pack)  
**Claim.** A used `lime_capable_spreader` costs 1,260,000¢ (`used_price_cents`) but is minted with condition 58 / 2,000 h and `resaleValueCents = realisticResaleValueCents(...)`. Source arithmetic: full basis 2,400,000¢ × 58/100 = 1,392,000¢ appraisal; wear `min(0.6, 2000/5000) = 0.40`; age `min(0.4, floor(2000/1000)×0.05) = 0.10`; haircut 25% → `1,392,000 × (1−0.40−0.10) × 0.75 = 522,000¢`. `scoreFarmRun` sums `machine.resaleValueCents`, so ~738,000¢ of the cash paid never enters NAV at acquisition. This is documented as intentional in source ("buying and immediately selling cannot recover price"), but it is a material economic signal for an agent comparing buy-new / buy-used / lease.
**Evidence.** `src/farmbench/tools/registry/machinery.ts#buyMachine` handler (lines 1162–1196), `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (580–595), `#appraisalResaleCents` in `src/farmbench/engine/transaction-friction.ts` (122–137), `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (machinery.ts 1897), `src/farmbench/engine/scoring.ts` machinery NAV sum (780–783). *Historical lead:* prior pack LM-USED-NAV.
**Exact fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` — add an explicit `acquisitionBasis` mode (or a dedicated `usedAcquisitionValueCents`) that prices a freshly bought used unit at the cash paid before hours/age/haircut depreciation, and let `withRecomputedResale` apply the published haircut only on subsequent condition writes; update the `buy_machine` handler (lines 1178–1196) to stamp that basis and keep `fullConditionValueCents = purchase_price_cents` for future resale. Do **not** change the resale/auction authority used after acquisition.
**Regression scenarios.**
- *Positive:* Buy a used unit at 1,260,000¢; opening NAV delta for that machine equals 1,260,000¢ once, and an immediate `sell_machine` settles from `machineSaleQuoteCents` with one haircut — no compounding.
- *Negative:* After one season of wear, the used unit's NAV is strictly below the acquisition NAV and equals `realisticResaleValueCents` at the new condition/hours; no path mints the difference twice.

## LIME-01 — The 400 kg hopper is a weight stamp, not a per-pass tonnage cap

**Severity:** Medium · **Status:** Open (source-verified; prompt note LIME-01 remains open)  
**Claim.** `LIME_HOPPER_CAPACITY_KG = 400` is used only to compute a reported `hopperLoads = ceil(requestedTons×1000 / 400)`. `createLimeWorkOrder` accepts any rate up to 10 t/ac over any acreage, and `applyLimeWorkOrder` consumes `tonsPerAcre × order.acres` in one completion. No work-order split, no per-pass tonnage ceiling, no refill seam. A 4 t order books and applies 4 t in one pass while the UI reports "10 hopper loads".
**Evidence.** `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG` (23), `createLimeWorkOrder` hopperLoads and disclosure (99–103, 256–261), `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (702–752). *Historical lead:* prior pack LIME-HOPPER / prompt note LIME-01.
**Exact fix.** `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` — before booking, cap the per-order tonnage at `LIME_HOPPER_CAPACITY_KG / 1000` t and either fan out into `hopperLoads` linked orders that each consume one hopper load, or refuse with a specific `HOPPER_CAPACITY_EXCEEDED` code and `enablingTool: 'apply_lime'` plus the load count. Mirror the cap in `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` so a forged/oversized effect cannot apply above one hopper.
**Regression scenarios.**
- *Positive:* A 4 t order becomes 10 queued hopper loads, total inventory debited equals 4 t and pH uses the same cumulative rate; each load pauses for refill rather than silently completing.
- *Negative:* A 0.3 t order applies in one pass unchanged, debits exactly 0.3 t and returns `hopperLoads: 1`.

## LIME-02 — pH sufficiency and stale lime are warnings, not hard booking gates

**Severity:** Medium · **Status:** Open (source-verified; prompt note LIME-02 remains open)  
**Claim.** `createLimeWorkOrder` enforces **only** `field.soil.ph >= LIME_PH_CEILING` (7.0). An already-sufficient field or a field carrying stale, unretested lime gets a string in `warnings[]` but still books and spends lime. Money can be spent where the crop cannot gain sufficiency; the agent must read advisory text to avoid waste.
**Evidence.** `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING` (24), `#LIME_SUFFICIENCY_PH_MIN` (26), gate at 173–179, advisory warnings at 212–244; `src/farmbench/lat.md/machinery-labor.md` line 67 confirms "sufficiency-band and stale-lime state as advisory warnings only; the single booking block is the engine-enforced pH ceiling." *Historical lead:* prior pack LIME-STALE-GATE / prompt note LIME-02.
**Exact fix.** `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` — add an explicit opt-in `wasteOverride` argument: when `ph >= LIME_SUFFICIENCY_PH_MIN` or `limeStaleStatus(...).stale`, refuse with `LIME_NOT_RECOMMENDED` (or `LIME_STALE_RETEST_REQUIRED`) and `enablingTool: 'get_soil_status'` unless the override is supplied, in which case echo a priced waste term in `data` (not a silent warning). Keep the pH ceiling as the unconditional engine gate.
**Regression scenarios.**
- *Positive:* A field at pH 6.6 with stale lime is refused with a named code and the soil-test enabling tool; after a paid re-test the same booking succeeds.
- *Negative:* An acidic field below 6.0 with no lime history still books at the engine-derived recommendation and applies the full expected pH step.

## LM-BIND-LIME — Default `apply_lime` booking cannot auto-bind tractor + spreader

**Severity:** Medium · **Status:** Open (new in this audit)  
**Claim.** `apply_lime` calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })`. It also requires an explicit `spreaderId` even when the farm owns a kitted spreader (unlike the VRA path, which auto-resolves one). With no machine/operator arguments, `bindRunnableCropWorkOrder` has special implement-first branches only for `harvest` and `spray`; its generic loop tries each free machine as the power unit with **no** `attachmentId`. `machineCapabilityVerdict` refuses a tractor-mounted implement powering its own order (no attachment) and refuses a tractor with no spreader attachment for a `lime_soil` effect. Every candidate fails, so the order is queued with `queuedReason: 'phase_capacity'`. Scheduler dispatch (`capableMachineIds`) calls the same verdict with no attachment option, so the queued order never auto-executes and ages to auto-cancel unless the agent separately calls `activate_work_order` with `machineId` (tractor), `operatorId` and `attachmentId` (spreader) or pre-configures the tractor. The queue reason is materially misleading.
**Evidence.** `src/farmbench/tools/registry-work-order-lime.ts` spreaderId resolution (121–154); `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (274–526, implement-first branches 329–475, generic loop 477–494, queue 496–512); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (self-power refusal 592–609, lime gate 719–763, attachment derivation 374–381); `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` capableMachineIds (1216–1234).
**Exact fix.** In `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, add a `fertilize` + `effectData.kind === 'lime_soil'` implement-first branch analogous to the spray branch: resolve an owned, delivered, serviceable, kitted spreader from `state.machinery.machines` (or `effectData.spreaderId`), find a free tractor with `power_hp >= 75`, and activate with `machineId = tractor`, `attachmentId = spreader`, `configuredAttachmentId` persisted. In `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`, auto-resolve a kitted spreader when `spreaderId` is omitted (as `createLimeVraWorkOrders` already does at 347–352) and only return `LIME_SPREADER_REQUIRED` when none exists. Queue `queuedReason` should name the capability gap, not `phase_capacity`.
**Regression scenarios.**
- *Positive:* `apply_lime` with only `fieldId`, `tonsPerAcre` and a kitted spreader in the fleet returns a runnable order bound to the 75 hp tractor + spreader attachment; the scheduler completes it and books the pH step without a second tool call.
- *Negative:* With no kitted spreader the same call is refused `LIME_SPREADER_REQUIRED`/`buy_machine` before inventory is consumed; with a grounded or overdue-service spreader the refusal is `MACHINE_OUT_OF_SERVICE`/`DUE_SERVICE` and the order leaves no charged proposal.

## LM-DOC-STALE — Design doc stale-window literal drifts from source

**Severity:** Low · **Status:** Open (new in this audit)  
**Claim.** `lat.md/crops.md` line 19 documents the within-horizon lime staleness window as `round(1.5 × 365)` = 548 days. Current source computes `LIME_STALE_DAYS_WITHIN_HORIZON = Math.round(365 × 0.75)` = 274 days. An agent/designer reading the doc will expect a lime application to stay fresh all year, while the engine can stamp it stale after ~274 days without a re-test.
**Evidence.** `src/farmbench/engine/soil-grading.ts#LIME_STALE_DAYS_WITHIN_HORIZON` (397–399) and `limeStaleStatus` (432–494) vs `lat.md/crops.md` line 19. (Audit does not modify `lat.md/`.)
**Exact fix.** `lat.md/crops.md` line 19 — replace `round(1.5 × 365)` with `round(0.75 × 365) = 274 days` and note that `LIME_STALE_DAYS` (1,095) remains the beyond-horizon three-season rule.
**Regression scenarios.**
- *Positive:* A re-read of the doc after a 300-day-old unretested lime application matches the engine: `limeStaleStatus(...).stale === true`.
- *Negative:* A re-test inside the 274-day window still clears the stamp (`reason: 'retest_verified'`), so the doc's "re-test clears staleness" claim stays correct.

---

## Resolved since prior audit (verified in current source; do not re-report as open)

| ID | Resolution | Current source evidence |
|---|---|---|
| COMMON-06 | `buy_machine` closed schema admits `recommendationId` with snake_case alias normalization | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (1365–1375); `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` line 313 |
| COMMON-08 | `lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`INSUFFICIENT_FUNDS` codes and one 8,500¢ posting | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1517–1701); `MACHINE_LAY_UP_COST_CENTS = 8_500` at `machinery-system.ts` 2356 |
| Invariants only at effect/tick boundaries | `assertStateInvariants` runs on post-invoke state in the dispatcher | `src/farmbench/runner/dispatcher.ts` line 1620 |
| F-EQ-02 (odometer realism-only) | `applyMachineOdometer` runs unconditionally on every phase in every ruleset | `src/farmbench/engine/machinery-system.ts` line 671 |
| Lime kit + pre-consumption pH disclosure | Kit-less spreader refused `LIME_SPREADER_REQUIRED`; `expectedPhDelta`/`workingWidthM`/`hopperLoads` returned before tons spent | `src/farmbench/tools/registry-work-order-lime.ts` (165–172, 201–268); `machine-capability.ts` (719–763) |
| LM-COLD-CAP (prior report Medium) | Annual cap added: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` and decay `1/(1+0.25n)` | `src/farmbench/engine/machinery.ts` line 1609; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2643–2658) |

Back to the [pack index](README.md).
