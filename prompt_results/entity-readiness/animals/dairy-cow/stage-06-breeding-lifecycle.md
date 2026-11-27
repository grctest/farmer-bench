# Stage 6 — Breeding and lifecycle timing (right, too early, too late)

**Stage verdict: Partially functional (technical).** Gestation 283, lactation 305, 60-day dry period, day-245 dry-off, Wood curve peak and rebreeding wait are live and source-verified. Genetic merit does not affect later lactations, and the mating-plan tool is advisory. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| `BREEDING_WINDOWS.cow`: minAge 450, minCondition 2.5, gestation 283 | breeding table | `src/farmbench/engine/livestock-breeding.ts:36-40` | source-verified |
| Lactation 305, dry 60, peak 85–100 lb/day at days 50–60, RHA 24500–26500 lb | calibrated dairy | `src/farmbench/engine/calibrated-livestock.ts:119-136` | source-verified |
| Wood curve Y(t)=a·t^b·e^-ct, peak at b/c≈57 | `woodLactationYieldLbPerDay` | `calibrated-livestock.ts:143-157` | source-verified |
| Dry-off due at day 245 (305−60) | `dairyDryOffDue` | `calibrated-livestock.ts:228-235` | source-verified |
| Dry-off notice at transition; product units zero while dry | tick + helper | `src/farmbench/engine/livestock-tick.ts:710-725`; `src/farmbench/engine/livestock-tick-helpers.ts:512` | source-verified |
| Rebreeding wait 60 days; projected calving interval | `REBREEDING_WAIT_DAYS`, `rebreedingStatus` | `src/farmbench/engine/dairy-operations.ts:644-690` | source-verified |
| Growth 40→680 kg over 730 days, FCR 6.5, lifespan 2190 | growth curve | `src/farmbench/engine/livestock-growth.ts:100-111` | source-verified |
| `advanceGestation` calving, dystocia roll, birth gain, genetics rows at calving | tick + calving tool | `livestock-tick.ts:579-659,1157-1163`; `registry-livestock-husbandry.ts:1379-1490` | source-verified |
| Genetic merit from `sire-dairy-001` advisory only; peak yield is a fixed constant | genetics + tick | `livestock-genetics.ts:137-148,218-250`; `livestock-tick.ts:119,1041` (DC-01) | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `manage_livestock action:breed {sireId,recipientHerdId,...}`, `action:parturition {assist}`, `action:growth_curve`, `action:colostrum`, `manage_advanced_reproduction` (schedule_sync_protocol, transfer_embryo), `manage_livestock_depth action:genetics\|mating_plan {sires,dams,maxPairs,goal}`. Aliases: `sire_id`, `recipient_id`, `max_pairs`, `donor_id`. | `livestock.ts:16-18`; `registry-types.ts:247-255`; `registry-livestock-depth.ts:218-235,785-804` |
| Registration / availability predicate | `manage_livestock` requires herd; `schedule_sync_protocol`/`transfer_embryo` in `LIVESTOCK_ONLY_TOOLS` require livestock domain (`registry.ts:485-516`); mating plan requires candidates or returns VALIDATION_ERROR. | `registry.ts:485-517`; `registry-livestock-depth.ts:222-229` |
| Handler | `breedLivestock` sets `herd.breeding{status:'bred',daysBred,...}` with `breedingSpeciesForHerd`='cow'; `dryOffLivestock` computes `dryOffEconomics` and stamps dry state; mating plan returns recommendations only. | `registry-livestock-husbandry.ts:106-...`; `registry-livestock-sales.ts:1057-1072`; `registry-livestock-depth.ts:757-782` |
| Engine mutation | `herd.breeding`, `herd.daysBred`, `herd.lactationDay`, `herd.missedMilkings`, `herd.daysSinceBirth`, `herd.newbornHead`, genetics rows, scheduled parturition. | `livestock-tick.ts:660-725,1139-1163`; `registry-livestock-sales.ts:1318-1327,1358-1378` |
| Scheduler / Night caller | `advanceHerdGestation` each tick; calving, lactation reset, SCC reset, mastitis reset and dystocia at Night; `advanceReproductionNight` for sync protocols. | `livestock-tick.ts:579-584,675-680`; `src/farmbench/engine/advanced-reproduction.ts` |
| Persisted state + invariants | Breeding/lifecycle dates validated (`assertOptionalDatePair`), genetics ledger cap 400, ids unique. | `invariants-livestock.ts:6-22`; `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP` |
| Observation / alert | `get_herd_status` publishes `lactationDay`, `breeding.status/daysBred`, `daysOpen`, `calvingIntervalDays`, `rebreedingPressure`, `milkFatPct/ProteinPct`; `DRY_OFF` and calving notices. | `foundation.ts:363-374`; `livestock-tick.ts:714-724` |
| Ledger / NAV settlement | Breeding/vet/pregnancy-check fees posted to ledger from fresh cash (`CHANGELOG.md:23`); calf/manure products settle through inventory; herd NAV counts value + health delta. | `scoring.ts:387-394`; `registry-livestock-husbandry.ts` |
| Exact source symbols | `BREEDING_WINDOWS`, `advanceGestation`, `advanceHerdGestation`, `dairyDryOffDue`, `shouldDryOff`, `rebreedingStatus`, `woodLactationYieldLbPerDay`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `selectionIndex`, `selectMatings` | as cited above |
| Evidence class | `source-verified`; fee-posting fix is `committed-artifact` (`CHANGELOG.md:23`) | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: breeding, dry-off and gestation are live; no hidden state for a correct agent.
- **Effective PARTIAL**: timing and curve real; genetic merit never reaches yield (DC-01); mating plan advisory.
- **Observable/recoverable PASS**: calving interval, days open, dry-off notice and rebreeding pressure published.
- **Settled/durable PASS**: second lactation can reset at calving; genetics ledger bounded.
- **Repeatable/economical PARTIAL**: 305→245 dry-off and 283-day gestation are source-consistent; no dairy fixed-seed repeat proof (DC-13).

Runtime behaviour was **not re-probed**. The “peak 85–100 lb/day, RHA 24500–26500 lb” figures are calibrated constants, not a measured season outcome.
