# Stage 5 — No calving branch

**Verdict:** Not functional for this persona. Feedlot cattle are breedable, so a bought-in finishing herd can calve and earn a weaned-calf premium — a scope violation and a value-mint path (F103-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Feedlot breedable | `src/farmbench/engine/advanced-reproduction.ts#breedable:116-126` returns `'cow'` for `'feedlot'` | source-verified | **F103-01** |
| Herd breeding species | `src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd:1343-1357` returns `'cow'` for `'feedlot'` | source-verified | **F103-01** |
| Gestation adds calves | `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | source-verified | **F103-01** |
| No guard | `FEEDLOT_NOT_BREEDABLE` not found in current source | source-verified | **F103-01** |

## Complete trace

- **Exposed:** `manage_livestock action=breed`, `schedule_sync_protocol` and `transfer_embryo` registered and reach reproduction handlers.
- **Reachable:** a feedlot herd has daysSinceBirth and a valid breeding species tag, so it passes breeding eligibility.
- **Executed:** breeding/sync handlers create a `breeding` record; Night `advanceHerdGestation` adds calves.
- **Effective:** extra head and a `weaned_calf` premium can be realized at the sale gate, minting value from bought-in feeders — contrary to the bought-in-finishers-only scope.
- **Observable/recoverable:** breeding status observable; no scope rejection exists.
- **Settled/durable:** calves persist and carry value into NAV; invariants do not forbid feedlot calves.
- **Repeatable/economical:** a second batch can repeat the exploit; this is the top finding for the persona.
- **Finding link:** F103-01.

## Renewal (current source)

Renewed 2026-11-30: F103-01 open — `breedable('feedlot') === 'cow'`. Current symbols: `breedable`, `breedingSpeciesForHerd`, `rationSwitchPenalty`, `herdDiscipline`, `cattlePhaseGainFactor`. Historical stage analysis above is retained.
