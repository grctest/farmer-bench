# Stage 1 — Orientation: what the sheep agent can see

## Intended behavior (design docs)

`get_herd_status` publishes ledger-derived care ages, a neglect flag and care-due
reasons so an agent can see due feed/water/bedding/vet/inspection work "without
hidden truth" (`lat.md/livestock.md#Herds`, `lat.md/community-welfare.md#Animal care`).
`buildObservation` projects herds, a compact `readiness` view, up to four
opportunity objects (`id`/`tool`/`label`/`requires`), alerts, deadlines and notices
(`lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Info, compliance, and systems`).
The persona expects to see hoof/shear/drench due dates and predator alerts before
acting (`prompts/12-small-ruminant-sheep-lamb-farmer.md` section 3 stage 1).

## What works now

- The read tools are genuinely wired and callable once a herd exists:
  `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:63`, herd payload
  at `src/farmbench/engine/observe.ts:511-524`), `get_species_status`
  (`src/farmbench/tools/registry/species-husbandry.ts:61-82`), `get_welfare_report`
  (`src/farmbench/tools/registry/animal-care.ts:464`) and `manage_predation status`
  (`src/farmbench/tools/registry/predation.ts`). Tool availability is phase +
  `available` predicate only; there is no domain filter hiding sheep tools
  (`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts#availableToolsForState`).
- `buildObservation` spreads the three sheep-relevant alert families into
  `Observation.alerts`: `speciesChoreAlerts` (`src/farmbench/engine/species-husbandry.ts:200-255`),
  `predationAlerts` (`src/farmbench/engine/predation.ts:490-535`) and `herdWorkAlerts`
  (`src/farmbench/engine/herd-work.ts:309-344`). After `register_species_detail`,
  species-chore alerts name the chore ("Hoof check and trim due on H-002") and are
  visible in the observation.
- Opportunities are now richer than in v1: each carries `tool`/`label`/`requires`
  (`src/farmbench/engine/observe.ts:841-850`), giving a text-only agent an actionable
  path into levers (`lat.md/agent-readiness.md` "Adaptive strategy-switching farmer").
- Fixed-seed probe (seed 1): `get_herd_status` before purchase shows only the opening
  layer herd H-001; after `buy_livestock sheep` it also reports H-002. `get_species_status`
  before registration returns `{herds:[], due:0}`; after `register_species_detail`
  it returns the `small_ruminant` detail seam with real `lastHoofCheckDay` /
  `lastParasiteCheckDay` stamps once chores run.

## What is broken or missing now

1. **Care-due reasons exclude every sheep-specific chore (F11, S3).**
   `careStatus` (`src/farmbench/engine/care.ts:213-252`) pushes only `feed`, `water`,
   `bedding`, `vet`, `inspection`. `get_herd_status` and `readiness.herdCare.due`
   therefore never show hoof, shear, drench or parasite dues, even though
   `CARE_TASK_SPECS` defines `deworm`, `foot_trim` and `shear`
   (`src/farmbench/engine/care.ts:65-77`) and `daysSinceShear` exists
   (`care.ts:200-210`) but is a dead export. `careDutyCoverage` (`care.ts:349`) maps
   only a narrow duty set. An agent cannot answer "when was this flock last shorn?"
   from orientation.
2. **`get_species_status` still returns a count, not the due work (F11).** `data.due`
   is `speciesChoreAlerts(state).length` and `herds` merely spreads `speciesDetail`
   (`src/farmbench/tools/registry/species-husbandry.ts:72-79`), despite the doc
   string "Report species detail, due chores".
3. **Sheep alerts name no enabling tool and no interval (F11).** `speciesChoreAlerts`
   messages (`species-husbandry.ts:249-255`), `herdWorkAlerts` messages
   (`herd-work.ts:325-343`) and `predationAlerts` messages
   (`predation.ts:509-529`) name neither the resolving tool (`perform_species_chore`,
   `manage_herd_work`, `manage_predation`) nor a due ordinal, unlike work-order
   recovery alerts which do name enabling tools (`lat.md/tools.md#Observations`).
4. **Observation herd view omits condition/production state (F11).** The per-herd
   payload is only `id, speciesId, head, feedReserveKg, healthPct, waterReserveL`
   (`src/farmbench/engine/observe.ts:511-524`). No `conditionScore`,
   `productUnits`, `woolLastShearYearIndex` or `care.lastShearDay`; a wool strategy
   is invisible without extra tool calls. Profit opportunities
   (`src/farmbench/engine/profit-opportunities.ts`) contain no wool/lamb levers.
5. **Sheep alerts are empty until the agent opts in.** Opening state has no sheep
   herd (`src/farmbench/engine/scenario.ts`), and `get_species_status` filters to
   herds with `speciesDetail`. The agent must buy sheep (stage 2) and register
   detail (stage 3) before orientation shows anything sheep-specific. This is
   expected, but it means orientation cannot guide first acquisition.

## Exact fixes

- Add `hoof_check`, `parasite_check`, `shear`, `deworm`, `drench` to
  `careStatus`/`careDutyCoverage` backed by the existing `last*Day` stamps, and
  expose them through `get_herd_status` and `readiness.herdCare.due`
  (`src/farmbench/engine/care.ts:213-252`, `care.ts:349`, `observe.ts:511-524`).
  Wire the already-computed `daysSinceShear` into the herd payload.
- Return the actual `speciesChoreAlerts(state)` objects from `get_species_status`
  instead of `.length`   (`src/farmbench/tools/registry/species-husbandry.ts:79`).
- Append `enablingTool` and the interval/ordinal to the three sheep alert builders
  (`species-husbandry.ts:249-255`, `herd-work.ts:325-343`, `predation.ts:509-529`),
  matching the work-order alert convention.
- Add `conditionScore`, `productUnits`, `woolLastShearYearIndex` and
  `care.lastShearDay` to the observation herd view (`observe.ts:511-524`) and add
  wool/lamb levers to `src/farmbench/engine/profit-opportunities.ts`.
