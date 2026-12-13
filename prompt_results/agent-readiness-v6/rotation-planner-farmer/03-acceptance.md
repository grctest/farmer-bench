# Stage 3 - Acceptance

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Acceptance scoring and years-since are correct and caller-forgery-safe, but the only live planting consumer uses them as a refusal only under an explicit strict policy; by default they are advisory reasons.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | acceptance | - | `rotationAcceptance` | none | - | reads bounded history | reasons, penaltyFactor | - | `src/farmbench/engine/field-history.ts:149-215` | source-verified |
| Executed | years since | - | `yearsSinceHistoryCrop` | none | - | 4-season history | - | - | `field-history.ts:116-132` | source-verified |
| Effective | planting gate | `plant_field` `rotationPolicy` | `registry-work-order-planting.ts:1454-1475` | refuses only strict | - | - | `ROTATION_REJECTED` | - | `src/farmbench/tools/registry-work-order-planting.ts:1454-1475` | source-verified |
| Effective | zone penalty | - | `rotationPenaltyForZone` | none | - | zone store | - | - | `crop-zones.ts:1524` (no caller) | source-verified |
| Effective | zoned daily quality | - | `zonedRotationPenaltyFactor` | quality factor | agronomy tick | zoneHistories | - | yield | `agronomy.ts:1996`; `field-history.ts:554-577` | source-verified |
| Effective | planting quality | - | `plantingRotationQuality` | none | - | - | - | - | `field-history.ts:660-679` (only dead caller) | source-verified |
| Observable | history truth | `get_field_status` | - | none | - | engine-written | - | - | `observability.ts:500-570` | source-verified |

## Trace

- `rotationAcceptance` computes the required interval from the crop catalog,
  years since the last same-crop season, trailing consecutive seasons, advisory
  reasons and a penalty factor floored at 0.7 (`field-history.ts:149-215`).
  It returns `accepted: true` unless `policy === 'strict'` and reasons exist;
  strict returns `ROTATION_REJECTED` with `plant_field` as the enabling tool.
- History is written by the engine at harvest (`withFieldHistory`, keeping
  four seasons) and zone series are mirrored at zone commit, so a caller
  cannot inject a crop year or a stale sequence
  (`field-history.ts:27-49, 585-644`).
- `plant_field` reads the policy from `rotationPolicy` and only refuses in
  strict mode (`registry-work-order-planting.ts:1454-1475`).

## Findings

- **RP-01 (High, prior R-01).** Default planting never refuses a tight
  rotation; the penalty is advisory and no default settlement applies
  `penaltyFactor`. Fix: apply `penaltyFactor` to planting quality by default,
  or refuse by default with an explicit override.
- **RP-04 (Medium).** `rotationPenaltyForZone` (`crop-zones.ts:1524`) has no
  caller; zone rotation reaches settlement only through the acre-weighted
  `zonedRotationPenaltyFactor`.
- **RP-03 (Medium).** `plantingRotationQuality` is only called by
  `withPlantingHistoryQuality`, which has no caller, so the planting-time
  initial-quality path is dead (`field-history.ts:660-701`).
