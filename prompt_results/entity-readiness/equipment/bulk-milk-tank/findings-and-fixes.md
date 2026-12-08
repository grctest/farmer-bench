# Findings and fixes - bulk milk tank

Severity-ranked. Every location is from the current tree; no line was invented. Evidence class is source-verified unless stated.

## BT-01 - A new bulk tank arrives thermostat-overdue

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (lines 332-347); `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` (lines 462-478)
- **What the prompt claims:** A purchased tank can hold milk below 4 C while targeting 3 C; the thermostat calibration is a paid seam.
- **What the source does:** `deliveredCalibrationDays` maps only `plant -> planter`, `spray -> sprayer`, `harvest -> combine`. `bulk_tank` has capability `construct`, so it receives no `calibrationDays.thermostat` stamp at purchase. `calibrationOverdue` treats a missing stamp as never calibrated, so `THERMOSTAT_LAPSE_CAPACITY_FACTOR` (0.6) applies from day 0 until the agent runs `calibrate_equipment {kind:'thermostat'}`.
- **Why it matters:** A freshly bought, expensive tank silently cools at 60% capacity; at 20 C ambient the passive gain is ~2.04 C/tick while the lapsed default cooler removes only 0.9, so the tank warms toward a dump unless the agent notices and calibrates.
- **Exact fix:** In `deliveredCalibrationDays`, add a capability/id mapping for the tank (e.g. stamp `thermostat` when the machine is `bulk_tank`), or stamp `thermostat` in the `buy_machine` machine literal beside `milkCapacityL`.
- **Positive regression:** Buy a bulk_tank; assert `calibrationDays.thermostat` equals the purchase ordinal and `bulkTankCoolerCapacityCPerTick` returns full capacity.
- **Negative regression:** After `CALIBRATION_INTERVAL_DAYS.thermostat` lapses, assert capacity falls to 0.6x until recalibrated.
- **Re-verified:** `deliveredCalibrationDays` maps only plant/spray/harvest (`machinery.ts:332-347`); the `bulk_tank` row has capability `construct` (`equipment.json:990`); a missing stamp is "never calibrated" (`calibration.ts:317-319`) and the 0.6 factor applies (`dairy-operations.ts:468-477`). Confirmed Medium. (source-verified)

## BT-02 - Primary observation omits tank fill/headroom

- **Severity:** Medium
- **Location:** `src/farmbench/engine/observe.ts#buildObservation` (quality section, lines 303-312 and 553-562)
- **What the prompt claims:** `buildObservation` shows temperature and headroom before the agent commits to a pickup interval.
- **What the source does:** It publishes `tankTempC` only. Capacity/used litres are available only via `manage_dairy action=get_dairy_status` and the `TANK_FULL` rejection.
- **Why it matters:** The agent cannot see remaining buffer in the primary observation, so it must make an extra call or risk a `TANK_FULL` rejection.
- **Exact fix:** Add `usedL`/`capacityL` (from `bulkTankOccupancyLitres` and `milkCapacityL`) to the dairy quality entries in `buildObservation`, or link the enabling tool in the entry.
- **Positive regression:** With 1,500 L held, observation reports used 1,500 / capacity 2,000.
- **Negative regression:** Over-capacity state never reports negative headroom; it clamps at 0 and cites `sell_product`.
- **Re-verified:** `buildObservation` publishes only `tankTempC` (`observe.ts:303-312, 553-562`); occupancy is read in `registry-livestock.ts:1549`. Confirmed Medium. (source-verified)

## BT-03 (Medium -> Low) - Used tank bypasses the 14-day lead

- **Severity:** Low (was Medium; prompt/reality mismatch)
- **Location:** `src/farmbench/tools/registry/machinery.ts` line 882 (`const leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`)
- **What the prompt claims:** Acquisition activates the tank only after the 14-day lead.
- **What the source does:** A used purchase is immediate; only new/leased units wait. This is a documented global used-market rule, not tank-specific: the `buy_machine` description says "used listings deliver immediately" (`machinery.ts:825`) and the same branch serves every equipment row.
- **Why it matters:** The prompt's lead claim does not hold for the used path; the engine behavior is intentional and consistent.
- **Exact fix (corrected):** Update the prompt/tool prose to say used units are immediate. Do not apply the lead to used units: that would change every used-machine purchase, not just the tank.
- **Positive regression:** A used buy stamps `availableDay = today` and `machineDelivered` is true.
- **Negative regression:** A new buy stamps `availableDay = today + 14` and `machineDelivered` is false before then.
- **Re-verified:** the used-immediate branch and its tool-description documentation are current (source-verified); re-graded Medium -> Low as prompt drift.

## BT-04 - Cold exposure has no 6-night annual cap

- **Severity:** Low (shared with all machinery)
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (lines 2534-2605)
- **What the prompt claims:** Exposure loss is capped at 8% per night and 6 nights per year.
- **What the source does:** The 8% per-night cap exists in `machineColdExposureLossPct`, but there is no six-night annual ceiling; loss continues with `1/(1+count*0.25)` diminishing returns.
- **Why it matters:** A machine left out all winter loses more than the documented ceiling.
- **Exact fix:** Stop applying loss once `coldExposureCount >= 6` for the year in `applyMachineColdExposure`.
- **Positive regression:** On the 7th cold night, condition is unchanged.
- **Negative regression:** On nights 1-6, condition falls with a per-night loss <= 8%.
- **Re-verified:** `applyMachineColdExposure` has no six-night guard; loss is attenuated at `machinery-system.ts:2574-2582`. Confirmed Low; shared with the beet and chisel-plow reports (one fix covers all).

