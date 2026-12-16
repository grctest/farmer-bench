# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`events.ts` passes `assetIds` to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS`; `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (`src/farmbench/engine/events.ts`; `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`).

## Entity-specific checks

- Storm damage is capped at 40% and flood exposure at 15% for `STRUCTURE_DAMAGE_EVENT_IDS`; a damaged ditch feeds the same condition/service gates.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
