# Findings and fixes — The self-propelled sprayer (`sprayer_self_propelled`)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive and negative regression scenario. All findings are `source-verified` from current source; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| SP-HIGH-01 | High | Open | Default owner operator bypasses the applicator/WPS certification gate on every spray path |
| SP-01 | Medium | Open | Used purchase mints NAV ~59% below its 7,350,000¢ price |
| SP-05 | Medium | Open | Overlap waste is a one-time binary RTK install, not a lapsing state |
| SP-04 | Low | Open | Transfer/switch distance uses the 8 kph switch-trip speed only |
| SP-10 | Low | Open | Over-application cash waste is not reconciled to a matching inventory debit |

## SP-HIGH-01 — Owner bypasses the certification gate (High, Open)

**Claim.** The prompt requires a spray work order to bind only after `sprayer_applicator` + `wps_handler`. That holds for hired hands but three independent paths treat the default `W-owner` operator as certified without any credential: `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (#282–297 returns `true` for spray on owner after only a fatigue check); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (#317–318, "owner exempt from certs"); and `src/farmbench/tools/work-order-label-checks.ts` (#118–121 and #369–372 set `applicatorCertified = true` when operator id is empty or `W-owner`). The hired-hand gate is real (`scheduler/index.ts:367-372`, `registry-work-order-activation.ts:367-402` with `NOT_CERTIFIED`/`REGULATORY_BLOCK`).

**Evidence class.** `source-verified`. The owner has no persisted certification seam: `workforce.ts#attemptCertification` (#1032) requires an employed worker, and `operatorQualifiedTiers` has no writer.

