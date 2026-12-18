# Stage 3 — Reproduction

**Verdict: Partially functional.**

Breeding, pregnancy checks, calving/parturition, assisted birth and colostrum all have live
handlers, and gestation advances on the Night tick through `advanceHerdGestation`. Timed AI
and embryo transfer are registered and resolve inside the Night labour pass. The advertised
`manage_livestock` action list omits two actions that dispatch (`cull_advice`, `age_class`),
and one health-programme readout loses the year.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Partial | `manage_livestock` (81) advertises 31 actions (`MANAGE_LIVESTOCK_ACTIONS`, `registry-livestock.ts:3597`) including `breed`, `parturition`, `calving`, `pregnancy_check`, `assist_birth`, `colostrum`; `give_colostrum` (`foundation.ts` order 132) forwards to the same handler; `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status` (`advanced-reproduction.ts`). `cull_advice` is dispatched by `registry-livestock-followups.ts:1624` but is **not** in the advertised action list; `age_class` is handled at `registry-livestock-depth.ts:199` and is also unadvertised | source-verified |
| Reachable | Pass | All mutation entries require `state.livestock.length > 0` and `prerequisite: 'livestock'`; `phase M/A/E`. Feedlot is excluded from breeding in the handler with `FEEDLOT_NOT_BREEDABLE` | source-verified |
| Executed | Partial | `breedLivestock` (`registry-livestock-husbandry.ts`) reads `BREEDING_WINDOWS` (cow 450-day window, 283-day gestation), ignores caller `gestationDays`/`sireBirthWeightKg` as `ignoredArgs`, and persists `breeding.status`. Night: `advanceHerdGestation` is called from `src/farmbench/engine/livestock-tick.ts:783`; `advanceReproductionNight` is called from `src/farmbench/engine/labor-system.ts:532` inside `runNightDomainPasses` | source-verified |
| Effective | Partial | Calving adds a seeded litter (accumulator for fractional litters), resets dairy lactation, reopens the dam, and a lost pregnancy mints no calf (`gestationLossProbability` = 0.01 baseline + 0.06 thin/over-conditioned + 0.04 low health + 0.05 disease + THI penalty, capped 0.25). Timed AI resolves at `aiDay` on `breeding.conception`; only a still-open herd is set `bred`. Embryo transfer stamps donor EPD/inbreeding from the persisted genetics ledger, not the caller, and its parturition row is `forecastOnly: true` | source-verified |
| Observable / recoverable | Partial | `breed` refusals are domain codes; `get_herd_status` publishes `breeding`, `calvingDate`, `calvingDue` and dystocia alerts naming `assist_birth`; colostrum alerts name `give_colostrum`. `runHealthDiagnostic`'s `nextDueDay` uses `(lastOrdinal + intervalDays) % 365`, which loses the year index and can report 365 for a day-0 target | source-verified |
| Settled / durable | Partial | Breeding state is persisted on `HerdState.breeding`; calving writes genetics records (`writeHerdCalvingGenetics`) bounded by `GENETICS_LEDGER_CAP` (400); vet/assist fees post from the freshly posted ledger (`lat.md/livestock-systems.md#Routine procedures`) | source-verified / committed-artifact |
| Repeatable / economical | Not re-probed | No breeding-to-calving run executed; the 283-day gestation fits a 365-day horizon only if breeding happens early enough (source arithmetic: 365 − 283 = 82, so a cow bred after day 82 cannot calve in the same crop year) | source-verified (arithmetic) / not re-probed (runtime) |

## Full trace

1. **`manage_livestock action=breed`** → `breedLivestock`
   (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`) → validates species through
   `breedingSpeciesForHerd` (`registry-livestock-sales.ts`), reads `BREEDING_WINDOWS`
   (`src/farmbench/engine/livestock-breeding.ts`), uses `conceptionProbability`
   (`src/farmbench/engine/livestock-ration.ts`) and persists `breeding`.
   Caller gestation/sire weight is echoed in `ignoredArgs`.
2. **`manage_livestock action=pregnancy_check|assist_birth|parturition|calving`** → husbandry
   handlers; fees post to the vet account and cash is re-derived from the ledger.
3. **`give_colostrum` / `action=colostrum`** → `manageLivestock` → `colostrum` handler;
   `colostrumStatus` (`src/farmbench/engine/livestock-nutrition.ts`) keeps the window closed when
   the birth stamp is ahead of the clock and records fed/missed calves.
4. **`schedule_sync_protocol`** → `scheduleSyncProtocol` (`src/farmbench/engine/advanced-reproduction.ts`)
   books one protocol (ovsynch 10 days/32,000 c, presynch 14/26,000, cosynch 7/38,000) on an open,
   old-enough, conditioned cow/ewe; a second unfinished protocol is refused.
5. **`transfer_embryo`** → `transferEmbryo` charges `EMBRYO_TRANSFER_COST_CENTS` (250,000) and
   resolves a seeded 0.5 success on `breeding.conception`; donor genetics come from
   `donorGeneticsStamp` over persisted records.
6. **Night**: `livestock-tick.ts:783` calls `advanceHerdGestation(herd, phase, ...)`; on
   `advanced.calved` it rolls a seeded loss, else adds `litter` head and resets lactation.
   `labor-system.ts#runNightDomainPasses` calls `advanceReproductionNight`, which resolves due
   timed-AI protocols. Dairy dry-off holds lactation at `DAIRY_DRY_OFF_LACTATION_DAY` (245) when
   the cow is not bred (`advanceHerdGestation`).
7. **Observation**: dystocia risk, colostrum window, calving date/due and rebreeding pressure in
   `get_herd_status`; `get_advanced_reproduction_status` reads pending protocols.
8. **Ledger/NAV**: vet, semen, sync and embryo fees post to `veterinary`/`cash`; herd value and
   newborn head enter NAV through `herd.valueCents` and `livestockNavValueCents` (stage 8).

## Findings and leads

- **Medium (F-03-01)**: `cull_advice` and `age_class` dispatch but are absent from
  `MANAGE_LIVESTOCK_ACTIONS` and from the tool description, so an agent reading the advertised
  surface cannot discover them.
- **Low (F-03-02)**: `runHealthDiagnostic` `nextDueDay` modulo arithmetic drops the year.

## Not verified

No fixed-seed run; conception, calving, dystocia, colostrum and timed-AI outcomes were not
observed at runtime (`not re-probed`).
