# Gate 6 - Observable and actionable

Verdict: **Partially functional.** Shatter, head-rot, crust and wet-limit alerts exist with resolving tools; there is no bin-heat or dryer-temperature signal because no dry-bean lot can enter a bin or dryer, and the wet-limit notice has no reachable fix.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_notices`; recovery `harvest_field`, `spray_field`, `manage_storage`, `plant_field` |
| Registration and availability predicate | read `'*'`; recovery `M/A/E` |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts`; `work-order-planning.ts#plantingWindowDeadlines` |
| Engine mutation | none |
| Scheduler/Night caller | Night notices |
| Persisted state | `notices[]` |
| Observation/alert | `crop:bean_shatter:` (`harvest_field`), `crop:head_rot:` (`spray_field`), `crop:crust:`, `WET_HOLDING_LIMIT` (`manage_storage`) |
| Recovery action | see tools |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | informational |
| Source symbols | `observe-alerts.ts` bean-shatter block (uses `dryBeanPodShatterLb`), head-rot block (dry_bean/sunflower), crust block; `market-system.ts` wet-limit notice |
| Evidence class | source-verified |

## Alert matrix

| Hazard | Alert | Cause/severity/id | Enabling tool resolves |
|---|---|---|---|
| Pod shatter past Oct 20 | Yes | days past, ~lb accrued (flat cap), `harvest_field` | Yes |
| Head rot / missed protectant | Yes | field id, pressure severity, `spray_field` | Yes |
| Crusting | Yes | loss %, `get_replant_advice` | Yes |
| Wet bin limit | Yes | lot id and limit hours, `manage_storage` | Tool exists, but its drying action refuses the lot |
| Bin heating | **No reachable lot** | - | - |
| Dryer over-temperature | **No reachable lot** | - | - |

The wet-limit notice tells the agent to manage storage, but the only manage-storage moisture actions (`dry_batch`) refuse a pound dry-bean lot; aeration is accepted. That is a partial dead-end, not a fully resolving hint.