## BT-05 - `storageCapacityAvailable` is not the milk buffer

- **Severity:** Low (prompt drift)
- **Location:** `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (line 754)
- **What the prompt claims:** `storageCapacityAvailable` and `dairyTankTick` share the same persisted milk volume.
- **What the source does:** `storageCapacityAvailable` is generic structure/grain capacity (`capacity - used`); the milk buffer uses `bulkTankOccupancyLitres` in `dairy-operations.ts`.
- **Why it matters:** None functionally; the prompt names the wrong authority.
- **Exact fix:** Update the prompt to name `bulkTankOccupancyLitres`.
- **Positive regression:** n/a.
- **Negative regression:** n/a.
- **Re-verified:** `storageCapacityAvailable` is `max(0, capacity - used)` (`storage-logistics.ts:754-759`); milk occupancy is `bulkTankOccupancyLitres` (`dairy-operations.ts:414-439`). Confirmed Low prompt drift.

## BT-06 - No per-tick power cost for the cooler

- **Severity:** Low
- **Location:** `src/farmbench/engine/livestock-tick.ts` tank tick (lines 1511-1533); `src/farmbench/engine/dairy-operations.ts` paid service constants
- **What the prompt claims:** Power or service cost should be charged through the ledger rather than left implicit.
- **What the source does:** Only the paid `service_cooler` (4,500 c) and `cool_tank` (900 c) actions post cost; running the cooler every tick posts nothing.
- **Why it matters:** Cooling is not an economic drain per tick, so a working cooler is "free" energy.
- **Exact fix:** Add a small per-tick utilities debit scaled by cooler capacity in the dairy tick, posted through `postLedgerEntry`.
- **Positive regression:** A tick with a working cooler posts a utilities expense.
- **Negative regression:** A laid-up herd with no milk posts nothing.
- **Re-verified:** no per-tick power debit exists in the tank tick (`livestock-tick.ts:1511-1533`); only `service_cooler` (4,500 c) and `cool_tank` (900 c) post cost. Confirmed Low.

## BT-07 - Lease return removes an asset but no liability

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` (lines 1569-1610); `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (line 570)
- **What the prompt claims:** A lease return removes the asset and liability.
- **What the source does:** Leased machines have zero resale equity and are removed at expiry; there is no lease liability row because the lease is prepaid.
- **Why it matters:** Wording only.
- **Exact fix:** Correct the prompt wording or add a liability seam if leased capital is to be financed.
- **Positive regression:** Expiry removes the machine from `machinery.machines`.
- **Negative regression:** No NAV increase from the removal.
- **Re-verified:** `repossessExpiredLeases` removes leased machines at expiry and posts a notice only (`machinery-system.ts:1569-1607`); there is no lease liability row. Confirmed Low (wording only).

## New findings (enhancement pass)

## NEW-01 - `calibrate_equipment` re-charges an already-current calibration

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (110-308, stamp at 271-283).
- **Why it matters:** the handler always re-stamps `calibrationDays[kind]` and consumes worker hours/pay even when `calibrationOverdue` is false. For the tank thermostat (180-day interval) an agent can burn worker pay repeatedly with no benefit, and there is no `ALREADY_CALIBRATED` envelope to explain it.
- **Fix:** return a non-destructive `ALREADY_CALIBRATED` (with `nextDueDay`) when the interval is current, or price the repeat explicitly.
- **Positive regression:** a second `calibrate_equipment kind=thermostat` on the same day posts no pay and leaves the stamp unchanged.
- **Negative regression:** after 180 days the calibration still succeeds and restores the 0.6 factor.

## NEW-02 - No discrete cold-start failure or retry path for the tank

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1494-1500), `#machineColdExposureLossPct` (1525-1542); `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2534-2608).
- **Why it matters:** `coldStartFailureRisk` only scales overnight condition loss; there is no failed-start event, no `outOfService` stamp and no retry transition. The stage-08 note graded this Medium; it is re-graded Low here because the tank has no engine and the consequence is bounded condition loss, not a stuck asset.
- **Fix:** either document that cold start for the tank is condition loss only, or add a bounded failed-start envelope with an `enablingTool` retry.
- **Positive regression:** a freezing night with summer fuel can produce an explicit failed-start code and a retry that succeeds after thaw.
- **Negative regression:** a laid-up/covered tank takes zero cold loss.

## Enhancement pass summary

- BT-01 - Confirmed (Medium).
- BT-02 - Confirmed (Medium).
- BT-03 - Corrected (Medium -> Low): used-immediate is a documented global rule, not a tank defect.
- BT-04 - Confirmed (Low), shared cold-exposure cap.
- BT-05 - Confirmed (Low), prompt drift.
- BT-06 - Confirmed (Low).
- BT-07 - Confirmed (Low), wording only.
- NEW-01 - New (Low), repeat calibration re-charges.
- NEW-02 - New (Low), no discrete cold-start failure/retry.
- Counts: confirmed 6, corrected 1, invalidated 0, new 2.

