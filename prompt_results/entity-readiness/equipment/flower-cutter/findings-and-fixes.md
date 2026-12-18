# Findings and fixes — The flower cutter (`flower_cutter`)

Source-verified re-audit of the current codebase. Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Title |
|---|---|---|---|
| FC-H1 | High | Open | `cut_flowers` is an advertised work-order operation with no crop-scope gate and no settlement |
| FC-USED-NAV | Medium | Open | Used purchase mints NAV far below the cash paid |
| FC-M1 | Medium | Open | Cooler bunch capacity is advisory at cut time |
| FC-M2 | Medium | Open | The settled flower cut binds a generic `machine_operator`, not the declared cutting crew |
| FC-OBS-FLOWER | Low | Open | Flower-cut observation omits bloom window, rain risk and per-cut labour hours |
| FC-CAL-FLOWER | Low | Open | Mower cut-height/blade tolerance is not exposed or settled for flower cuts |

No Critical finding: no combine/corn-header/generic-mower fallback was found; the live flower cut requires a bound flower-scoped cutter (`machine-capability.ts:863–899`).

---

## FC-H1 — `cut_flowers` is advertised with no crop-scope gate and no settlement

**Severity:** High · **Status:** Open · **Evidence class:** source-verified

**Claim.** `cut_flowers` is in `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts:94`), in `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:29`) and maps to the `flower_cutter` specialty (`engine/scheduler/index.ts:265`). No engine handler dispatches or settles that operation: `machineCapabilityVerdict`'s crop-scoped set (`engine/scheduler/machine-capability.ts:522–526`) excludes it, `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:1738–1845`) has no `cut_flowers`/flower-cut effect branch, and no tool creates a `cut_flowers` work order. The real cut is a `harvest` work order routed through `applyFlowerHarvestCompletion`. An agent that books the advertised operation gets a failure, not a cut; a caller-supplied crop label is never scope-checked on that path.

**Evidence.** `grep "'cut_flowers'"` in `src/farmbench/engine` finds only crop-id contexts plus the `WORK_ORDER_OPERATIONS` declaration; `tools/` has zero `cut_flowers` literals. `machineCapabilityVerdict` cropScopedOperation excludes it. `applyCropWorkOrderCompletion` throws "no harvest effect" for a non-`harvest_crop` effect.

**Exact fix.**
1. `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` — keep `cut_flowers` only if it is made real; add a `flower_cut` variant to `WorkOrderEffectData` carrying `cropId`, `fieldId`, `acres`.
2. `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` — add `cut_flowers` to the `cropScopedOperation` set (line 522–526) so `headerCoversCrop(scopeEntry.crop_scope, cropId)` and `CROP_SCOPE_MISMATCH` run for it.
3. `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` — add a `flower_cut` effect branch that calls `applyFlowerHarvestCompletion`; and `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` — accept `cut_flowers` for flower ids alongside `harvest`.
4. `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (or `field-work.ts#fieldWorkToolEntries`) — expose a booking verb that emits the `flower_cut` effect; retain `cut_flowers: 'flower_cutter'` in `SPECIALTY_FOR_OPERATION` so a qualified cutter is required.

**Regression scenarios.**
- Positive: a `cut_flowers` work order on `cut_flowers` books the same cut counter, graded bunch lot, per-cut labour and grade haircut as the `harvest` path; a `flower_cutter` specialty hand can bind it.
- Negative: a `cut_flowers` order naming corn, soybean, potato or oilseed `sunflower` is refused at activation with `CROP_SCOPE_MISMATCH` and the stand/cash/ledger are unchanged; a grain combine or generic mower cannot bind it.

---

## FC-USED-NAV — used purchase mints NAV far below the cash paid

**Severity:** Medium · **Status:** Open · **Evidence class:** source-verified arithmetic

**Claim.** The buy handler stamps a used cutter's `fullConditionValueCents` to the **new** price (850,000c) and its `resaleValueCents` to `realisticResaleValueCents(condition 58, engineHours 2000)`. With `appraisalResaleCents` wear 0.40, age 0.10 and haircut 0.25, that is 850,000×0.58×0.50×0.75 = 184,875c. Cash falls by 450,000c but NAV rises by only 184,875c — a ~265,125c (≈59%) instant net-worth loss purely from acquisition. `scoring.ts:780–783` sums `machine.resaleValueCents`, so the drop is scored.

**Evidence.** `tools/registry/machinery.ts:1162–1196`; `engine/machinery.ts#realisticResaleValueCents` (580), `#machineAgeYearsAt` (1859); `engine/transaction-friction.ts#appraisalResaleCents` (122); `scoring.ts:780–783`.

