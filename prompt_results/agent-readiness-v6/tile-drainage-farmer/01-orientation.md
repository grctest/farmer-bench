# 63.1 Orientation
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, `get_infrastructure_status` | observability `*`; infrastructure `*` order60.01; water M/A/E action=manage_water | observability.ts:2380s projectFieldBlocks; infrastructure.ts:854; water-operations.ts:310 | read-only | n/a | `field.drainage`, infra assets | tileInstalled/condition/effectiveMm/outlet/blowoutProb/enablingTool | none | `observability.ts#getFieldStatus` drainage block, `infrastructure.ts#get_drainage_status:848`, `water-operations.ts#status:337` | source-verified | Partial |

get_field_status correctly publishes tileConditionPct=(??1)×100, waterway×100, effectiveMm, sediment, enablingTool install/repair (observability.ts:2387-2404).
N63-4 (Low): get_drainage_status (infrastructure.ts:888-911) reports tileConditionPct=**1** when condition undefined (should 100), waterwayConditionPct as raw fraction (0–1 not %), blowoutProbability even when tileInstalled=false (uses storm formula without installed gate — settlement blowoutProbabilityForField returns 0 untiled, agronomy-field-weather.ts:76), enablingTool always 'repair_tile' even intact/untiled, probability omits outletControl/outletSetDay so differs from settlement. fieldId read via stringArg only (:870) — field_id works only via dispatcher normalization.
manage_water_ops status publishes outlets (mode/setDay) but not blocked state/effective coefficient.
Verdict: **Partial** — main read correct, drainage-specific read buggy.
