# Stage 6 — Breeding and lifecycle timing, right / too early / too late

**Stage verdict: Partially functional.** Sow age/BCS eligibility (240 days, 2.5), a 114-day gestation and a 10-piglet litter are live in the handler and Night gestation pass; colostrum within 2 days affects mortality. But the 160-day farrowing interval, 0.4 replacement rate and 900-day lifespan are advisory only, the catalog/engine gestation numbers disagree, and a caller `gestationDays` can forge the parturition due date. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `BREEDING_WINDOWS.sow` = 240 d / BCS 2.5 / 114 d | source-verified | `livestock-breeding.ts:36-41` | pass |
| Breeding too early refused (or smaller litter) | source-verified | `registry-livestock-husbandry.ts#breedLivestock:281-332` (`breedingReady`, `BREEDING_NOT_READY`) | pass when age recorded |
| 114 vs 115-day gestation inconsistency | source-verified | `animals.json:100` "115 d gestation" vs `livestock-breeding.ts:40` 114 and `livestock-growth.ts:374` 114 | **fail (SW-15)** |
| 10-piglet litter live | source-verified | `livestock-growth.ts#REPRODUCTION_CURVES.sow:373-378`; `livestock-breeding.ts#advanceHerdGestation:276-289` | pass |
| 160-day farrowing interval enforced | source-verified | `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays:376` has no consumer outside definition; `rebreedingStatus` uses `REBREEDING_WAIT_DAYS.sow = 21` (`dairy-operations.ts:644-651`) | **fail (SW-03)** |
| 0.4 replacement rate and 900-day lifespan enforced | source-verified | `SPECIES_GROWTH_CURVES.swine:73-74`; `cullClassForHerd:1242-1295` has no age/lifespan/replacement branch for swine | **fail (SW-03)** |
| `COLOSTRUM_WINDOW_DAYS` affects piglet survival | source-verified | `livestock-nutrition.ts:27,323-359,403+`; `livestock-tick-helpers.ts:306` | pass |
| `SPECIES_GROWTH_CURVES.swine` drives wean-to-market weight | source-verified | `livestock-growth.ts:64-75,142-166,169-194`; `livestock-detail-tick.ts:143`, `livestock-cohorts.ts:265,605` | pass in detail paths |
| Caller `gestationDays` can forge scheduled due date | source-verified | `registry-livestock-husbandry.ts:234-241,515-524` | **fail (SW-08)** |
| Bought herd has age stamp | source-verified | no `purchase_age_days` in `animals.json:95-110`; `buyLivestock:1209-1219` leaves `daysSinceBirth` undefined; readiness defaults to mature (`registry-livestock-husbandry.ts:284`) | **fail (SW-09)** |

## Public tool / action and exact schema

- `manage_livestock action:breed` — `gestationDays` (caller-overridable), `method: natural|ai`, `breedingSpecies` (must match), `sireId`, `semenSku`, `heatDetection`, `technicianId`, `nitrogenTankLevelPct`, `sireBirthWeightKg` (`registry-livestock-husbandry.ts:213-337`). Keys admitted by fallback schema (`gestationDays`, `method`, `semenSku`, etc.).
- `manage_livestock action:parturition` with `assist`; `action:colostrum` with `litres`, `calves`; `action:wean`.
- `schedule_sync_protocol`, `transfer_embryo` (`LIVESTOCK_ONLY_TOOLS`, `registry.ts:486-487`).

## Registration / availability predicate

`manage_livestock` gated on herd existence; `schedule_sync_protocol`/`transfer_embryo` require livestock domain; `advanceReproductionNight` runs in Night domain passes (`advanced-reproduction.ts`, `labor-system.ts`).

## Handler

`breedLivestock` rejects already-bred, checks rebreeding wait (`REBREEDING_WAIT_DAYS.sow = 21` measured from `daysSinceBirth`, not farrowing), checks age/BCS with `herd.daysSinceBirth ?? minAgeDays`, rolls seeded conception (natural/AI), posts AI fee, writes `herd.breeding = {status:'bred', daysBred:0, species:'sow'}` and a `parturition` scheduled item with caller `gestationDays`.

## Engine mutation

`herd.breeding`, `herd.breedingInputs`, `herd.daysSinceBirth`, `herd.colostrum`, `herd.head` (+10 at term), `herd.newbornHead`, `state.scheduled`, ledger `veterinary`/cash for AI.

## Scheduler / Night caller

`advanceHerdGestation` (`livestock-breeding.ts:233-292`) is invoked from `advanceHerdForTick:579-584` at Night; `advanceReproductionNight` (`advanced-reproduction.ts`) in Night domain passes; `resetColostrumForYear` across year boundary (`livestock-nutrition.ts:362-376`).

## Persisted state + invariants

`invariants-livestock.ts:77-94` bounds `colostrum` counters; `invariants.ts:854+` non-negative herd head/reserves; `GENETICS_LEDGER_CAP = 400` (`livestock-systems.md:17`) bounds genetics record growth.

## Observation / alert

`get_livestock_guide`/`get_herd_status` publish breeding status/daysBred, gestation, litter potential, colostrum cover (`observe-views.ts:1942-1982`); parturition deadlines in `Observation.deadlines`; `advanceReproductionAlerts` surfaces pending AI (`livestock-systems.md:67`).

## Ledger / NAV settlement

AI service fee posted `veterinary` debit / `cash` credit (`registry-livestock-husbandry.ts:411-427`); litter head gain raises herd NAV via `livestockNavValueCents` delta (`scoring.ts:387-394`); weaned piglets become saleable lots through the weaned-product seam (`livestock-sale-gate.ts:249-261`).

## Exact source symbols

`livestock-breeding.ts#BREEDING_WINDOWS:36`, `#breedingReady:44`, `#advanceGestation:61`, `#advanceHerdGestation:233`; `livestock-growth.ts#SPECIES_GROWTH_CURVES:37`, `#REPRODUCTION_CURVES:359`, `#weightAtAgeKg:142`, `#advanceReproduction:391` (no callers); `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS:27`, `#giveColostrum:403`; `registry-livestock-husbandry.ts#breedLivestock:213`; `dairy-operations.ts#REBREEDING_WAIT_DAYS:644`; `livestock-tick.ts:579-584`.

## Gaps

- **SW-03 (High)** — 160-day interval / 0.4 replacement / 900-day lifespan never fire; `advanceReproduction` (which encodes 114-day eligibility) has zero callers (**SW-13**).
- **SW-08 (Medium)** — caller `gestationDays` forges the parturition due date; true gestation stays 114 days.
- **SW-09 (Medium)** — no age stamp on bought swine.
- **SW-14 (Low)** — `REBREEDING_WAIT_DAYS.sow = 21` vs `REPRODUCTION_CURVES.sow.voluntaryWaitDays = 5`.
- **SW-15 (Low)** — catalog 115 vs engine 114 days.