**Exact fix.**
`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy_machine handler, lines 1162–1196): for `used`, set `fullConditionBasisCents = usedPrice as number` and `resaleValueCents = costCents` (the 450,000c actually paid) rather than calling `realisticResaleValueCents` on the new-price basis. Add a named helper `src/farmbench/engine/machinery.ts#acquisitionResaleBasisCents(priceCents, used, condition, engineHours)` so acquisition NAV equals cash paid and `withRecomputedResale` decays from that same basis thereafter. Keep `realisticResaleValueCents` for post-acquisition sale quotes.

**Regression scenarios.**
- Positive: buying a used cutter at 450,000c adds 450,000c to the machinery NAV bucket (and debits 450,000c cash) so net worth changes only by later wear/repair; a subsequent immediate `sell_machine` reconciles to one posted quote.
- Negative: a used purchase followed by resale must not mint or lose more than the published condition/hours/haircut basis; applied once-key prevents a second NAV or cash write on retry.

---

## FC-M1 — Cooler bunch capacity is advisory at cut time

**Severity:** Medium · **Status:** Open · **Evidence class:** source-verified

**Claim.** `applyFlowerHarvestCompletion` checks `flowerCoolingGate(state)` (serviceability) but not `flowerCoolerCapacityGate(state, bunches)`. The cut mints a graded bunch lot even when the cooler is full; only the later `hold_flowers` action enforces `COOLER_FULL`. Bunches can therefore be cut with no capacity to hold them.

**Evidence.** `crop-completion.ts:1459` (serviceability only) and `:1570–1612` (lot minted); `infrastructure-assets.ts#flowerCoolerCapacityGate` (506); `storage.ts#holdFlowers` (1803–1806).

**Exact fix.**
`src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`: import `flowerCoolerCapacityGate` and `COOLER_FULL_CODE`; compute `bunches` before settlement and, after `flowerCoolingGate` succeeds, call `flowerCoolerCapacityGate(state, Math.ceil(bunches), cooling.structureId)`. On refusal, return the same queued-order + notice shape used for `COOLING_REQUIRED` (1460–1492) with the gate's `code`, `reason` and `enablingTool` (`sell_product`/`hold_flowers`), leaving the stand, labour and ledger untouched.

**Regression scenarios.**
- Positive: a flower cut whose bunches exceed remaining cooler capacity is queued with `COOLER_FULL`, the stand stays `flowering`, and no lot or wage bill is created.
- Negative: a cooler with room accepts the cut identically and stamps the cooler's setpoints on the lot.

---

## FC-M2 — Settled flower cut binds a generic `machine_operator`, not the declared cutting crew

**Severity:** Medium · **Status:** Open · **Evidence class:** source-verified

**Claim.** `SPECIALTY_FOR_OPERATION` maps `harvest: 'machine_operator'` (which is the operation that actually settles a flower cut), while `cut_flowers: 'flower_cutter'` is dead with FC-H1. `postFlowerCutLabour` requires an employed worker, PPE and shift cap, but never checks that the worker's seam specialty is `flower_cutter`. So the advertised "qualified cutting crew" is declarative: a generic machine operator can settle a flower cut, and the `flower_cutter` specialty has no live gate.

**Evidence.** `scheduler/index.ts#SPECIALTY_FOR_OPERATION` (250–269) and `#operatorQualifiedForOperation` (327–344); `workforce.ts#WORKER_SPECIALTIES` (39–48, `flower_cutter` at 44); `labor.ts#postFlowerCutLabour` (277–318).

**Exact fix.**
1. `src/farmbench/engine/scheduler/index.ts` — add `operationSpecialtyForOrder(state, order, operation)` that returns `flower_cutter` when `operation === 'harvest'` (or `'cut_flowers'`) and `isFlowerCropId(order.effectData?.cropId)`; use it in `operatorQualifiedForOperation` in place of the raw `SPECIALTY_FOR_OPERATION[operation]` lookup, leaving non-flower harvest on `machine_operator`.
2. `src/farmbench/engine/labor.ts#postFlowerCutLabour` — additionally require the bound worker's `workerSeams` specialty to be `flower_cutter`, returning `SPECIALTY_REQUIRED` with `enablingTool: 'manage_workforce'` (action `specialty`) when missing; keep the owner/PPE fallback only when no worker is bound.

**Regression scenarios.**
- Positive: a hand without the `flower_cutter` specialty cannot bind or settle a flower cut, while one with it can; a non-flower harvest still accepts a `machine_operator`.
- Negative: an unqualified hand reassigned mid-order is refused at the scheduler's per-tick re-check without minting the lot.

---

## FC-OBS-FLOWER — Flower-cut observation omits bloom window, rain risk and per-cut labour hours

