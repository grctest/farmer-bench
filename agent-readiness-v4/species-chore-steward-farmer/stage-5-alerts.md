# Stage 5 — Alerts (v4)

**Intended behavior (lat.md).** Due-work alerts should drive the next chore before neglect, with enough information to judge cost and effect (`lat.md/livestock-systems.md#Species-specific husbandry`).

**Works now.** `speciesChoreAlerts` (`src/farmbench/engine/species-husbandry.ts:205-256`) computes `daysSince` per chore and emits named alerts for brooder, litter, hoof, parasite and guardian walks; `get_species_status` returns a `due` count (seed-1 probe: `due: 2`).

**Broken / missing (SC-06).** Alerts skip herds without `speciesDetail` (`:208-210`), explicitly exclude `collect_eggs` (`:212`), and carry only label/herd id at `severity: 'low'` (`:249-256`) — no `costCents`, `healthDelta`, `intervalDays`, `daysSince` or `choreId`. An agent cannot see the consequence of a chore before deciding, and unregistered herds get no enabling hint.

**Exact fixes.** Emit alerts for eligible unregistered herds with `enablingTool: 'register_species_detail'`, stop excluding `collect_eggs`, add the missing data fields, and escalate severity when health is low or the product pool is empty.
