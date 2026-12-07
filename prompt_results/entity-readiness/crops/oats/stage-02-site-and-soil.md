# Stage 02 — Site and soil: best and worst ground (oats)

**Stage question:** Are soil texture, pH, trafficability, compaction, stones, per-field rain/hail variation, rotation pathogen pressure and mulch residue read by the oats decision path and shown before the agent commits?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `get_field_status` and farm-plan/field tools are registered. |
| Reachable | ✔ | source-verified | Field state (`FieldState.soil`) is carried in the opening scenario; no oats-specific lock. |
| Executed | ✔ | source-verified | Tillage/planting read field soil through `crop-operations.ts` and `crop-completion.ts`. |
| Effective | ◐ | source-verified | Rotation pathogen pressure and mulch credit are wired; no oats-specific display evidence. |
| Observable & recoverable | ◐ | source-verified | Trafficability helpers exist; pH/compaction/stone shown through field status views. |
| Settled & durable | ✔ | source-verified | Soil state persists in `FieldState`. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`get_field_status` / field views → `src/farmbench/engine/soil.ts` and `land-state` → planting/tillage handlers in `crop-operations.ts` → soil mutation (pH, compaction, residue) → `rotationPathogenPressure` / `MULCH_BONUS_CROPS` at harvest → observation views. No oats-specific branch was found; oats uses the shared small-grain path.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Trafficability read | `src/farmbench/engine/soil.ts` `isTrafficable` / `soilTrafficabilityReason` | source-verified | Present (shared) |
| pH quality factor | `src/farmbench/engine/soil-grading.ts#phQualityFactor` | source-verified | Present (shared) |
| Rotation pathogen pressure | `src/farmbench/engine/crop-quality.ts:1685` `rotationPathogenPressure` | source-verified | Present |
| Mulch bonus includes oats | `src/farmbench/engine/timing-curves.ts:1141` `MULCH_BONUS_CROPS` (oats listed) | source-verified | Present |
| Cool-season base 4.4 °C | `oats.json` `gdd.base_c` | source-verified | Present |
| Base temperature reflected in field status | `src/farmbench/engine/phenology.ts#effectiveGddForDay` / `stageForStandGdd` | source-verified | Used in stand advance |

## Source-verified specifics

- `MULCH_BONUS_CROPS` contains `oats` (`timing-curves.ts:1141-1150`), and the mulch carry state is read by `mulchCarryStateForField` (`timing-curves.ts:1186`).
- `rotationPathogenPressure` (`crop-quality.ts:1685`) is the shared host-group pressure function; oats is a small grain and shares the cereal host group via `ROTATION_PATHOGEN_HOST_GROUPS` (`crop-quality.ts:1612`).
- The 4.4 °C base is the lowest of the small grains (barley 4, wheat higher), so oats is modelled as the most cool-tolerant; this is a data property, not a special code branch.

## Gaps

- No oats-specific code path proves that pH/compaction/stone penalties are displayed before the agent commits; they are shared field-status outputs. This is an observation, not a defect.
- Frost-pocket/elevation microclimate is handled generically (`frost-pocket-math.ts`); no oats-specific frost-pocket test was found.
