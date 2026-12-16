# Stage 4 - Imagery and prescriptions

Goal: `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`; a fresh reading changes real per-zone rates, management zones work, `NO_MANAGEMENT_ZONES` names the soil test, and irrigation/fertilizer orders require activation.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | imagery tools in `imageryToolEntries`; `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation` in `cropAnimalExpansionToolEntries` | committed-artifact |
| Reachable | pass | prescription needs management zones; `NO_MANAGEMENT_ZONES` names `soil_test` in precision-grid mode | committed-artifact |
| Executed | pass | `applyImageryPrescription` refuses a stale order and charges `PRESCRIPTION_COST_CENTS` 45,000 before writing per-zone factors | committed-artifact |
| Effective | **partial** | `setVariableIrrigation` accepts caller zone factors in [0.5, 1.5] with no evidence or normalization against imagery/soil reads; a caller can set the maximum factor directly for free | source-verified (`src/farmbench/engine/variable-irrigation.ts:136-165`) |
| Observable / recoverable | pass | duplicate zones rejected, unknown zone rejected, imagery expiry alerts two days ahead | committed-artifact |
| Settled / durable | pass | `variableIrrigationFactor` scales effective water in irrigation settlement; malformed entries rejected wholesale | committed-artifact |

## Trace

- Tools: `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`.
- Owner symbols: `src/farmbench/engine/imagery.ts#orderImagery`, `#applyImageryPrescription`, `#imageryAlerts`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#irrigationZoneIds`, `#variableIrrigationFactor`, `#settleVariableIrrigation`; `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`.
- Night caller: irrigation settlement.
- Invariants: at most `MAX_VRI_ZONES` entries, known zone ids.
- Ledger/NAV: imagery order, prescription fee, water energy.

## Findings

- **PA-03 (Medium)** direct VRI accepts unverified caller multipliers up to 1.5. See `findings-and-fixes.md`.
