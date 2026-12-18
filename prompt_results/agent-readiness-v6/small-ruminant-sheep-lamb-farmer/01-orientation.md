# Stage 1 — Orientation

## Scope

Discovery reads available to a small-ruminant farmer on day 1: what the agent can learn
about its sheep before acting, and whether due dates, care reasons, BCS, pasture/feed
cover, predator risk and enabling tools are visible.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / observation | Evidence |
| --- | --- | --- | --- | --- |
| `get_herd_status` (`herd_id`, `detail`, `cursor`, `limit`) | `foundationToolEntries` (order 130), phase `*`; provider schema declares exactly the four handler args | `foundation.ts#invokeE2` → `herdStatus(...)` | Per-herd projection: condition, feed/water reserves + cover days, frozen waterers, BCS trend, housing grade, bunk space, drench resistance, vaccine fridge, calving risk, care-duty coverage, premises, colostrum, mineral/copper, withdrawal/treatment, standstill; `detail` pages capped at 25 | source-verified: `src/farmbench/tools/registry/foundation.ts:134-169, 1062-1106`; `lat.md/tool-catalog.md#Observation and memory` |
| `get_species_status` | `speciesHusbandryToolEntries` (order 94.8), phase `*`, read-only | `registry/species-husbandry.ts#speciesHusbandryToolEntries` → spreads `herd.speciesDetail`, counts `speciesChoreAlerts`, lists contaminated egg lots | `speciesDetail` stamps (last chore day/phase, hoof/parasite/FEC days, guardian walk day, litter, brooder, eggs collected) | source-verified: `src/farmbench/tools/registry/species-husbandry.ts:78-109` |
| `get_welfare_report` | `animalCareToolEntries` (order 91), phase `*` | `herdWelfare` / `farmWelfare`; adds `careDutyCoverage`, BCS trend, mineral balance | Derived, never stored | source-verified: `src/farmbench/tools/registry/animal-care.ts:875-919` |
| `manage_predation action=status` | `predationToolEntries` (order 95.4), phase `M/A/E` | `predationFor` per registered herd; events, controls, disposal, bedding, pest count, alerts | `HerdPredationState` | source-verified: `src/farmbench/tools/registry/predation.ts:140-164` |
| `manage_predation action=risk` | same entry | `predationRiskView(state, seed)` → `predationRisk`, `predationProtectionEffect`, `predationRecoveryPath`, `grazingReserveView` | Read-only; seasonal risk band, guardian walk efficacy, pasture read | source-verified: `src/farmbench/engine/predation.ts:661-693`; `src/farmbench/tools/registry/predation.ts:122-128` |
| `get_observation` | `observeToolEntries` (order 0), phase `*` | `buildObservation` (cached) merges `buildObservationTail` | Alerts include `speciesChoreAlerts`, `predationAlerts`, `herdWorkAlerts`; herd detail carries `wool` for sheep | source-verified: `src/farmbench/engine/observe-views.ts:5054, 5066, 5073`; `src/farmbench/engine/observe-alerts.ts:4263-4274` |
| `get_profit_levers` | `profitLeversToolEntries` (finance domain, order 151.5), phase `*`, read-only | `PROFIT_OPPORTUNITIES` + `opportunityAvailable` | Wool lever `shear_wool` requires a sheep herd; strict availability off by default | source-verified: `src/farmbench/engine/profit-opportunities.ts:179-183, 575-586`; `lat.md/runner-scripts.md#Quality and disclosure helpers` |
| `get_herd_guide` | `housingToolEntries` (order 7.6), phase `*` | `invokeHerdGuide(state)` | Advisory housing economics bulletin; reads only the dairy herd guide rows (see findings SRL-13/SRL-11 context) | source-verified: `src/farmbench/tools/registry/housing.ts:1078-1088`; historical lead `prompt_results/entity-readiness/animals/sheep/findings-and-fixes.md#SHEEP-04` |

## Trace

1. **Exposed.** All six reads are single registrations (checked: `get_herd_status`,
   `get_species_status`, `get_welfare_report`, `manage_predation`, `get_observation`,
   `get_profit_levers` each appear once under `src/farmbench/tools/`). Phases are `*` for
   the pure reads and `M/A/E` for `manage_predation`.
2. **Reachable.** `get_herd_status` and `get_observation` need no enterprise; livestock
   tools are already admitted at opening because the standard opening carries layer herd
   `H-001` (`hasDomain(state,'livestock')` true), so `manage_predation` is usable before
   any sheep is bought.
3. **Executed.** Reads only; no state mutation. `manage_predation risk` uses the session
   seed, not a caller value.
4. **Effective.** Sheep-specific information is present: wool grade / days since shear /
   clip taken this year (`wool`), predation risk band, protection and recovery steps, care
   status, copper band and recommended copper-free product, withdrawal clocks.
5. **Observable and recoverable.** Due hoof/parasite chores are emitted with
   `enablingTool: perform_species_chore choreId=...` or `register_species_detail`; yard
   siting alerts name `repair_yard`/`water_yard` and `assign_guardian`.
6. **Settled and durable.** Reads derive from persisted state; nothing to settle.

## Gaps recorded at this stage

- **Shear due is not alerted.** Sheep have an annual clip, and the observation carries
  `daysSinceShear`, but `SPECIES_CHORES` has no shear entry and `speciesChoreAlerts`
  iterates only that table, so no alert or next action ever says the clip is due.
  `source-verified`: `src/farmbench/engine/species-husbandry.ts:176-240, 742-771`;
  `src/farmbench/engine/observe-alerts.ts:4263-4274` (finding SRL-13).
- **No sheep pre-purchase siting/heat disclosure.** `buy_livestock` publishes cost,
  starter reserves, housing and age but no heat/flystrike or paddock warning; the herd
  guide does not cover sheep (`source-verified`: `registry-livestock-sales.ts:2376-2400`;
  `registry/housing.ts:1078-1088`; historical lead SHEEP-04).
- **`get_species_status` reports only a due count**, not the due rows themselves; the
  agent must read `get_observation` to see which chores are due
  (`source-verified`: `registry/species-husbandry.ts:101`).

## Stage verdict

**Partially functional.** Orientation is reachable and mostly informative for sheep
(health, BCS, reserves, predator risk, wool state, copper risk), but shearing has no due
alert and the species-status tool hides the due rows.
