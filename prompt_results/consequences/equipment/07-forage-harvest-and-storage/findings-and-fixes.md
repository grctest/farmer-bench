# Findings and fixes — forage harvest and storage

Re-derived from the current tree on 2026-12-28. Evidence class `source-verified` for every finding; no runtime probe was executed.

## Resolved since prior audit

The prior report recorded **zero findings** and a **`Not verifiable`** verdict. The prompt anchors still resolve, so no prior finding is re-asserted as a missing anchor. Two prior claims are handled explicitly:

| Prior claim | Status | Current evidence |
|---|---|---|
| "Every cited `src/...ts#symbol` resolves and appears beyond its own declaration" (prior report) | **Still open / superseded in part** | The symbols resolve, but four are source-verified **zero-caller** helpers today: `engine/calibration.ts#mulcherCalibrationLossPct`, `engine/shop.ts#quoteCustomHireReplacement`, `engine/shop.ts#customHireWindowAvailable`, `engine/scheduler/work-orders.ts#customHireWindowCostCents`. `engine/forage.ts#forageGradeAfterRain` is also zero-caller. `mowerSettings` is read by `mowerCutQualityLossPct` but never written in `src/`. Declaration presence is not a live consequence. |
| "Not verifiable — no fixed-seed dispatcher probe executed" (prior report) | **Still open** | No probe was authorized for this pass either; all findings are `source-verified`. |

No prior finding can be marked "resolved by a new gate" because none were raised; the corrected findings below are the first re-derived set since the prior pass.

---

## Critical

None. No invariant violation, double-post, or unbounded mint was found in the scoped paths (`engine/state/invariants-extra.ts#assertForageState` holds over the derived writers).

## High

