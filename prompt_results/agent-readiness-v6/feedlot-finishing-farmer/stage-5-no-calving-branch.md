# Stage 5 — No calving branch

Verdict: **Partially functional** (second-batch invariants hold; feedlot is breedable).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock action=breed`, `schedule_sync_protocol`, `transfer_embryo` are single registrations (source-verified) |
| Reachable | Fail (scope) | `breedingSpeciesForHerd('feedlot') === 'cow'` and `breedable('feedlot') === 'cow'`, so bought finishers pass the species gate (source-verified) |
| Executed | Pass | `breedLivestock` writes `breeding.status='bred'`; `advanceHerdGestation` calls at Night (`livestock-tick.ts:706`) and can calve the herd (source-verified) |
| Effective | Pass | A calving event adds head and `weanedCalfProductId('feedlot')` → `'weaned_calf'` premium in the sale gate (source-verified) |
| Observable/recoverable | Pass | `get_advanced_reproduction_status` and notices disclose protocols (source-verified) |
| Settled/durable | Pass | A second bought batch holds ids/head/cash invariants under `assertLivestock` (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed run; the calving branch contradicts the narrow no-breeding strategy |

## Trace

`breedable` (`engine/advanced-reproduction.ts:116`) returns `'cow'` for `feedlot`, so `scheduleSyncProtocol` (`:150-165`) and embryo transfer accept a feedlot herd; `breedingSpeciesForHerd` (`registry-livestock-sales.ts:1342`) also maps `feedlot` to `'cow'`, so `manage_livestock action=breed` succeeds. `advanceHerdGestation` (`livestock-breeding.ts:233`) advances any `breeding.status === 'bred'` herd using `BREEDING_WINDOWS[herd.breeding.species]`, and `livestock-tick.ts:708-711,1419` adds the calving head. Finding **F103-01 (High)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
