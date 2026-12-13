# Stage 1 - Orientation

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_field_status`, `get_herd_status` (and `get_apiary_quality` for the
bee pair), `get_profit_levers`, `get_observation`.

## Evidence matrix

| Gate | Result | Tool | Registration | Readout | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_field_status` | one entry | field, zones, block/pasture/enterprise use | `src/farmbench/tools/registry/observability.ts` | source-verified |
| Exposed | Pass | `get_herd_status` | one entry | herd detail, capacity, welfare band, withdrawal, care ages | `src/farmbench/tools/registry/foundation.ts:137` | source-verified |
| Exposed | Pass | `get_profit_levers` | one entry | opportunity list sorted by relevance, phantom tools dropped | `tools/registry/profit-levers.ts:21`; `engine/profit-opportunities.ts:1031-1066` | source-verified |
| Exposed | Pass | `get_observation` | one entry | notices and alerts merged from forage, perennial, livestock and apiary owners | `tools/registry/observe.ts:315`; `engine/observe-views.ts:4416-4426` | source-verified |
| Reachable | Pass | both domains coexist | `activeDomains` pushes `livestock` for any herd and `apiary`/`bees` for any colony; neither excludes the other | `engine/active-domains.ts:11-35` | source-verified |
| Reachable | Pass | shared capacity | one labour system, one machinery fleet and one scheduler are shared by both domains | `engine/systems.ts#createStandardSystems`; `engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Effective | Pass | canonical order | both domains advance inside the fixed system set (`scheduler`, `agronomy`, `livestock`, `apiary`, `markets`, `finance`) | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `systems.ts#standardSystemNames` | source-verified |
| Observable | Partial | forage alerts | `forageAlerts` entries carry no `enablingTool` (IG-01) and the budget alert is a static projection (F19-02) | `engine/forage.ts:1595-1650` | source-verified |

## Notes

- The opening farm already carries one layer herd, so the livestock domain is active from day 1 and the pair can be built without a domain bootstrap.
- No read was executed.
