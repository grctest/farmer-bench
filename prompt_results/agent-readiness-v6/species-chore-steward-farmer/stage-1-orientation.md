# Stage 1 - Orientation

Goal: confirm eligible species, registration state, due chores, intervals,
costs and health effects are visible before any chore is run, and that a
guardian-dog herd is actually reachable through public acquisition.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_species_status` registered once, phase `*`, livestock domain (`src/farmbench/tools/registry/species-husbandry.ts:78-108`) |
| Reachable | Pass | `guardian_dog` is a catalog species (`src/farmbench/catalog/schemas.ts:331`) and is buyable via `buy_livestock`; livestock sales cap map includes it (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1508`) |
| Executed | Pass (read-only) | Handler returns herd detail, due count and contaminated lots (`species-husbandry.ts:88-107`) |
| Effective | Partial | Due count is `speciesChoreAlerts(state).length`, but observation truncates the structured list to 8 (`species-husbandry.ts:768`, `observe-views.ts:4129-4132`) |
| Observable/recoverable | Pass | Each alert carries `enablingTool` and `dueDay` (`species-husbandry.ts:740-760`) |
| Settled/durable | N/A | Read-only |
| Repeatable/economical | N/A | Read-only |

## Trace

- Tool/schema: `get_species_status`, no args, `phase: '*'`, `readOnly: true`
  (`species-husbandry.ts:81-87`). Returns `herds` (only herds with
  `speciesDetail`), `due`, and optional `contaminatedEggLots`.
- Availability: always provider-visible; no state gate.
- Handler: maps `herd.speciesDetail` fields (`:94-100`) and calls
  `speciesChoreAlerts` (`:101`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state: reads `HerdState.speciesDetail`, `floorEgg*`,
  `productUnits`.
- Observation/alert: `speciesChoreAlerts` publishes per-chore due and missed
  rows (`species-husbandry.ts:733-762`) plus neglected, pen-cleaning and
  working-dog yard-siting rows (`:677-731`).
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`,
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`.
- Evidence class: source-verified.

## Notes

- The herd detail map publishes raw detail, so intervals/costs come from the
  alert message text (`... ${profile.costCents}c, +${profile.healthDelta}
  health`) rather than structured fields. This is usable but fragile for an
  agent that parses numbers.
- Guardian-dog reachability is real: the species is in the catalog and the
  working-dog cap, so the persona does not depend on an unreachable species.
