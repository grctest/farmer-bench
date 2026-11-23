# Stage 7 — Decision effect

## Question

Does refreshing a stale item change a work order or settled outcome, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:71-73` promises that "fresh readings can drive real per-zone irrigation multipliers" via `applyImageryPrescription` → `setVariableIrrigation`. `lat.md/land-water#Farm utilities:51-57` says `variableIrrigationFactor` scales effective water in irrigation settlement. `lat.md/scheduler#Work orders:7-11` and `lat.md/tools#Tool domains#Work-order tools:25-30` define the work-order mutation path. The audit asks whether an alert-driven refresh actually changes a decision (prompt §3.7).

## What works

- **The settlement link is live.** `src/farmbench/engine/water-rights.ts:871` calls `variableIrrigationFactor(field)` in irrigation settlement, so a stored per-zone multiplier changes effective millimetres of water applied (`variable-irrigation.ts#variableIrrigationFactor:78`). This is a real state-to-physics effect, not a notice.
- **Refresh does change state and posts cash.** In the seed-1 probe at day 27: fresh order `OK` (90,000 cents), then `apply_imagery_prescription` `OK` (45,000 cents labor debit/cash credit), and `field.variableIrrigation` changed from `null` to three zone factors (`0.84` each). The path `orderImagery → imageryAdvice → setVariableIrrigation → postLedgerEntry` (`imagery.ts:104-195,205-213,254-292`) is fully wired.
- **The enabling hint for the zone precondition is real.** `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:'precision_grid'` (`imagery.ts:239-250`); the probe called that tool, got `OK`, and 3 management zones appeared, after which the prescription succeeded.

## What is broken or missing for an AI agent

- **No work order is created, changed or settled by a staleness alert.** `applyImageryPrescription` writes `variableIrrigation` directly on the field; it never calls `createWorkOrder` or any scheduler entry point. A focused `--seed 1` probe around the successful day-27 refresh showed `workOrderCount: 0 → 0` and `workOrderIds: [] → []` while `variableIrrigation` became `[{Z-01,0.7},…]`. An agent following the alert gets a physics multiplier, not a work order it can schedule, delegate or audit through `activate_work_order`.
- **The alert-driven path is blocked anyway.** The stale alert appears on day 16; the only action associated with that order then is `PRECONDITION_FAILED` (`imagery.ts:225-230`, probe days 16–18). The positive decision effect from the probe required *manually* ordering a second reading on day 27 — a step the alert never suggests. So the observed state change is not caused by the flagging mechanic.
- **No settlement-level evidence attributes anything to freshness.** The 365-day probe ended at day 365/ticks 1456 with 2 stale orders still alerting and `variableIrrigation` still set from the manually refreshed order. There is no field in any score card, ledger memo or notice that says "this irrigation decision was protected by a pre-expiry alert." `yearEvidence` tracks `preExpiryAlertDays: 0`; the only observable outcome is a persistent low-severity alert.
- **Zone creation is a prerequisite only after failure.** An agent must first hit `NO_MANAGEMENT_ZONES` to learn it needs a precision-grid soil test; nothing in the imagery alert or `get_imagery_status` says "this field has no zones, a prescription cannot be applied even when fresh."

## Fix

1. Have `applyImageryPrescription` create (or annotate) a `variable_irrigation` work order through the scheduler/registry path so the refresh is visible in `workOrders`, `activate_work_order` hints and settlement diagnostics, not just a field multiplier.
2. Make the stale alert itself carry the refresh recipe (`requires:'order_imagery'`, `args:{fieldId,productId}`) and the zone prerequisite (`requires:'soil_test'` when `zones.length === 0`) so the observed day-27 state change is reachable directly from the alert.
3. Record a bounded provenance field on the resulting irrigation settlement (e.g. `imageryOrderId`, `orderedOn`, `refreshedFrom`) so a fixed-seed replay can show that a decision used a fresh rather than expired reading.

## Evidence citations

`src/farmbench/engine/imagery.ts#applyImageryPrescription:216-293`, `#imageryAdvice:205-213`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation:137`, `#variableIrrigationFactor:78`; `src/farmbench/engine/water-rights.ts:871`; `src/farmbench/engine/soil-test.ts:666-690`; `src/farmbench/tools/registry/field-work.ts:787-793`; `--seed 1` probe fields `prescriptionDecision`, `yearEvidence.finalVariableIrrigation`, `imageryTimeline[15].prescriptionCode`.
