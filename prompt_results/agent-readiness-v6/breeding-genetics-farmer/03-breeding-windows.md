# Stage 3 - Breeding windows

Persona times breeding, checks pregnancy and delivers calves. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_livestock action=breed` | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (`221-671`) | `method=natural|ai`, sire, semen SKU, heat detection, technician, tank level |
| `manage_livestock action=pregnancy_check` | `#pregnancyCheckLivestock` (`681-...`) | 1,500c vet fee, health-task record |
| `manage_livestock action=parturition|calving` | `#parturitionLivestock` (`1460-1575`) | manual calving after gestation |
| Night gestation | `src/farmbench/engine/livestock-tick.ts:787-793` -> `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`241-346`) | authoritative daysBred clock |
| Windows | `#BREEDING_WINDOWS` (`42-47`): cow 450 d / 283, ewe 240 / 147, doe 240 / 150, sow 240 / 114 | - |
| Conception | `src/farmbench/engine/livestock-ration.ts#conceptionProbability`, `livestock-breeding.ts#gestationLossProbability` (`366-382`), `#thiConceptionPenalty` (`353-359`) | seeded |
| Rebreeding | `rebreedingStatus` used at `registry-livestock-husbandry.ts:271-291` | voluntary wait |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | action values reachable via the open `action` string | pass | `livestock.ts:88-101` | source-verified |
| Exposed | breed arguments (`method`, `sireId`, `semenSku`, `heatDetection`) admitted by the provider schema | **fail** - the generated schema keeps only keys named in the description, and the description lists "breed" without args (F-BG-04) | `mutationToolArgKeys` (`registry.ts:347-368`) | source-verified |
| Reachable | species must have a breeding window; herd must be open, rebreeding-eligible, age/condition ready | pass | `husbandry.ts:229-371` | source-verified |
| Executed | natural always settles on the same seeded conception authority; AI rolls, charges the semen fee and draws the tank 5 points | pass | `373-540` | source-verified |
| Effective | gestation from the published species window; caller override ignored (echoed) | pass | `247-252` | source-verified |
| Effective | scheduled birth is forecast-only; the Night `daysBred` clock is the birth authority | pass | `556-575`, `livestock-tick.ts:1784-1831` | source-verified |
| Effective | heat/gestation loss uses THI and condition at Night | pass | `advanceHerdGestation` (`296-343`) | source-verified |
| Effective | manual parturition equals the Night path | **fail** - no gestation-loss roll, no fractional litter accumulator, no swine farrowing stamp, no dystocia (F-BG-06) | `parturitionLivestock` (`1460-1575`) | source-verified |
| Observable | conception probability, tMax, fee, dystocia advisory, rebreeding window returned | pass | `640-669` | source-verified |
| Settled | AI fee posts to veterinary/cash once; natural posts nothing | pass | `445-470` | source-verified |
| Durable | `breeding` persisted on herd; forecast item in `scheduled` | pass | `575-600` | source-verified |

## Trace

1. **Breed handler.** Resolves the species tag from the breedable species; refuses feedlot and non-gestating species; refuses an already-bred herd; checks the rebreeding voluntary wait (`daysSinceBirth` vs species window) and the sow farrowing interval; runs the age/condition readiness gate; validates method; prices the sire birth-weight EPD from the catalog.
2. **AI.** `conceptionProbability({semenSku, heatDetection, nitrogenTankLevelPct, tMaxC})` sets the probability; the fee (`SEMEN_FEES_CENTS`) is cash-gated and posted; a seeded draw on the `ai_conception` coordinate decides conception. On failure the herd stays open, the fee is spent, tank drops 5.
3. **Natural.** Same authority with `semenSku: 'standard'`, `heatDetection: 'none'`; no fee; a failed draw leaves the herd open.
4. **On conception.** `breeding = {status:'bred', daysBred:0, species}` is persisted; a `BREED-<herd>-<year>-<day>` forecast-only parturition item is booked; a catalog sire is appended to the genetics ledger with role `sire`, and `breedingInputs` stores sire, birth weight, technician and tank level.
5. **Night.** `advanceHerdGestation` increments `daysBred`; at the gestation day it rolls the seeded gestation loss (1% baseline plus condition, health, disease and THI penalties, capped 0.25) and, on success, adds the fractional-accumulator litter, resets `daysSinceBirth`/lactation and stamps swine farrowing. The tick adds dystocia and per-head detail on top (`livestock-tick.ts:1780-1862`).
6. **Manual parturition.** Requires `daysBred >= gestationDays`, then reuses `advanceGestation` with `daysBred-1`; it never rolls loss, rounds the litter, and does not stamp swine farrowing. The herd is reopened and a birth movement recorded.

## Notes

- The 365-day horizon: a cow bred on day 1 calves around day 284; its calf cannot itself breed in the same season (450-day cow floor), so at most one generation fits.
- `breedingReady` for the breed action uses `daysSinceBirth` (defaults to the floor when absent), so a purchased herd without an age assumes maturity.
