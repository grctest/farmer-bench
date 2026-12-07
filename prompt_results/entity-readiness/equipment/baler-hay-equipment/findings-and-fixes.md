# Findings and fixes — Baler + hay equipment

Severity: Critical / High / Medium / Low. No runtime probe was performed; all findings are source-derived.

## BALER-01 (High) — Bale calibration/quality debit is bound to the tractor, and the notice path never matches the lot

- **Location:** `src/farmbench/engine/forage.ts:1274` (`applyForageWorkOrderCompletion`, `baler = state.machinery.machines.find(m => m.machineId === order.machineId)`); `src/farmbench/engine/machinery-system.ts:1358` (`applyCalibrationConsequences`, `lotIndex = forage?.lots.findIndex(c => c.inventoryLotId === \`L-${order.id}\`)`).
- **What the prompt claims:** the baler's bale density/size calibration is a live seam and an overdue baler loses real bale quality.
- **What the source does:** `order.machineId` is the **tractor** (the baler is `configuredAttachmentId`/`attachmentId`, see `registry-work-order-activation.ts:1112`). `tractor.calibrationDays?.['baler']` is always undefined, so `calibrationOverdue` (`calibration.ts:304`, missing stamp ⇒ true) always returns true: every bale loses 6% (`BALER_MAX_QUALITY_LOSS_PCT`) no matter the baler's real calibration, and calibrating the baler never clears it. Separately, forage lots are minted with `canonicalForageInventoryLotId(...)` (`forage.ts:1034`), so the `L-${order.id}` lookup in the Night notice path never matches and that debit is dead.
- **Why it matters:** the advertised calibration loop is inverted (always-on, un-clearable) and a second debit is dead; the agent cannot improve bale quality by calibrating.
- **Fix:** in `applyForageWorkOrderCompletion`, resolve the working implement the same way `workingMachineId` does (`machinery-system.ts:201`): `order.configuredAttachmentId ?? boundMachine.attachmentId ?? boundMachine.configure?.attachmentId`, then read that machine's `calibrationDays['baler']`. In `applyCalibrationConsequences`, match the lot by `lot.inventoryLotId` against the order's settled lot (or carry the lot id on the order), not `L-${order.id}`.
- **Positive regression:** buy a baler, leave it uncalibrated → first bale loses 6%; run `calibrate_equipment {kind:'baler'}` → next bale loses 0%; the Night notice fires once and only when overdue.
- **Negative regression:** a calibrated baler behind a worn tractor must not lose 6%; a tractor with no baler attached must not be read for a baler stamp.

## BALER-02 (Medium) — Bale quality is priced from the power unit's condition

- **Location:** `src/farmbench/engine/scheduler/index.ts:2397` (`condition = machines.find(m => m.machineId === (progressed.machineId ?? order.machineId))?.condition`).
- **What the prompt claims:** a worn baler must not mint the same premium lot as a serviced one.
- **What the source does:** the condition passed to `forageBaleQualityFactor` is the tractor's, not the baler's.
- **Why it matters:** baler condition does not price bale quality; tractor condition does.
- **Fix:** resolve the attachment condition via `workingMachineId` (or `order.configuredAttachmentId`) before building `forageQuality`.
- **Positive regression:** same tractor, baler at 40 vs 100 → lower quality factor at 40.
- **Negative regression:** a worn tractor with a fresh baler keeps the fresh-baler factor.

## BALER-03 (High) — Custom baling contractor is recorded-only

- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts:778` (`baling: 'bale_straw'`), description `:199`.
- **What the prompt claims:** the custom-hire contractor is a reachable alternative with its own cost.
- **What the source does:** baling books crew-days, locks a cost and moves no forage; only harvest/spray/till apply field effects.
- **Why it matters:** an agent cannot substitute custom baling for owning the baler; the option is decorative.
- **Fix:** route `baling` through the forage settlement (e.g. create/settle a `bale_forage` order for the field's ready windrow) or refuse it with `ENABLING_TOOL_REQUIRED {enablingTool:'manage_forage'}` instead of charging for a no-op.
- **Positive regression:** a ready windrow + contractor baling → a real lot appears and the contractor cost is posted once.
- **Negative regression:** a wet windrow + contractor baling → refused, no lot, no charge.

## BALER-04 (Medium) — A wet windrow burns fuel and wear before the bale is refused

- **Location:** fuel draw `src/farmbench/engine/machinery-system.ts:400-426`; refusal `src/farmbench/engine/forage.ts:922`; requeue `src/farmbench/engine/scheduler/index.ts:2438`.
- **What the prompt claims:** a wet windrow queues the job without consuming fuel for nothing.
- **What the source does:** the order progresses (tractor diesel + baler wear) and only at completion does `baleForage` refuse (`WET_BALING_COMBUSTION_RISK`), then requeues.
- **Why it matters:** sunk cost for a guaranteed failure; the agent is not stopped at booking.
- **Fix:** add a moisture precondition in `manage_forage schedule bale_forage` (and/or activation) that returns a resumable block before progress when `windrow.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT`.
- **Positive regression:** wet windrow → order blocked at creation, no fuel/wear.
- **Negative regression:** 19% windrow still books (combustion-risk bale) as today.

## BALER-05 (Medium) — `resaleValueAtCondition` ignores engine hours

- **Location:** `src/farmbench/engine/machinery.ts:488`.
- **What the prompt claims:** resale prices the baler from condition and hours.
- **What the source does:** only condition is used; `realisticResaleValueCents` (`:565`) and auction (`:1822`) include hours.
- **Why it matters:** private sale and auction quote different bases for the same machine.
- **Fix:** price private sale through `realisticResaleValueCents(machine, condition)` or add the hours factor.
- **Positive regression:** 2,000 h baler quotes lower than a 0 h baler at equal condition.
- **Negative regression:** a leased machine (resale 0) still quotes 0.

## BALER-06 (Low) — Prompt drift in shared machinery constants and symbol visibility

- **Cold wear:** prompt says 2; reality `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`, used `machinery-system.ts:448`).
- **Repair downtime:** prompt says "2/4 days plus parts delay"; reality `base + partsDelay − express(1) − yard(1)` (`machinery.ts:994`).
- **Symbols:** `runScheduledMaintenance` (`machinery-system.ts:2614`), `applyMachineLayUp` (`:2404`), `applyCalibrationConsequences` (`:1166`), `applyMachineOdometer` (`:2323`) are module-private, not exported as the prompt implies.
- **Tool exposure:** `machineryToolEntries` (`registry/machinery.ts:628`) is the machinery status/acquire surface; bale operations are exposed by `start_work_order` (`registry/scheduler.ts:341`) and `manage_forage` (`registry-work-order-forage.ts:31`), not by `machineryToolEntries`.
- **Fix:** update the prompt/lat docs, or export the helpers if external callers are intended.

## BALER-07 (Low) — Night automatic lay-up posts no 8,500¢ charge

- **Location:** `applyMachineLayUp` `src/farmbench/engine/machinery-system.ts:2404` (no ledger) vs `lay_up_machine` `src/farmbench/tools/registry/machinery-logistics.ts:1394`.
- **What the prompt claims:** `applyMachineLayUp` charges 8,500¢.
- **What the source does:** only the tool path posts the charge; automatic Night lay-up is free.
- **Fix:** either post the charge in the Night path (idempotent per year) or correct the prompt/docs.
- **Positive regression:** first freeze → one 8,500¢ line for an auto-laid-up machine.
- **Negative regression:** a machine already laid up by the tool is not charged again at Night.

## BALER-08 (Medium) — A new baler is "overdue" from day 0

- **Location:** `deliveredCalibrationDays` `src/farmbench/tools/registry/machinery.ts:332` (only plant/spray/harvest stamps); `calibrationOverdue` `src/farmbench/engine/calibration.ts:317`.
- **What the source does:** purchase stamps no `baler` calibration, so the first bale is penalised until the agent runs the calibration routine.
- **Why it matters:** combined with BALER-01 the penalty cannot be cleared by calibrating the baler.
- **Fix:** stamp `baler`/`mulcher` at delivery (or treat a never-calibrated new machine as calibrated for one interval), and fix BALER-01.
- **Positive regression:** new baler's first bale is not penalised; after 365 d it is.
- **Negative regression:** a used baler with an unknown history still starts overdue.
