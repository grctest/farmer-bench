# Stage 2 - Conception

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Breeding executes with species/readiness/rebreeding gates, seeded conception, fees and tank use; gestation and skill overrides are ignored. But the tank level is caller-declared, and same-phase retries reuse the same draw so a failed service cannot succeed until the phase changes.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=breed` | livestock group | `breedLivestock` | sets `breeding.status='bred'` | - | herd breeding | result details | AI fee | `tools/livestock/registry-livestock-husbandry.ts:221-668` | source-verified |
| Exposed | `schedule_sync_protocol` | advanced-reproduction group | `scheduleSyncProtocol` | schedules AI | Night resolve | protocol record | - | cost | `engine/advanced-reproduction.ts`; `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified |
| Reachable | species gate | - | `breedingSpeciesForHerd` | refuses feedlot/layers | - | - | `FEEDLOT_NOT_BREEDABLE`/`VALIDATION_ERROR` | - | `registry-livestock-husbandry.ts:229-244` | source-verified |
| Reachable | readiness | `BREEDING_WINDOWS` | `breedingReady` | refuses | - | age/condition | `BREEDING_NOT_READY` | - | `livestock-breeding.ts:42-48, 55-65`; `registry-livestock-husbandry.ts:320-372` | source-verified |
| Reachable | rebreeding | - | `rebreedingStatus` | refuses | - | daysSinceBirth | `REBREEDING_TOO_SOON` | - | `registry-livestock-husbandry.ts:271-319` | source-verified |
| Executed | gestation override | - | - | ignored | - | - | `ignoredArgs` | - | `registry-livestock-husbandry.ts:245-252` | source-verified |
| Executed | AI conception | `conceptionProbability` | - | seeded draw | - | tank level persisted | `CONCEPTION_FAILED` | fee posted | `livestock-ration.ts:547+`; `registry-livestock-husbandry.ts:432-521` | source-verified |
| Executed | natural conception | same | - | seeded draw | - | - | `CONCEPTION_FAILED` | no fee | `registry-livestock-husbandry.ts:522-558` | source-verified |
| Effective | due forecast | - | - | scheduled item | - | `forecastOnly` | calving due | - | `registry-livestock-husbandry.ts:559-573` | source-verified |

## Trace

- The handler refuses non-gestating species, an already-bred herd, under-age/low-condition females and too-soon rebreeding; sow farrowing interval is read from a persisted stamp (`registry-livestock-husbandry.ts:229-319`).
- `gestationDays` from the caller is echoed as ignored; the species window is the authority (`registry-livestock-husbandry.ts:245-252`).
- AI rolls `conceptionProbability` from semen SKU, heat detection, tank level and heat stress, posts a veterinary/cash fee, and consumes 5 tank points; natural service rolls the same helper with unassisted heat and no tank (`registry-livestock-husbandry.ts:432-558`).
- On success the herd is `bred`, and a forecast-only parturition item is scheduled (`registry-livestock-husbandry.ts:559-573, 584-608`).

## Findings

- **CW-02 (Medium).** `nitrogenTankLevelPct` is a caller argument, bounded 0..100 and persisted (`registry-livestock-husbandry.ts:401-414`); a caller can always declare 100, so tank state cannot degrade unless the agent chooses to report it. Fix: derive tank state from persisted inventory/refills only.
- **CW-03 (Medium).** The seeded draw uses `rngPhaseCoordinate(yearIndex, phase, 'ai_conception', herd.id)` (`registry-livestock-husbandry.ts:472-484`; natural at `532-544`), identical for every retry in the same phase. A failure therefore repeats deterministically, while each AI retry still charges a fee and drops the tank. Fix: include an attempt counter or the clock tick in the coordinate.
- **CW-07 (Low).** `technicianId` is stored on the herd but no tool validates it against the roster or prices its labour (`registry-livestock-husbandry.ts:399-414, 595-607`).
