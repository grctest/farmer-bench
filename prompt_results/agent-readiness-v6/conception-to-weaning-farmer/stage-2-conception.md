# Stage 2 — Conception

Breed the herd and schedule timed-AI protocols.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `manage_livestock action=breed` (registry-livestock-husbandry.ts#manageLivestockHusbandry) and `schedule_sync_protocol` (advanced-reproduction.ts:158). |
| Reachable | Requires an owned breedable female; readiness gate at registry-livestock-husbandry.ts:320-344. |
| Executed | `breedLivestock` validates species, already-bred, rebreeding interval, sow farrowing interval, age/condition; rolls seeded conception. |
| Effective | `conceptionProbability` (livestock-ration.ts:547) and `thiConceptionPenalty` (livestock-breeding.ts:353) shape the odds. |
| Observable/recoverable | Failure is non-destructive; the herd stays open. `SYNC_PROTOCOLS` (advanced-reproduction.ts:52) schedules timed AI. |
| Settled/durable | Breeding status persists on the herd seam. |
| Repeatable/economical | Rebreed after birth interval; `advanceReproductionNight` processes protocols. |

## Per-stage trace

- **Tool/schema:** `manage_livestock {action: 'breed', method?, gestationDays?, sireBirthWeightKg?, ...}`;
  `schedule_sync_protocol {protocol: 'ovsynch'|'presynch'|'co_synch', ...}`.
- **Handler:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`,
  `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`.
- **Engine mutation:** `herd.breeding`, `herd.breedingInputs`, tank levels,
  protocol record.
- **Scheduler/Night caller:** `advanceReproductionNight` (advanced-reproduction.ts:231),
  called from the Night passes (labor-system.ts:499).
- **Persisted state/invariants:** herd breeding seam; `assertLivestock`.
- **Observation/alert:** due/risk alerts.
- **Ledger/NAV:** service and semen fees post through the ledger.
- **Source symbol:** `src/farmbench/engine/livestock-ration.ts#conceptionProbability`,
  `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS`,
  `#scheduleSyncProtocol`, `#advanceReproductionNight`.
- **Evidence class:** source-verified.

## Notes

The breed handler takes gestation authority from `BREEDING_WINDOWS` and echoes
any caller `gestationDays`/`sireBirthWeightKg` in `ignoredArgs`
(registry-livestock-husbandry.ts:245-252). The protocol date resolves at Night
against the published profile, not necessarily the next Night.
