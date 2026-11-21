# Stage 1 — Orientation

## Intended behaviour

Before acting, an agent driving a sheep enterprise should be able to see what the
flock needs: care-due reasons (feed, water, hoof, shear, drench/parasite, vet),
species-specific status and due dates, a welfare score, and predator alerts that
name the tool that resolves them.

Design intent:
- `lat.md/livestock.md#Herds` — `get_herd_status` publishes each herd's
  ledger-derived care ages, neglect flag and reasons from `careStatus` so an agent
  can see due work without hidden truth.
- `lat.md/livestock-systems.md#Species-specific husbandry` —
  `speciesChoreAlerts` drives due-work alerts; tools `register_species_detail`,
  `perform_species_chore`, `get_species_status`.
- `lat.md/livestock-systems.md#Herd-work days` — `herdWorkAlerts` surfaces due
  muster sessions and fridge excursions.
- `lat.md/livestock-systems.md#Predation and barn hygiene` — `predationAlerts`
  feeds `buildObservation`.
- `lat.md/community-welfare.md#Animal care` — care tasks are recorded, aged and
  checked against welfare expectations.
- `lat.md/tools.md#Observations` — each alert should let a text-only agent act.

## What works now (verified)

- `get_herd_status` is reachable on day 1 and returns real per-herd data:
  healthPct, conditionScore, feed/water quality, premises, movements, withdrawal
  state. `get_welfare_report` returns a score, band, premium multiplier and issues
  (seed-1 probe: opening layer herd score 80, band `good`, multiplier 1.034).
- `get_species_status` is reachable and, after `register_species_detail`, returns
  the full `speciesDetail` seam including `lastHoofCheckDay`,
  `lastParasiteCheckDay` and `lastChoreId` (seed-1 probe: H-002 `kind:
  small_ruminant`, hoof/parasite stamps present).
- `speciesChoreAlerts` (`src/farmbench/engine/species-husbandry.ts:195`) and
  `herdWorkAlerts` (`src/farmbench/engine/herd-work.ts:345`) do emit due alerts
  with intervals from `SPECIES_CHORES` (hoof 60 d, parasite 45 d) and
  `HERD_WORK_KINDS`.
- The observation herd view now includes `healthPct`, `avgWeightKg`, `breeding`,
  `calvingDue`, and a `herdCare` block with `due`, `neglected` and
  `withdrawalTicks` (`src/farmbench/engine/observe.ts:684-724,789-816`). Wool is
  published as a labelled opportunity (`src/farmbench/engine/profit-opportunities.ts:144-148`).

## What is broken or missing now

- **F11 (S3, still-open):** `careStatus` reasons are still only
  `feed|water|bedding|vet|inspection` (`src/farmbench/engine/care.ts:213-252`).
  Hoof checks, shearing, parasite/FEC drench and dog walks do not appear in the
  care-due list, so the agent's primary orientation surface is blind to the
  species-specific chores that define this strategy.
- **F11 (S3, still-open):** `get_species_status` returns
  `due: speciesChoreAlerts(state).length`
  (`src/farmbench/tools/registry/species-husbandry.ts:79`) — a bare count, not the
  due objects with herd, chore name and ordinal. Seed-1 probe confirmed
  `{"herds":[],"due":0}` before registration and a count after.
- **F11 (S3, still-open):** sheep alert families
  (`src/farmbench/engine/species-husbandry.ts:249-256`,
  `src/farmbench/engine/herd-work.ts:365-378`,
  `src/farmbench/engine/predation.ts`) carry an id/message/severity but no
  `enablingTool`, unlike the work-order alert convention in `observe.ts`. An
  agent cannot learn from the alert which tool to call.
- **N4 (S3, NEW):** the newly registered grazing-gate tools are not advertised
  with the argument that identifies the paddock; see stage 6.

## Exact fixes

1. Extend `careStatus`/`careDutyCoverage` in `src/farmbench/engine/care.ts` with
   sheep chores, or add a parallel `speciesCareDue(herd, clock)` that reads the
   `speciesDetail` check stamps and returns `{ choreId, daysSince, intervalDays }`
   objects. Surface it in `buildObservation`'s `herdCare` view and in
   `get_herd_status`.
2. Change `get_species_status` to return the alert objects from
   `speciesChoreAlerts(state)` (filtered to the requested herd when supplied)
   instead of `.length`, preserving the count as a convenience field.
3. Add an `enablingTool` field to each alert emitted by `speciesChoreAlerts`,
   `herdWorkAlerts` and `predationAlerts`
   (`register_species_detail`/`perform_species_chore`, `manage_herd_work`,
   `manage_predation`) and mirror it in `buildObservation`.
4. Add a wool/lamb-specific opportunity lever with `tool`/`label`/`requires` in
   `src/farmbench/engine/profit-opportunities.ts`; wool already exists, lamb does
   not.
