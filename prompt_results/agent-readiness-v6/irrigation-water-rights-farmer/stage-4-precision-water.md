# Stage 4 — Precision water

Tools: `set_variable_irrigation` (`M/A/E`), `schedule_fertigation` (`M/A/E`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | VRI setter and fertigation scheduling registered through field-work/expansion groups | source-verified | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:70`; `field-work.ts#fieldWorkToolEntries` |
| Reachable | Field must have zones; factors bounded 0.5-1.5 | source-verified | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation:136-159` |
| Executed | Settlement maps zones; work-order creators exist for both legs | source-verified | `variable-irrigation.ts#settleVariableIrrigation:100`; `registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder:1190` |
| Effective | VRI factors change effective mm per zone | source-verified | `variable-irrigation.ts:113-123`; `water-rights.ts:1749-1760` |
| Observable/recoverable | Invalid zone/rate refused with `VALIDATION_ERROR`; unknown field `UNKNOWN_FIELD` | source-verified | `variable-irrigation.ts:143-158` |
| Settled/durable | Settlement persisted on field seam; cleared on new VRI rates | source-verified | `variable-irrigation.ts#withIrrigationSettlement:127`; `:162` |
| Repeatable/economical | Per-zone maps can be reset; sensor advice noisy | source-verified / not re-probed | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice:197` |

## Trace

- **Tool/schema:** zoneId + factor list; fertigation pairs an irrigation and fertilizer order.
- **Registration/availability:** `M/A/E`; requires management zones.
- **Handler:** `setVariableIrrigation`; `scheduleFertigation` creates both work orders.
- **Engine mutation:** field `variableIrrigation` rates; `vriSettlement`.
- **Scheduler/Night caller:** irrigation completion settles VRI; fertilizer leg via crop completion.
- **Persisted state/invariants:** zone factors and settlement; cleared on re-set.
- **Observation/alert:** sensor advice is explicitly noisy and not hidden truth.
- **Ledger/NAV:** fertilizer cost posts on the second leg.
- **Source symbol:** `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`.

## Defects

- **F27-01:** VRI factors below 1 reduce delivered soil water while the permit/energy charge stays on the full applied mm.

## Verdict

**Partially functional.** VRI is bounded and persisted and caller zone maps cannot fabricate moisture; the accounting mismatch is the defect.
