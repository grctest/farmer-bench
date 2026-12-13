# Stage 6 - Live path versus advisory

`advanceWasteNightTick` must be called from the Night chain, `wasteInspectionOutcome` from the paths that claim it, and any documented-but-uncalled helper must be identified honestly.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Night tick is called | Pass | source-verified | `src/farmbench/engine/finance/lending-night.ts:61`, `171` |
| Inspection is called from automation | Pass | source-verified | `src/farmbench/engine/automation.ts:50`, `447-454` |
| Inspection is called from the Night tick | Pass | source-verified | `src/farmbench/engine/waste-system.ts:683-692` |
| `manureStorageSafe` has a caller | Pass (corrected) | source-verified | `src/farmbench/engine/manure-storage.ts:1199`; `src/farmbench/tools/registry/manure.ts:623` |
| `manureReconciliation` has a caller | Pass (corrected) | source-verified | `manure-storage.ts:567`, `713`, `1214`; `src/farmbench/tools/registry/manure-storage.ts:135` |
| Other helpers are not merely re-exported | Pass | source-verified | `wasteDutyCostCents` -> `chargeWasteDuty` (`waste-system.ts:156-197`), called by tools (`src/farmbench/tools/registry/operations.ts:226`, `377`); `deadStockDeadlineHours` -> `deadStockCompliance` (`livestock-husbandry.ts:1502-1506`) |
| Pollution rider is live | Pass | source-verified | `#activatePollutionRider:919-933`; the tool posts the premium (`src/farmbench/tools/registry/manure.ts:930+` region and `operations.ts:857+`); `#pollutionRiderFor:936-947` feeds liability (`:299-333`) |

## Full trace

- **Public tool/action:** the tools in stage 1.
- **Handler:** `operations.ts`, `manure.ts`, `automation.ts`.
- **Mutation:** waste state and rider.
- **Night caller:** `lending-night.ts:171`; automation rules run on their own Night pass.
- **Observation:** status tools and alerts.
- **Ledger effect:** duty costs, fines, rider premium.
- **Source symbols:** `advanceWasteNightTick`, `wasteInspectionOutcome`, `manureStorageSafe`, `manureReconciliation`, `activatePollutionRider`.
- **Evidence class:** source-verified.

## Analysis

The prompt's two suspicions are both stale: `manureStorageSafe` and `manureReconciliation` are called on production paths. The rider, previously a dead claim, now has both an activation tool and a liability consumer.

## Stage findings

None.
