# Stage 02 — Site and soil: best and worst ground (barley)

**Stage question:** Are soil class, pH, trafficability, compaction, stones, frost-pocket, rain/hail variation, rotation interval and Fusarium pressure read by the barley decision path, and does the mulch bonus reach soil state?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Field-status and farm-plan tools registered. |
| Reachable | ✔ | source-verified | Field soil state exists in opening scenario. |
| Executed | ✔ | source-verified | Tillage/planting read and mutate soil. |
| Effective | ◐ | source-verified | Rotation pressure and mulch credit wired; no barley-specific branch. |
| Observable & recoverable | ◐ | source-verified | Trafficability/pH views are shared. |
| Settled & durable | ✔ | source-verified | Soil persists in `FieldState`. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`get_field_status` → `soil.ts` / `land-state` → planting/tillage (`crop-operations.ts`) → soil mutation → `rotationPathogenPressure` at stand creation → harvest `MULCH_BONUS_CROPS` credit → observation.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Trafficability | `src/farmbench/engine/soil.ts` `isTrafficable`, `soilTrafficabilityReason` | source-verified | Present (shared) |
| pH factor | `src/farmbench/engine/soil-grading.ts#phQualityFactor` | source-verified | Present |
| Rotation interval | `src/farmbench/engine/crop-quality.ts:1643` `ROTATION_INTERVAL_YEARS` | source-verified | Present |
| Pathogen host groups | `src/farmbench/engine/crop-quality.ts:1612` `ROTATION_PATHOGEN_HOST_GROUPS` | source-verified | Cereal group shared |
| Fusarium pressure | `src/farmbench/engine/crop-quality.ts:1685` `rotationPathogenPressure` | source-verified | Present |
| Mulch bonus includes barley | `src/farmbench/engine/timing-curves.ts:1141` `MULCH_BONUS_CROPS` | source-verified | Present |
| Frost-pocket math | `src/farmbench/engine/frost-pocket-math.ts` | source-verified | Present (shared) |

## Source-verified specifics

- Barley is in the same cereal host group as wheat/oats via `ROTATION_PATHOGEN_HOST_GROUPS`, so a preceding cereal raises pathogen pressure; a legume/cover predecessor returns `rotationQualityCreditEligibleSuccessor` (`crop-quality.ts:633`).
- `MULCH_BONUS_CROPS` contains barley (`timing-curves.ts:1141-1150`), so the stubble mulch credit can reach the harvest establishment bonus.

## Gaps

- No barley-specific Fusarium pressure test was found; the head-blight disease block is shared (`crop-completion-harvest.ts` disease timing).
- Display-before-commit of pH/compaction/stone is shared field-status behaviour, not barley-verified.
