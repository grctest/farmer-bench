# Findings and fixes — Field cultivator (15 ft)

## FC-01 — Second purchase of a starting-fleet id is not refused (Medium)

- **Location:** `src/farmbench/tools/registry/machinery.ts:607-610` (`duplicateEquipmentAcquisition`), called from `buy_machine` `:952` and `lease_machine` `:1731` (the original report cited `:971`/`:1718`, which are stale).
- **Claims:** COMMON-01 caveat; the guard should refuse a duplicate acquisition.
- **Source:** the helper returns `false` when the id is in `starting_fleet`, bypassing the owned-machine check.
- **Why it matters:** an agent already holding the opening cultivator can stack a second identical unit; inconsistent with non-starting-fleet equipment.
- **Fix:** drop the `opened` early return (or scope it to the first acquisition only).
- **Positive regression:** second buy -> `DUPLICATE_EQUIPMENT`.
- **Negative regression:** first buy of a different id -> `OK`.
- **Re-verified:** `duplicateEquipmentAcquisition` still returns `false` for a starting-fleet id (`src/farmbench/tools/registry/machinery.ts:602-614`); the callers are `buy_machine` at `:952` and `lease_machine` at `:1731` (source-verified).
- **Fix assessment:** Needs improvement. Dropping the early return unconditionally would also refuse a second unit of every starting-fleet model, including machines that are intentionally multi-unit (trucks, tractors). Scope the guard to "same equipmentId already owned and no distinct machine identity was requested", or decide the fleet policy centrally in the COMMON-01 owner; coordinate with the other equipment reports before changing the shared guard.

## FC-02 (corrected scope) — Cold start does not apply, but cold exposure does reach the tankless implement (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560`.
- **Claims:** cold start and exposure apply to the entity.
- **Source:** machines without `fuelTankL` and `winterExposureEligible` are skipped.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on the cultivator.
- **Fix:** document the exemption or flag stored implements if exposure is intended.
- **Positive regression:** an eligible implement loses condition on a freeze.
- **Negative regression:** a tankless non-eligible implement is unchanged.
- **Re-verified (corrected):** the skip at `src/farmbench/engine/machinery-system.ts:2557-2562` requires **both** `fuelTankL === undefined` **and** `winterExposureEligible !== true`. The starting cultivator is minted with `winterExposureEligible: true` (`src/farmbench/engine/scenario.ts:590-613`), as is every purchased machine (`src/farmbench/tools/registry/machinery.ts:1158`), so `applyMachineColdExposure` does charge it on freezing nights using `sprayerWaterFreezeRisk` (`machinery-system.ts:2570-2593`), and the Night wear pass computes the same cold risk (`:377-383`). Only the fuel-based cold **start** is inapplicable, because the implement has no tank (source-verified).
- **Fix assessment:** Needs improvement. The original "not applicable" scope is wrong for exposure; document only that cold start is fuel-gated while cold soak applies through `winterExposureEligible`, or clear the flag if implements should be exempt. No new observation is needed.

## FC-03 — No-till refusal omits the enabling tool (Low)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:531-540`.
- **Claims:** a refusal discloses the next enabling tool.
- **Source:** `TILLAGE_SYSTEM_CONFLICT` carries no `enablingTool`.
- **Why it matters:** agent friction on recovery.
- **Fix:** add `enablingTool: 'set_tillage_system'`.
- **Positive regression:** payload contains the tool.
- **Negative regression:** other codes unchanged.
- **Re-verified:** the work-order refusal at `src/farmbench/tools/registry-work-orders.ts:531-540` has no `enablingTool`; the contractor path already includes it for the same code (`src/farmbench/tools/registry/machinery/hire-contractor.ts:298-308`), and the notice map supplies `set_tillage_system` (`src/farmbench/engine/observe-alerts.ts:3259`) (source-verified).
- **Fix assessment:** Valid but incomplete: patch both emitters (work-order and contractor) so the code cannot disagree; the observation map already names the tool, which is why this stays Low.

## FC-04 (corrected) — Overdue depth gauge is disclosed only during the pass, not before it (Low)

- **Location:** `engine/calibration.ts:309-320`; `engine/crop-operations.ts:1748-1758`; `engine/machinery-system.ts:1000-1030`.
- **Claims:** calibration consequences are disclosed.
- **Source:** the debit applies on fuel and seedbed quality but no pre-pass alert names the gauge.
- **Why it matters:** the agent discovers the cost after the fact.
- **Fix:** emit a machinery observation when `calibrationOverdue('cultivator_depth', ...)` is true.
- **Positive regression:** an alert appears before the pass.
- **Negative regression:** a calibrated implement has no alert.
- **Re-verified (corrected):** a notice already exists - `CULTIVATOR_DEPTH_UNCALIBRATED` is emitted with the message "Stale cultivator depth gauge adds draft/fuel burn and coarsens the seedbed; calibrate_equipment with kind cultivator_depth" (`src/farmbench/engine/machinery-system.ts:1307-1317`), in addition to the fuel uplift (`:1010`) and the seedbed factor (`src/farmbench/engine/crop-operations.ts:1745-1758`). What remains true is only that the notice fires while the till order is progressing, not before it is committed (source-verified).
- **Fix assessment:** Valid but narrowed. Reuse the existing `CULTIVATOR_DEPTH_UNCALIBRATED` code in a pre-commit observation rather than adding a second notice; do not claim the debit is invisible.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FC-01 | Corrected - guard still bypasses starting-fleet ids, but callers are `machinery.ts:952`/`:1731`, not 971/1718; fix needs scoping |
| FC-02 | Corrected - cold exposure does apply through `winterExposureEligible: true`; only fuel-based cold start is inapplicable |
| FC-03 | Confirmed - work-order payload lacks `enablingTool`; contractor path has it |
| FC-04 | Corrected - `CULTIVATOR_DEPTH_UNCALIBRATED` notice exists during the pass; only pre-pass disclosure is missing |

Counts: 1 confirmed / 3 corrected / 0 invalidated / 0 new.
