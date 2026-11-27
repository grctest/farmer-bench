# Stage 2: conception

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| breed action | manage_livestock action=breed | registry-livestock-husbandry.ts:226 | `breedLivestock` -> `conceptionProbability`, fee posting, `BREEDING_WINDOWS` | n/a | herd breeding seam | fee result | ledger vet/cash | manageLivestockHusbandry | source-verified |
| Sync protocol timed AI | schedule_sync_protocol | advanced-reproduction registry | `scheduleSyncProtocol` -> `SYNC_PROTOCOLS`, cash fee | `advanceReproductionNight` in labor-system.ts | protocol seam, `forecastOnly` row | pending-AI alerts | vet/cash posting | advanced-reproduction.ts:150,214,415 | source-verified |
| Species authority over caller days | breed | Schema lists `gestationDays` | Handler clamps to `BREEDING_WINDOWS` | n/a | daysBred on herd | due-date readout | n/a | registry-livestock-husbandry.ts:249-276 | source-verified |
| Failed conception non-destructive | breed, schedule_sync_protocol | Rejection codes before cash debit | Seeded success on `breeding.conception` stream | n/a | no mutation on failure | specific code | no double fee | conceptionProbability, advanced-reproduction.ts | source-verified |

## Complete source trace

Natural service and timed AI use distinct seeded paths but converge on the same `bred` seam. `SYNC_PROTOCOLS` publishes ovsynch/presynch/cosynch AI dates (7–14 days) with costs and efficacy, and `advanceReproductionNight` is wired into `runNightDomainPasses`, so timed AI resolves on a Night at or past the AI date rather than necessarily the next Night. `advanceReproductionNight` refuses to overwrite a herd already bred naturally. Caller `gestationDays` is clamped to the species window (C-03).

## Stage findings

- C-02: parturition row is forecast-only; C-03: caller gestation input is clamped.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
