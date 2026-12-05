# 1 Orientation — Partially functional (source-verified)

| Tool | Registration | Evidence |
|---|---|---|
| `get_herd_status` | `tools/registry/foundation.ts:135,1006` | paginated herd/cohort/individual detail (25-row cap per lat tool-plumbing) |
| `get_species_status` | `tools/registry/species-husbandry.ts:81` phase * | herds with speciesDetail + due count from `speciesChoreAlerts` |
| `get_welfare_report` | `tools/registry/animal-care.ts:803` | `livestock-welfare.ts` welfareIndex/bands (lat: premium floor 65, minimum 50) |
| `manage_predation status` | `tools/registry/predation.ts:27` | predator risk, controls, guardian assignment, hygiene |
| `get_observation` | observe.ts; `engine/observe.ts:buildObservation` | `speciesChoreAlerts` folded in observe-views.ts:3394; due count :4117 |
| `get_profit_levers` | profit-levers.ts:21 | sheep opportunities gated on herd/pasture state |

Due dates: `speciesChoreAlerts` (species-husbandry.ts:657) computes due chores
from last-chore stamps + intervalDays (hoof 60d, parasite 45d, dog-walk 7d) —
visible via get_species_status due count + observation alerts. BCS/feed cover:
herd_status + forage budget (stage 6). Predator risk: manage_predation status.

Gap: get_species_status returns only herds **with** speciesDetail registered
(filter :95) — an unregistered sheep herd shows no due chores there until
register_species_detail or a chore enables the seam; observation alerts
cover `speciesChoreAlerts` over all herds (verify: alerts derive from
registered detail too). Agent must discover registration — Medium friction.