### H1 — Baler calibration stamp is read from the tractor; every bale always loses 6% quality
- **File / symbol:** `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (baler lookup); `src/farmbench/engine/calibration.ts#balerCalibrationLossPct`.
- **Caller chain:** `manage_forage schedule bale_forage` -> work order bound to the **power unit** (`order.machineId` = tractor; activation's `needsTractorImplement` + `machineCapabilityVerdict` reject binding the baler itself because `required_power_hp = 75`) -> completion looks up `state.machinery.machines.find(m => m.machineId === order.machineId)` -> reads `calibrationDays?.['baler']` from the **tractor** (undefined) -> `calibrationOverdue` returns true -> `balerCalibrationLossPct(true) = 6`.
- **Persisted before / after:** `baler.calibrationDays.baler` set -> bale completion still multiplies `settledQuality = windrow.qualityPct × 1 × (1 − 0.06)`; lot `qualityPct`, `valueCentsPerKg`, inventory `valueCents` all 6% low.
- **Ledger / NAV:** no direct ledger entry; book and realised NAV are systematically 6% low on every bale.
- **Evidence:** source-verified.
- **Fix:** resolve the working machine exactly as the Night pass does, e.g. `const workingId = workingMachineId(state, order, order.machineId); const baler = machines.find(m => m.machineId === workingId) ?? machines.find(m => m.machineId === order.machineId);` and read `baler.calibrationDays?.['baler']`. Export `workingMachineId` (it is currently module-local in `engine/machinery-system.ts`) or add a small `boundImplementForOrder(state, order)` helper.
- **Positive regression:** buy a used baler, attach it to a tractor, `calibrate_equipment {kind:'baler'}` on the baler, mow dry, bale; assert lot `qualityPct === windrow.qualityPct × machineConditionFactor` (no 6% debit) and `forage.lots[0].qualityPct` matches the pre-calibration bale plus 6%.
- **Negative regression:** same flow without baler calibration; assert the bale loses exactly 6% quality and the `BALER_UNCALIBRATED` notice/call is attributable to the baler `machineId`.

### H2 — Mower calibration debit is mathematically inert
- **File / symbol:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`; `src/farmbench/engine/calibration.ts#mowerCutQualityLossPct`, `#MowerSettings`.
- **Caller chain:** `mow_forage` completion in the same tick -> Night/phase machinery pass -> `order.operation === 'mow_forage' && overdue('mower')` -> `mowerCutQualityLossPct(machine.mowerSettings)`; `mowerSettings` is never written anywhere in `src/` (no `configure_machine` field, no scenario seed, no calibration tool), so `deviation = 0`, `conditionerPenalty = 0`, loss `0`. The notice still claims `took 0.0% forage quality`.
- **Persisted before / after:** no windrow change despite the overdue stamp; only a notice is added.
- **Ledger / NAV:** none (the paid `calibrate_equipment` call has a cost but buys nothing).
- **Evidence:** source-verified.
- **Fix:** either (a) write `mowerSettings` from a public `configure_machine`/calibration call (cutting height, conditioner) and use it here, or (b) derive an overdue debit independent of settings: `const qualityLossPct = overdue('mower') ? MOWER_UNCALIBRATED_LOSS_PCT : 0` with a published bounded constant, and keep the settings-based refinement for machines that carry it. Remove the "0.0%" message when the debit is 0.
- **Positive regression:** configure/calibrate a mower (height = target, conditioner on), mow, assert `MOWER_UNCALIBRATED` is absent and the windrow `qualityPct` is the base value. **Negative regression:** mow with `calibrationDays.mower` older than 365 days and no settings; assert windrow `qualityPct` is reduced by the published constant and the notice reports a non-zero percentage.

### H3 — Mulcher calibration has zero live callers
- **File / symbol:** `src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct`, `#MULCHER_MAX_RESIDUE_LOSS_PCT`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (advertises baler/mulcher routines).
- **Caller chain:** `calibrate_equipment {kind:'mulcher'}` stamps `calibrationDays.mulcher`; no engine path reads it. `applyCalibrationConsequences` has no `mulch`/`terminate_cover` branch. `crop-operations.ts` mulch branch never calls `mulcherCalibrationLossPct`.
- **Persisted before / after:** calibration stamp present, but `field.residueKgHa` after mulch is identical with and without the stamp.
- **Ledger / NAV:** worker hours and any calibration cost are spent for zero effect.
- **Evidence:** source-verified.
- **Fix:** in `applyFieldOperationCompletion`'s `mulch` / `terminate_cover` branch, read the working implement (`workingMachineId`), compute `mulcherCalibrationLossPct(calibrationOverdue('mulcher', …))`, and fold it into the residue-incorporation factor (e.g. `residueFactor *= 1 − loss/100`) and emit a `MULCHER_UNCALIBRATED` notice.
- **Positive regression:** calibrate the mulcher, mulch a field; assert `residueKgHa` drops by `0.6 × condition` only. **Negative regression:** mulch with an overdue mulcher stamp; assert `residueKgHa` is further reduced by the bounded 5% (and termination residue is reduced similarly) and the notice names `calibrate_equipment {kind:'mulcher'}`.

### H4 — Barn bale combustion / fire warning never sees `manage_forage` bales
- **File / symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight`, `#lotsInStructure`; `src/farmbench/engine/forage.ts#baleForage` (inventory literal).
- **Caller chain:** Night -> `applyStorageCombustionNight` -> `lotsInStructure(state, structure.id)` filters `lot.storageStructureId === structure.id`. The `baleForage` inventory row writes `storageQuality.storageId` and `storageQuality.moisturePct` only (no `storageStructureId`, no top-level `moisturePct`), so no manage_forage bale is ever in `lots`; the wet-bale branch, `BALE_COMBUSTION_WARNING`, `BALE_FIRE_NIGHTLY_CHANCE_CAP` chance, `recordSafetyIncident` and structure repair never fire for them.
- **Persisted before / after:** barn bales from manage_forage never appear in `lotsInStructure`; only the separate `advanceForageNight` combustion draw applies.
- **Ledger / NAV:** structure/fire repair and safety costs never post; expected insurance/asset effects on the barn are unreachable.
- **Evidence:** source-verified.
- **Fix:** stamp `storageStructureId` on the bale inventory row using a mapping from `ForageStorageId` to the matching structure (e.g. `barn` -> the `barn` structure id), and set top-level `moisturePct` (and optionally `wetHoldingHours`) on the row so `applyStorageCombustionNight`'s `hay` filter matches.
- **Positive regression:** bale at 21% into `barn`, run Night; assert `lotsInStructure` includes the bale and `BALE_COMBUSTION_WARNING` appears. **Negative regression:** 16% hay in barn produces no warning and no safety incident.

### H5 — Winter ration bypasses the unsafe-forage feed refusal
- **File / symbol:** `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage`, `#topUpWinterReserve`; `src/farmbench/engine/waste-system.ts#unsafeForageConsumptionBlock`.
- **Caller chain:** Night `livestock-tick` -> `topUpWinterReserve` -> `consumeStoredForage` reduces each `hay`/`silage` lot regardless of `isUnsafeForageLot` (grade unsafe, moisture ≥22, or `foragePriceFactor <= 0.75`). `unsafeForageConsumptionBlock` is only called from the `waste-system` notice/disposal pass.
- **Persisted before / after:** a combustion-risk hay lot's kg are debited into `herd.feedReserveKg`; the lot is not refused at the trough.
- **Ledger / NAV:** free feed consumes the unsafe lot's book value; the disposal duty/notice in `waste-system` also charges separately.
- **Evidence:** source-verified.
- **Fix:** in `consumeStoredForage`, skip lots where `unsafeForageConsumptionBlock(lot, clock) !== null` (add `clock` to the helper or pass an `isUnsafeForageLot` predicate from the caller).
- **Positive regression:** safe hay (16% moisture, `foragePriceFactor 1.0`) feeds normally and reduces `inventory`/`feedReserveKg`. **Negative regression:** a 21.9% bale (risk > 0) or a `foragePriceFactor <= 0.75` lot is skipped by `topUpWinterReserve`; assert the lot remains in inventory and a refusal/notice is produced.

### H6 — Cut-window replacement (custom hire) is dead code
- **File / symbol:** `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `#customHireWindowAvailable`; `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowCostCents`, `#customHireWindowAvailable`; `src/farmbench/tools/registry/machinery/hire-contractor.ts` `RECORDED_ONLY_CONTRACTOR_SERVICES`.
- **Caller chain:** no public tool calls the three helpers (grep across `src/` finds only their declarations/internal references). `hire_contractor {service:'baling'}` is recorded-only (books crew-days and debits a cost; immediate bailing is rejected; it cannot create a windrow/bale or preserve the cut window).
- **Persisted before / after:** none (never invoked).
- **Ledger / NAV:** the quoted replacement fee (`8,500¢/day + 900¢/ac`) is never charged.
- **Evidence:** source-verified.
- **Fix:** expose a public action (e.g. `manage_forage {action:'hire_replacement', orderId}` or a `repair_machine` option) that calls `customHireWindowAvailable` with week crew-days and `quoteCustomHireReplacement`, debits the returned `feeCents` once, and, where the window is inside `forageCutWindow`, advances or completes the order without minting a lot (recorded-only completion consistent with the helper's comment).
- **Positive regression:** break the mower mid-window; call the replacement action; assert `feeCents` is debited once, order progresses, and there is no phantom lot/machine. **Negative regression:** the same call with no crew capacity free returns `available:false` and posts nothing.

### H7 — `rake_forage` can be repeated to mint windrow quality up to 100
- **File / symbol:** `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (rake branch); `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`.
- **Caller chain:** `manage_forage {action:'schedule', operation:'rake_forage'}` can be scheduled again and again on the same windrow; every completion sets `qualityPct = Math.min(100, windrow.qualityPct + 2)`. Nothing tracks a raked flag or a once-per-windrow stamp, and the scheduling branch has no existing-rake refusal (only `mow_forage` checks for a conflicting order).
- **Persisted before / after:** repeated `rake_forage` completions drive `windrow.qualityPct` from its rain/delay-degraded value up to 100, which raises `forageBaleQualityFactor`, `valueCentsPerKg`, `quantity` and the final sale payment.
- **Ledger / NAV:** each rake costs worker/machine time and fuel, but the quality gain is effectively a state-derived mint that any player can farm.
- **Evidence:** source-verified.
- **Fix:** stamp `rakedYearIndex`/`rakedDay` on the windrow (or a `rakeCount` cap) and refuse a second rake while the flag is current; if the design wants rake recovery, cap the total recovery (e.g. once +2, or +2 only when `rainHits > 0`).
- **Positive regression:** a fresh windrow accepts one `rake_forage`, gains +2 quality once, and the next rake is refused/no-ops. **Negative regression:** rain-damaged windrow is raked once and the resulting quality is capped at the published recovery ceiling.

## Medium

### M1 — Night baler calibration branch targets a non-existent lot id
- **File / symbol:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`candidate.inventoryLotId === 'L-${order.id}'`).
- **Detail:** real ids are `canonicalForageInventoryLotId` = `L-FORAGE-<year>-<day>-<seq>` (`core/ids.ts`) and straw is `L-<order.id>-STRAW` (`crop-operations.ts`). The branch can never match, so the intended lot lookup is dead; worse, fixing only the lookup would apply a second 6% loss on top of H1.
- **Evidence:** source-verified.
- **Fix:** delete the branch (the completion-side H1 fix is the single writer), or use the canonical id and remove the completion-side factor. Ensure exactly one 6% debit per lot.
- **Regression:** run a `bale_forage` completion over one tick with an overdue baler; assert the lot's quality is debited once (not 12%) and the notice is emitted once.

### M2 — Severe-moisture heating / unsaleable / wet-bale refusal branch is unreachable
- **File / symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`heating = moisturePct >= 22`), `#forageLotSaleBlockReason`, `#haySiloHeatingRisk`, `#baleForage` (refuses `>= 22`).
- **Detail:** `baleForage` returns `WET_BALING_COMBUSTION_RISK` at `>= 22`, so no lot with `>= 22` can exist from the live path; `heatingRisk`, `unsaleable`, the 1.6× spoilage multiplier and the `WET_BALING_COMBUSTION_RISK` sale refusal are dead.
- **Evidence:** source-verified.
- **Fix:** either keep the baling gate and align the downstream flags to the reachable band (`moisturePct > safeMax` -> heating), or add an explicit "bale anyway" override path (documented hazard notice, higher risk) that produces the `>=22` lot. In either case make the heating/unsaleable threshold consistent with the baling rule.
- **Regression:** attempt a bale at 21.9% and assert `combustionRiskPct > 0`, `heatingRisk` is meaningful, and a subsequent sale attempt is refused or discounted from the same truth. Attempt at 22% and assert refusal or the documented override.

### M3 — No cleaning seam for forage implements
- **File / symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#clean_implement` (tillage/planter only); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (fouling uplift only for `till`/`plant`).
- **Detail:** there is no cutterbar/pickup/drum/knotter/mulcher-teeth clean, no residue/chemical contamination state, and no cost/historical record on the four implements.
- **Evidence:** source-verified.
- **Fix:** extend `clean_implement` to accept mower/baler/mulcher, add a `forageHygiene` record (last cleaned year/day, residue product id), fold a bounded fouling/wear uplift and a refuse-to-switch-crop gate into `machineCapabilityVerdict` for `mow_forage`/`rake_forage`/`bale_forage`/`mulch`/`terminate_cover`.
- **Regression:** bale alfalfa then immediately mow a cover mix without cleaning -> gate/noise; after `clean_implement` on the mower -> accepted with the cost posted.

### M4 — No storage-move / dry recovery for a baled lot
- **File / symbol:** `src/farmbench/engine/forage.ts#baleForage` (writes immutable `storageId`); no move tool exists.
- **Detail:** the recovery narrative ("move to a better storage") cannot be performed; the only remedies are `sell_forage` and `manage_forage status`.
- **Evidence:** source-verified.
- **Fix:** add a `manage_forage` action to re-home a lot: verify destination headroom, adjust occupancy, debit the destination `costCentsPerKg`, keep the lot id, and update `storageQuality`. Cap once per day per lot.
- **Regression:** move a field-stack bale to barn; assert occupancy moves, storage cost posts once, and the monthly loss rate becomes 0.5%.

### M5 — No machinery-PTO / mulcher stone-throw safety incident path
- **File / symbol:** `src/farmbench/engine/safety.ts#recordSafetyIncident` (callers only in `infrastructure-assets.ts`).
- **Detail:** worker injury exists generically in `labor-system.ts`, but no operation-level safety roll is tied to mower/baler/mulcher operation, PPE, PTO or stone throw.
- **Evidence:** source-verified.
- **Fix:** add an operation-keyed injury hazard (`machineSafetyHazard`) consumed in `machinery-system.ts` per worked hour, running `recordSafetyIncident` on hit and applying the existing worker-injury availability gate.
- **Regression:** mulcher pass on a stony field at low PPE -> bounded hazard/incident with availability effect; with PPE and a stone-free field -> no incident.

## Low

### L1 — `forageGradeAfterRain` has zero live callers
- **File / symbol:** `src/farmbench/engine/harvest.ts#forageGradeAfterRain`.
- **Detail:** the rain grade consequence is live via `harvestQualityOverlay` + `baleMustinessGradeCap` in `baleForage`, but the named helper has no caller. Keep or delete; do not treat its presence as proof of a separate grade step.
- **Evidence:** source-verified.

### L2 — Bale quality condition reads the tractor, not the implement
- **File / symbol:** `src/farmbench/engine/scheduler/index.ts` (`forageQuality.machineConditionPct` from `progressed.machineId`).
- **Detail:** `implement.condition` affects work rate/wear but the bale quality multiplier reads the power unit's condition. With H1 fixed this should read the `workingMachineId` as well.
- **Evidence:** source-verified.
- **Fix:** reuse the H1 working-id helper for `machineConditionPct`.
- **Regression:** wear the baler to 50% and assert bale `qualityPct` is lower by the published condition factor while the tractor stays healthy.

### L3 — Documentation/over-claim of calibration value
- **File / symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` description (claims baler/mulcher routines clear bounded debits).
- **Detail:** true only after H1–H3 are fixed. Otherwise the tool description overstates the effect.
- **Evidence:** source-verified.
