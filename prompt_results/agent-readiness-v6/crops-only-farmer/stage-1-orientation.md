# Orientation — crops-only farmer

**Verdict: Partially functional — field status lacks ruleset/zone capability (CRO-03) and soil-test deadline (CRO-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity` | registries live | source-verified |
| Reachable | opening-state field/weather predicates | status tools reachable | source-verified |
| Observation | trafficability, growth stage, pending inputs, resume conditions | live | source-verified |
| Zone signal | no `zoneCapable` in field status (CRO-03) | `strict` at `observe.ts:386` is spray-label only | source-verified |
| Soil delay | no `resultDueDay` (CRO-05) | latency hidden | source-verified |

## Trace

The agent can see trafficability, growth stage and work-order resume conditions, but no tool-level signal tells it that zone slicing needs `realism_v1`, and soil-test latency is not a scheduled deadline. CRO-03/CRO-05.

## How to fix

Publish `ruleset`/`zoneCapable` in `get_field_status` and `resultDueDay` in soil-test rows.