**Fix (exact).** Add an owner-side credential authority and enforce it at all three sites:
1. In `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, replace the owner spray `return true` (#297) with a check that the owner's persisted certifications include `SPRAY_REQUIRED_CERTIFICATION` and `WPS_REQUIRED_CERTIFICATION` (new seam in `state.machinery` or `extendedSystems`, written by a certificate tool).
2. In `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, remove the `operatorId !== 'W-owner'` exemption (#318) for the `order.operation === 'spray'` branch and apply the same two-cert gate, returning `NOT_CERTIFIED` with `required:['sprayer_applicator','wps_handler']` and `enablingTool`.
3. In `src/farmbench/tools/work-order-label-checks.ts`, make `applicatorCertified` derive from persisted owner credentials rather than `operatorId === 'W-owner'`.
4. Provide the writer: extend `src/farmbench/engine/workforce.ts#attemptCertification` with an owner branch (or add a `certify_owner` action in `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`) that writes those credentials; register any new code in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`.

**Regression scenarios.**
- Positive: an owner who has earned both credentials binds and runs a `spray_field` work order; observation shows both certificates and the pass settles crop_protection normally.
- Negative: an owner with neither credential is refused at `activate_work_order` and at dispatch with a specific `NOT_CERTIFIED` naming both certs and the enabling tool; the order stays queued, no chemical, hours, cash or inventory move.

## SP-01 — Used purchase mints NAV far below price (Medium, Open)

**Claim.** `buy_machine` charges 7,350,000¢ for a used sprayer but stamps `fullConditionValueCents = equipment.purchase_price_cents` (14,000,000¢) and mints `resaleValueCents` via `realisticResaleValueCents` at condition 58 / 2,000 h. With condition 0.58, hours wear `min(0.6,2000/5000)=0.4`, age `floor(2000/1000)=2 → 0.1` and the 0.25 haircut, resale is `14,000,000 × 0.58 × 0.5 × 0.75 = 3,045,000¢` — ~59% below the cash paid. This is a permanent paper loss booked at acquisition (auction/resale helpers themselves are correct).

**Evidence class.** `source-verified` arithmetic: `src/farmbench/tools/registry/machinery.ts:1162-1196`, `src/farmbench/engine/machinery.ts#realisticResaleValueCents`/`#machineAgeYears`, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`.

**Fix (exact).** In `src/farmbench/tools/registry/machinery.ts#buy_machine`, stamp the minted resale at the recorded acquisition cost for in-run purchases (`resaleValueCents: costCents` for both new and used) and let the first Night wear pass recompute it through `src/farmbench/engine/machinery.ts#withRecomputedResale`. Optionally add a small, disclosed acquisition haircut in `src/farmbench/engine/machinery.ts#realisticResaleValueCents` only for machines with a persisted `purchaseCostCents`, so the buy price is the entry basis rather than the new-unit list price. Keep `fullConditionValueCents` on the stable new-unit basis so later repairs cannot compound NAV.

**Regression scenarios.**
- Positive: buying a used sprayer at 7,350,000¢ leaves NAV equal to cash paid minus a disclosed small acquisition haircut; the next season's wear depreciates it monotonically.
- Negative: an immediate `sell_machine`/auction of the just-bought used unit realizes the published condition/hours/haircut quote exactly once, with no unexplained ~4.3M¢ drop and no double haircut.

## SP-05 — Overlap waste is a one-time binary RTK install (Medium, Open)

**Claim.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:1263-1266` feeds `overlapWastePct(!rtkInstalled)` from `configure.installedOptions.includes('guidance_rtk_kit')`. `src/farmbench/engine/calibration.ts#overlapWastePct` takes a boolean `rtkLapsed`, but no state can lapse: a one-time 120,000¢ factory option (`machinery.ts#MACHINE_FACTORY_OPTIONS:1256`) permanently zeroes the 7.5% overlap waste, so the documented "lapsed RTK" worst case is unreachable after purchase.

**Evidence class.** `source-verified`.

**Fix (exact).** Add a persisted RTK calibration stamp (e.g. `machine.calibrationDays.rtk_guidance`) with a published interval in `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` and admit `rtk_guidance` in `CALIBRATION_KINDS`/`CALIBRATION_WORKER_HOURS`. In `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, compute `overlapWastePct(rtkInstalled && calibrationOverdue('rtk_guidance', stamp, now))`, so installing RTK delays but does not permanently eliminate overlap waste. Update `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` applicability accordingly and surface the countdown in `get_machinery_status`.

**Regression scenarios.**
- Positive: a sprayer with RTK calibrated 200 days ago is charged 7.5% overlap waste and publishes an RTK-lapsed notice naming `calibrate_equipment kind=rtk_guidance`; recalibrating clears it for the published interval.
- Negative: a freshly calibrated RTK unit charges zero overlap waste, and a sprayer with no RTK is always charged 7.5%, with a single once-keyed posting per pass.

## SP-04 — Transfer distance uses the switch-trip speed only (Low, Open)

**Claim.** The self-propelled sprayer's catalog row has `working_speed_kph: null`. `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (#807) then falls back to `FALLBACK_TRAVEL_SPEED_KMH = 8` (#799), which equals `SWITCH_TRAVEL_KMH = 8` (#783). Field-edge switch and transfer distance are therefore always costed at the 8 kph switch-trip speed; no published road/transfer speed drives them.

**Evidence class.** `source-verified`.

**Fix (exact).** In `src/farmbench/engine/machinery.ts#travelSpeedKphFor`, resolve a published transfer-speed field on the catalog row (e.g. `travel_speed_kph` in `src/farmbench/catalog/equipment.ts#MachineSchema` and the sprayer's `equipment.json` row) before the fallback, and set `FALLBACK_TRAVEL_SPEED_KMH` to a distinct, documented transfer speed rather than the switch-trip constant. Update `src/farmbench/tools/registry/machinery-configure.ts:360` and `registry-work-order-activation.ts:1475`, which consume the helper.

**Regression scenarios.**
- Positive: a sprayer with a published 20 kph transfer speed accumulates the corresponding switch/transfer km and fuel, observable in `get_machinery_status` odometer and 500 km service clock.
- Negative: removing the published speed falls back to a documented constant distinct from 8 kph, and no caller-supplied speed can alter the result.

## SP-10 — Over-application cash waste not reconciled to inventory (Low, Open)

**Claim.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:1281-1301` posts the priced extra chemical (`extraL` = hours × ac/h × rate × (overapply+overlap)) as `crop_protection`/`cash` waste, but never debits the corresponding product lot. Meanwhile `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore:889-942` debits inventory at the *applied* rate when the overapply stamp is present or the machine is already overdue. Depending on system order, the overapply share can be charged twice (inventory + cash waste) while the overlap share is charged only in cash.

**Evidence class.** `source-verified`; not runtime-probed.

**Fix (exact).** Make one authority own the extra-chemical consequence. In `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, either (a) debit the product inventory lot by `extraL` with the same once-key used for the cash posting and drop the cash waste posting, letting `applySprayWorkOrderCore` value the inventory at its recorded price; or (b) keep the cash posting but change `applySprayWorkOrderCore` to debit only the booked rate (`effectData.rateLPerAcre`) and add the overlap share to the inventory debit there. Update `unitValueCents` (#1481) accordingly and document the single-writer invariant.

**Regression scenarios.**
- Positive: an overdue spray pass debits the applied product lot by exactly `extraL` and posts `crop_protection` cash once; the cents reconcile to the lot's unit value.
- Negative: a calibrated pass changes neither inventory nor waste cash, and a retried overdue pass does not double-debit either leg.

## Resolved since prior audit

The following were open or listed in the prior report / prompt note but are fixed in current source (`source-verified`). They are **not** re-reported as open.

| Item | Current source evidence |
|---|---|
| COMMON-06 — `recommendationId` absent from buy_machine schema | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` admits `recommendationId`; `src/farmbench/tools/registry-types.ts:313` mirrors `recommendation_id → recommendationId`. |
| COMMON-08 — lay-up a silent Night no-op | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` and posts one 8,500¢ line; `machinery-system.ts#applyMachineLayUp` runs at Night. |
| Invariants only at effect/tick boundaries | `src/farmbench/runner/dispatcher.ts:1620` calls `assertStateInvariants(nextState)` on post-invoke state. |
| F-EQ-02 — odometer live only in the realism ruleset | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional pass (#671) in every ruleset. |
| Over-application/overlap notice-only | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` posts `crop_protection` waste and stamps efficacy consumed by `agronomy-spray-efficacy.ts#sprayEfficacyForField`. |
| SP-03 (prompt note's "no annual cold-exposure cap") | `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6` (#1609), enforced at `machinery-system.ts:2643`. The prompt note is stale on this point. |
| SP-CAL-SCOPE (12 calibration kinds) | Not applicable to this entity: `sprayer` is in `CALIBRATION_KINDS` with a 180-day interval and a live tool, so the sprayer's 180-day clock is reachable. |

Back to the [pack index](README.md).