**Severity:** Low · **Status:** Open · **Evidence class:** source-verified

**Claim.** The field observation's `flowerCutting` view exposes only `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and `enablingTool`. The engine derives catalog cut-window dates, flowering stage, next-day rain risk and per-cut crew hours, but none reach the view before the agent commits acreage.

**Evidence.** `observe-views.ts:3395–3412`; type at `engine/observe.ts:1264–1269`; `flower-contract.ts#flowerCutWindowAllows`; `labor.ts#flowerCutHoursForAcres`.

**Exact fix.**
`src/farmbench/engine/observe-views.ts` (flowerCutting view, 3395–3412) add `windowStartDay`/`windowEndDay` (from `flowerCutting.windows` via `runDayFromCalendarDate`), `stage`, `rainRiskNextDays` (from the shared forecast), and `perCutLabourHours: flowerCutHoursForAcres(cropId, field.acres)`; mirror the new fields in `src/farmbench/engine/observe.ts#FieldObservation.flowerCutting` type (1264–1269). Keep `enablingTool: 'harvest_field'`.

**Regression scenarios.**
- Positive: before booking, an agent can read the open cut window, rain risk, stage and the exact crew hours the cut will post.
- Negative: an out-of-window or rain-risky stand is visibly flagged so the agent can defer; no settlement fires on the read.

---

## FC-CAL-FLOWER — Mower cut-height/blade tolerance is not exposed or settled for flower cuts

**Severity:** Low · **Status:** Open · **Evidence class:** source-verified

**Claim.** A genuine mower cut-height tolerance exists (`MOWER_CUTTING_HEIGHT_TARGET_MM = 70`, tolerance 20, `mowerCutQualityLossPct`), but `applyCalibrationConsequences` applies it only when `order.operation === 'mow_forage'` (machinery-system.ts:1367). Flower cuts are `harvest` operations whose grade is stand-derived, so a bad cut-height/blade setting is neither disclosed before acreage is cut nor reflected in stem quality. No bogus flower interval is invented — the point is a missing real check, not a false one.

**Evidence.** `calibration.ts#CALIBRATION_KINDS/#CALIBRATION_INTERVAL_DAYS` (mower 365 d, no flower key), `#mowerCutQualityLossPct`; `machinery-system.ts#applyCalibrationConsequences` (1215, 1367); `flower-quality.ts#flowerHarvestGrade`.

**Exact fix.**
`src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`: extend the mower-overdue branch (1367) to also cover an `order.operation === 'harvest'` whose `isFlowerCropId(effectData.cropId)` and whose bound implement is `flower_cutter`, applying a bounded cut-height loss to the graded lot or emitting a pre-cut `FLOWER_CUT_HEIGHT_OUT_OF_TOLERANCE` notice; and expose `machine.mowerSettings`/cut-height band for the cutter in `src/farmbench/engine/observe-views.ts` so a bad setting is visible before booking.

**Regression scenarios.**
- Positive: an overdue/out-of-tolerance blade setting on the cutter produces a disclosed notice before a flower cut and a bounded stem-quality haircut consistent with `mowerCutQualityLossPct`.
- Negative: a calibrated, in-tolerance cutter settles the cut with no added penalty, and a non-mower implement is unaffected.

---

## Resolved since prior audit (do not re-report as open)

| Item | Resolution in current source |
|---|---|
| COMMON-06 — `recommendationId` absent from closed buy-machine schema | `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` includes `recommendationId`; alias normalized; handler consumes a persisted advice read (`machinery.ts:999–1045`). |
| COMMON-08 — lay-up a silent Night no-op | `tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500c ledger line; `unlay_machine`/`draw_machine_from_layup` are real transitions. |
| "Invariants only at effect/tick boundaries" | `runner/dispatcher.ts:1620` runs `assertStateInvariants(nextState)` on post-invoke state. |
| F-EQ-02 — odometer live only in realism ruleset | `machinery-system.ts#applyMachineOdometer` runs unconditionally every phase every ruleset (line 671). |
| Stale Critical-absence premise | `catalog/data/equipment.json` has exactly one `flower_cutter` entry with exact `[cut_flowers, sunflower_flowers]` scope (line 749). |
| FC-M2 partial remediation | `SPECIALTY_FOR_OPERATION` now maps `cut_flowers → flower_cutter` and `flower_cutter` is a valid `WORKER_SPECIALTIES` key; the gap that remains is on the settled `harvest` path (reported above). |
| Cold-start/cooler authorities present | `machinery.ts#COLD_START_UPSET_PCT`, `#COLD_WEAR_MULTIPLIER`; `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` re-exported by `infrastructure-service.ts`. |

Back to the [pack index](README.md).
