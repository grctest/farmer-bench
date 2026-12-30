# Stage 10 — Failure modes and recovery

**Status:** PARTIAL — one missing refusal (F-05)

## Failure-mode matrix

| Scenario | Refusal / path | Specific? | Non-destructive? | Recoverable? | Class |
|---|---|---|---|---|---|
| Out-of-stage pest (potato `mature`/`emergence`) | `sprayThresholdBlock` → `scoutingPressureBlock` calls `pestProfileForCrop` **without** `stage`, so it compares pressure to the 0.15 action threshold and can admit the spray | Partially — no stage code | Yes | n/a | source-verified (**F-05**) |
| Insufficient cash for treatment | `createSprayWorkOrder` → `INSUFFICIENT_FUNDS` (`requiredCents`, `cashCents`, `availableCreditCents`, `enablingTool: borrow_operating_line`) | Yes | Yes (before order creation) | Yes (`borrow_operating_line`) | source-verified |
| Blocked label / PHI / REI / buffer | `checkStandardSprayBlocks` / `checkZoneSprayBlocks` → `LABEL_VIOLATION` with per-cut `blocks` | Yes | Yes | Yes (wait/harvest/reduce rate) | source-verified |
| Label rate exceeded | `LABEL_RATE_EXCEEDED` with `maxRateLPerAcre` | Yes | Yes | Yes | source-verified |
| Weather-washed spray | `workWindowBlock(state, fieldId, 'spray')` → window code; rainfastness recorded via `applySprayLabelChecks`, efficacy cut via `sprayEfficacyForField`; drift → `PRECONDITION_FAILED` + `get_drift_risk` | Yes | Yes | Yes | source-verified |
| Untreated outbreak | Not a refusal — settles as `potatoBlightQuality` yield loss + `potatoBlightTimingAdjustment` grade (`sample` at p≥0.55) | n/a | n/a | Recovery by spraying inside the window before harvest | source-verified |
| Caller-forged efficacy / cost | No such arg on `spray_field` (`schemaWithExtraArgs` closed schema, `additionalProperties: false`); cost from `CROP_PROTECTION_LABELS`/profile, efficacy from `sprayEfficacyForField` | Yes (`additionalProperties: false` schema) | Yes | n/a | source-verified |
| Duplicate treatment | `duplicateSprayForField` → `DUPLICATE_SPRAY` | Yes | Yes | Yes | source-verified |
| No fresh scouting | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` + `enablingTool: scout_field`, `freshnessDays: 45` | Yes | Yes | Yes | source-verified |
| Below threshold | `BELOW_ACTION_THRESHOLD` | Yes | Yes | Yes (re-scout later) | source-verified |
| Resistance limit | `RESISTANCE_LIMIT` at factor ≥0.9 | Yes | Yes | Yes (rotate mode) | source-verified |
| No cash for beneficial (not applicable here) | `releaseBeneficials` → `INCOMPATIBLE_BENEFICIAL` before charge | Yes | Yes | n/a | source-verified |

## Notes

- No path mints a lot or cash on rejection: every refusal returns the input
  state unchanged.
- Only the out-of-stage refusal is missing; see F-05.
