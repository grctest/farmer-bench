# Stage 9 — Rotation-aware planning

**Verdict: Partially functional (source-verified).** The rotation penalty is computed before a planting work order is accepted on both planting paths, but the strict refusal gate is unreachable, its policy is absent on zoned fields, and the penalty is not surfaced to the agent before commit on the default zoned path.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Rotation read before planting | `registry-work-order-planting.ts:1564-1635` (whole-field), `:2173-2184` (zoned) | source-verified |
| Interval check and warning | `collectPlantingWarnings:346-455` (`rotation_interval_short`), only called on the whole-field path | source-verified |
| Strict refusal | `rotationAcceptance(..., policy: 'strict')` at `:1569` returns `ROTATION_REJECTED` with `waitUntilYearIndex` / `alternativeCropId` | source-verified |
| Policy argument reachable | exported `plant_field` schema has no `rotationPolicy`; validation schema closed with `additionalProperties:false` | source-verified (defect) |
| Penalty reaches seed quality | `:1631` and `:2184` (`seedQuality = min(1, predicted × rotationQuality)`) | source-verified |
| History-driven penalty visible in `get_field_status` | `observability.ts:1155-1162` shows history; `:727` shows `rotationPathogenPressure`; no penalty factor | source-verified (gap) |
| Too-short interval penalised | `rotationAcceptance` interval penalty up to 0.12, consecutive 0.04/yr capped 0.15 | source-verified |
| Continuous-corn yield penalty on zoned | absent (see FH-02) | source-verified (defect) |
| Consecutive double count on zoned | see FH-01 | source-verified (defect) |

## Trace

| Element | Evidence |
|---|---|
| Public write | `plant_field` (whole-field and zoned entry points) |
| Handler | `createPlantingWorkOrder` (`registry-work-order-planting.ts`) |
| Engine | `rotationAcceptance`, `plantingRotationQuality`, `zonedRotationPenaltyFactor`, `ROTATION_INTERVAL_YEARS` |
| Persisted state | order `effectData.seedQuality`; on completion, yield potential uses seed quality |
| Scheduler/Night | order activation/completion; no extra rotation check at Night |
| Observation | `get_field_status` history + `rotationPathogenPressure`; zoned plant response lacks `rotationInterval` |
| Ledger/NAV | no direct posting; seed quality feeds yield |
| Findings | FH-01, FH-02, FH-04, FH-05 |

## Notes

- The published formula lets an agent plan a rotation, but on the default zoned path the only feedback is a silent `seedQuality` haircut; the zoned response carries no `rotationInterval` and no `rotation_interval_short` warning.
- `rotationPolicy` is read by `strictPolicyFromInput` but the schema gap means the dispatcher rejects the key before the handler runs.
