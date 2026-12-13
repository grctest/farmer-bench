# Gate 6 - Observable and actionable

Verdict: **Partially functional.** Head-rot, bird-exposure, infection, wet-holding and silo-heating signals exist with resolving tools, but sunflower has no crop-bound fungicide-window alert/deadline even though harvest settles against the dry-bean window, and the head-rot alert names no deadline.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability, herd livestock detail, baseline perturbation, standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_notices` (read); recovery tools `spray_field`, `harvest_field`, `install_wildlife_control`, `manage_storage` |
| Registration and availability predicate | read tools phase `'*'`; recovery tools `M/A/E` |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts` alert builders; `work-order-planning.ts#plantingWindowDeadlines` |
| Engine mutation | none (observation), except notices appended by Night |
| Scheduler/Night caller | `market-system.ts` Night (silo-heating / wet-limit notices); `agronomy.ts` alerts |
| Persisted state | `notices[]`, alert ids in the observation projection |
| Observation/alert | head rot (`crop:head_rot:<field>`), bird (`crop:bird_damage:<field>`), infection (`crop:infection:<field>`), `WET_HOLDING_LIMIT`, `SILO_HEATING`, planting-window deadlines |
| Recovery action | `spray_field`, `harvest_field`, `install_wildlife_control`, `manage_storage` |
| Buyer/disposal gate | not applicable (observation) |
| Ledger/NAV settlement | informational; the priced consequence is in gates 2-3 |
| Source symbols | `observe-alerts.ts` head-rot block (sunflower/dry_bean, infectionPressure >= 0.3, enablingTool `spray_field`); bird block (stage mature, >=5%, `harvest_field`/`install_wildlife_control`); `pests.ts#CROP_SPRAY_WINDOWS` (dry_bean, barley, potato only), `#cropSprayWindowAlert`; `storage-logistics.ts#siloHeatingRiskLots`; `market-system.ts` silo notice with enablingTool `manage_storage` |
| Evidence class | source-verified |

## Alert matrix

| Hazard | Alert exists | Deadline / cause / id | Enabling tool resolves |
|---|---|---|---|
| Head rot / missed protectant | Yes (`crop:head_rot:`), severity high at pressure >= 0.5 | Cause and field id; no deadline day | `spray_field` is registered |
| Fungicide window (flowering-based) | **No for sunflower.** `cropSprayWindowFor('sunflower')` is undefined; `cropSprayWindowAlert` returns null. | - | - |
| Bird exposure | Yes (`crop:bird_damage:`) | Includes percentage and past-maturity cause | `harvest_field` or `install_wildlife_control` |
| Wet bin limit | Yes (`WET_HOLDING_LIMIT`) | Includes lot id and limit hours | `manage_storage` |
| Silo heating | Yes (`SILO_HEATING`) | Includes lot, realized loss, `manage_storage` | `manage_storage` |
| Planting window | Yes (`planting_window:<field>:<crop>` deadline, sorted by due day) | Due day | `plant_field` |
| Late/final planting | `outside_catalog_window` warning in the order result | Non-blocking | - |
| Pollination shortfall | Flowering `pollinationFactor` is published in field status/quality history; bloom-spray hive hazard alert exists | - | `manage_bees` is discoverable through observations/opportunities |

## Gap detail

`crop-completion-harvest.ts` computes the Sclerotinia protectant window for sunflower from `CROP_SPRAY_WINDOWS.dry_bean` (starts 7 days before, ends 10 days after predicted flowering). The observation side never does: `CROP_SPRAY_WINDOWS` has no sunflower row, and the head-rot alert's `sprayWindowPressure` for sunflower uses generic `stand.infectionPressure` rather than `sclerotiniaDiseasePressure`. The agent is warned of pressure but not of the closing window it is actually graded against. Filed as F7.
