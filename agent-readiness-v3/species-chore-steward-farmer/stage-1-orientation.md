# Stage 1 — Orientation

## Intended behavior

The agent must be able to see what chores are due and what effect they have before it commits money. The design says the world is projected through a compact observation: `[[tools#Observations]]` describes how `[[src/farmbench/engine/observe.ts#buildObservation]]` publishes herds, alerts and deadlines, `[[livestock#Herds]]` says `get_herd_status` publishes ledger-derived care ages and neglect reasons, and `[[livestock-systems#Species-specific husbandry]]` publishes `speciesChoreAlerts` as the due-work driver. `[[tool-catalog#Observation and memory]]` lists `get_species_status` as the read-only species view.

## What works now

- `get_observation` is callable in every phase and returns a `herds` array with `id`, `speciesId`, `head`, `feedReserveKg`, `healthPct`, `waterReserveL` and `productUnits` for the opening layer herd (`src/farmbench/engine/observe.ts#buildObservation`).
- `get_species_status` is registered as `readOnly: true`, phase `*`, and returns registered herds' full `speciesDetail` plus a `due` count (`src/farmbench/tools/registry/species-husbandry.ts:58-83`).
- `speciesChoreAlerts` is spliced into the observation alert list before sorting (`src/farmbench/engine/observe.ts:920`), so due chores appear alongside other alerts.
- Seed-1 probe: before any registration the observation has zero species alerts; after `register_species_detail` on `H-001` the alerts `species:H-001:check_brooder` and `species:H-001:manage_litter` appear at `severity: 'low'`.
- The tool surface is discoverable: `listTools()` returns 401 tools including `register_species_detail`, `perform_species_chore`, `get_species_status`, `manage_predation`, `manage_poultry` and `husbandry_task`.

## What is broken or missing now

- **No eligibility or due-work data in the primary orientation view.** The `herds` view does not include `speciesDetail`, chore eligibility, or due chores; the agent must make a second `get_species_status` call, which itself only lists registered herds. `[[src/farmbench/engine/observe.ts#buildObservation]]` therefore does not let the agent see what is due from the main view.
- **Due work is invisible until registration.** `speciesChoreAlerts` skips a herd when `herd.speciesDetail === undefined` (`src/farmbench/engine/species-husbandry.ts:209-210`). An unregistered but eligible layer flock emits no due-work alert, so the agent has no signal that the chore seam exists.
- **The health effect and cost are not published.** Alert messages are only `"<label> due on <herdId>"` (`src/farmbench/engine/species-husbandry.ts:250-255`), and `get_species_status` returns only the detail plus `due: count`. The cost and `healthDelta` in `SPECIES_CHORES` (`src/farmbench/engine/species-husbandry.ts:15-58`) are never surfaced, so the persona cannot see whether a chore is worth paying for.
- **The genuinely dangerous gap is not signalled at all.** With feed and water reserves at zero, the seed-1 herd loses ~18 health points per day from the night livestock tick (`src/farmbench/engine/livestock-tick.ts:864-885`), yet the observation shows no feed/water alert: `careStatus` only produces reasons when a care ledger exists (`src/farmbench/engine/care.ts:213-252`). A chore-only agent sees "brooder due" while its hens starve.

## Fixes

1. Add `speciesDetail` presence, eligibility (`detailKindFor`) and due-chore ids to the `herds` view in `[[src/farmbench/engine/observe.ts#buildObservation]]`, so orientation needs one call.
2. Have `[[src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts]]` emit due work for *eligible but unregistered* herds, naming `register_species_detail` as the enabling tool, instead of `continue`-ing on missing detail.
3. Include `costCents`, `healthDelta`, `intervalDays` and the exact `choreId` in each alert's `data`, so the agent can rank chores by effect per cent.
4. Surface `careStatus` due feed/water/bedding reasons on herds without a ledger (`[[src/farmbench/engine/care.ts#careStatus]]`), or add a `feed/water low` alert keyed off `feedReserveKg`/`waterReserveL`, so the starvation path is visible before health collapses.
