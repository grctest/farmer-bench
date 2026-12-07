# Stage 6 - Replant squeeze

Does the final squeeze leave a real, time-bounded replant decision with yield
consequences?

## What works

- `replant_squeeze` is a playbook with a 3-day deadline and three actions:
  `get_replant_advice`, `order_seed`, `replant_field`
  (`src/farmbench/engine/emergency-response.ts:133-150`).
- `order_seed` creates a real seed inventory lot of `REPLANT_SEED_UNITS` (100)
  at the action's cost (`emergency-response.ts:164`, `:190-210`).
- `replant_field` resets a failed stand to `planted` with
  `cumulativeQuality = REPLANT_YIELD_FACTOR` (0.85) and cuts
  `populationFactor` by the same factor, consuming the seed lot
  (`emergency-response.ts:212-248`). That is a real yield consequence, not a
  notice.
- `applyReplantFieldCompletion` is a thin wrapper over that action
  (`src/farmbench/engine/water-operations.ts:752-767`).

## What is broken or missing

- The prompt's caveat that `applyReplantFieldCompletion` has no caller is
  **partly stale**: it has one caller, `replantFieldWorkOrderAlias`
  (`water-operations.ts:769-785`), but that alias itself has no caller (grep
  finds only its definition). The capability is reachable through
  `respond_to_incident`, not through the water-ops alias.
- Both apply paths pick the **first** failed stand
  (`emergency-response.ts:213-215`, `water-operations.ts:757-760`), so an agent
  cannot choose which field to replant when several failed.
- The 3-day deadline is a playbook constant; the campaign's `replant_squeeze`
  step duration is separate (`weather-compound-disasters.ts:158-163`), so the
  "window" has two clocks that are not synchronised.

## Fix

- Delete the dead alias, or wire it to the public replant tool.
- Accept a `fieldId` in the replant action.
- Derive the playbook deadline from the active campaign step.

## Regression scenarios

- Positive: replanting a chosen failed field consumes one seed lot and leaves
  other failed fields untouched.
- Negative: replanting with no seed lot in inventory is refused.
