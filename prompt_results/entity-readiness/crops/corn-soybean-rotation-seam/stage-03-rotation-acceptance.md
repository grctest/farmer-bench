# Stage 3 - Rotation acceptance

Verdict: **Partially functional**: strict-mode rejection is live, but the establishment quality factor is dead in production.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `rotationAcceptance` computes reasons, consecutive years and a bounded penalty factor | source-verified | `src/farmbench/engine/field-history.ts:154-215` |
| Interval table: corn 1, soybean 1, canola 2, potato/alfalfa/dry_bean 3, pumpkin/sunflower 2 | source-verified | `src/farmbench/engine/crop-quality.ts:1643-1659` |
| In strict policy, a reasoned planting is rejected with `ROTATION_REJECTED`, an enabling tool and advice | source-verified | `field-history.ts:206-214` |
| The strict rejection is live at planting | source-verified | `src/farmbench/tools/registry-work-order-planting.ts:1452-1480` |
| The default policy is advisory | source-verified | `src/farmbench/tools/registry-work-orders.ts:127-143` (`strictPolicyFromInput` returns `'advisory'` unless asked) |
| `plantingRotationQuality` computes interval penalty x legume-predecessor credit | source-verified | `field-history.ts:660-679`; credit 1.02 for soybean/alfalfa/cover_mix predecessor (`:69-88`) |
| `withPlantingHistoryQuality` is the only writer of `initialQuality` | source-verified | `field-history.ts:681-700`, write at `:694-698` |
| Neither has a production caller | source-verified | repository-wide grep: only `field-history.ts` itself and tests (`tests/field-history.test.ts`, `tests/helper-wiring.test.ts`) |
| The advisory `penaltyFactor` is not consumed anywhere else | source-verified | the only reader is `plantingRotationQuality` |

## Complete trace

- **Public tool/action and schema**: `plant_field` (and companions) in `src/farmbench/tools/registry-work-order-planting.ts`; `rotationPolicy` is an optional input.
- **Registration/availability**: standard planting entries.
- **Handler**: `registry-work-order-planting.ts:1452-1480`.
- **Engine mutation**: on strict rejection, none; otherwise the planting proceeds with no rotation-derived quality.
- **Scheduler/Night caller**: scheduler runs the resulting planting order.
- **Persisted state and invariants**: rejection leaves state unchanged; history invariants remain valid.
- **Observation/alert**: `ROTATION_REJECTED` payload with `yearsSince`, `requiredIntervalYears`, `consecutiveYears`, `reasons`, `enablingTool`, `advice`.
- **Ledger/NAV settlement**: none directly; the missing quality would have changed yield.

## Findings

- **CS-01 (High)**: the soybean-after-corn establishment bonus (and the corn-after-corn quality penalty) never reaches a stand. Fix: call `withPlantingHistoryQuality` in the planting path (before the stand is created) so `initialQuality` is persisted from `plantingRotationQuality`, or fold the factor into the stand's initial quality directly. Positive regression: soybean planted after corn starts at `1.02 x` the base quality while corn after corn starts below 1. Negative regression: a strict-mode corn-after-corn planting is still rejected and a no-history planting keeps quality 1.
