# Findings and fixes — Field cultivator (15 ft)

## FC-01 — Second purchase of a starting-fleet id is not refused (Medium)

- **Location:** `src/farmbench/tools/registry/machinery.ts:607-610` (`duplicateEquipmentAcquisition`), called from `buy_machine` `:971` and `lease_machine` `:1718`.
- **Claims:** COMMON-01 caveat; the guard should refuse a duplicate acquisition.
- **Source:** the helper returns `false` when the id is in `starting_fleet`, bypassing the owned-machine check.
- **Why it matters:** an agent already holding the opening cultivator can stack a second identical unit; inconsistent with non-starting-fleet equipment.
- **Fix:** drop the `opened` early return (or scope it to the first acquisition only).
- **Positive regression:** second buy -> `DUPLICATE_EQUIPMENT`.
- **Negative regression:** first buy of a different id -> `OK`.

## FC-02 — Cold-start/cold-exposure not applicable to a tankless implement (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560`.
- **Claims:** cold start and exposure apply to the entity.
- **Source:** machines without `fuelTankL` and `winterExposureEligible` are skipped.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on the cultivator.
- **Fix:** document the exemption or flag stored implements if exposure is intended.
- **Positive regression:** an eligible implement loses condition on a freeze.
- **Negative regression:** a tankless non-eligible implement is unchanged.

## FC-03 — No-till refusal omits the enabling tool (Low)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:531-540`.
- **Claims:** a refusal discloses the next enabling tool.
- **Source:** `TILLAGE_SYSTEM_CONFLICT` carries no `enablingTool`.
- **Why it matters:** agent friction on recovery.
- **Fix:** add `enablingTool: 'set_tillage_system'`.
- **Positive regression:** payload contains the tool.
- **Negative regression:** other codes unchanged.

## FC-04 — Overdue depth gauge not disclosed before a pass (Low)

- **Location:** `engine/calibration.ts:309-320`; `engine/crop-operations.ts:1748-1758`; `engine/machinery-system.ts:1000-1030`.
- **Claims:** calibration consequences are disclosed.
- **Source:** the debit applies on fuel and seedbed quality but no pre-pass alert names the gauge.
- **Why it matters:** the agent discovers the cost after the fact.
- **Fix:** emit a machinery observation when `calibrationOverdue('cultivator_depth', ...)` is true.
- **Positive regression:** an alert appears before the pass.
- **Negative regression:** a calibrated implement has no alert.
