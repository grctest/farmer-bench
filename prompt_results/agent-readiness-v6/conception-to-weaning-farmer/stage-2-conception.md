# Stage 2: conception (conception-to-weaning, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `manage_livestock action=breed`, `schedule_sync_protocol` | `tools/livestock/registry-livestock-husbandry.ts#breedLivestock`, `tools/registry/advanced-reproduction.ts` | natural/AI, semen/heat/tank, sync protocols | source-verified |
| Executed | `conceptionProbability`, `dystociaRisk` | `engine/livestock-ration.ts` | seeded conception, fees, head/litter integrity | source-verified |
| Executed | `scheduleSyncProtocol`, `advanceReproductionNight` | `engine/advanced-reproduction.ts` | timed AI resolves at published 7–14-day AI date | source-verified |
| Reachable (gap) | caller `gestationDays` | `registry-livestock-husbandry.ts:242,269` resolves `BREEDING_WINDOWS[expected]?.gestationDays ?? gestationDays`; schema still lists it (`livestock.ts:57`) | C-03 | source-verified |

## Trace

`breedLivestock` gates on herd/species, uses seeded conception and `dystociaRisk`, posts service fees, and is non-destructive on failure. `schedule_sync_protocol` accepts `ovsynch`/`presynch`/`co_synch` and `advanceReproductionNight` resolves timed AI at or past the protocol AI day (not necessarily the next Night), setting `bred` only for an open herd. The advertised `gestationDays` input is published but the species window wins whenever present — C-03 (Medium).

Finding link: [C-03](../findings-and-fixes.md#c-03--caller-gestationdays-is-published-but-clamped-to-the-species-window-at-breeding).
