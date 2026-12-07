# Stage 5 -- Early threats

Frost kill, crusting emergence loss and replant decision.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_replant_advice`, `get_field_status`, `plant_field replant:true` |
| Reachable | pass | `*` reads; replant mutation phase-gated |
| Executed | pass | `createAgronomySystem` (`agronomy.ts:1209`), `frostKillFactor` (`timing-curves.ts:248`) |
| Effective | pass | `crustingEmergenceLossFraction` uses real texture (`crop-zones.ts:1585`) |
| Observable/recoverable | pass | replant alert with `enablingTool: get_replant_advice` (`observe-alerts.ts:1188`) |
| Settled/durable | pass | stand loss persisted |
| Repeatable/economical | not verified | no run |

## Trace

- Engine: `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1209`),
  `frostKillFactor` (`src/farmbench/engine/timing-curves.ts:248`),
  `crustingEmergenceLossFraction` (`:481`), `replantTriggered` (`:597`).
- Guards: `crop-zones.ts:1606` guards `replantTriggered` with `hasReplantTriggerForCrop`;
  `observability.ts:2707` guards on `supported` and a valid planting day.
- Deprecated helper: `crustingStandFactor` (`timing-curves.ts:233`) delegates to the live
  curve with a hard-coded `'loam'` texture -- no live caller.
- Source symbol: `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`,
  `#frostKillFactor`, `#replantTriggered`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- Evidence class: **source-verified**.

## Notes

SP-03 (prior) is verified resolved: the live crusting path passes the field texture, and
`crustingStandFactor` is an explicit deprecated wrapper.
