# Stage 4 - Growth window

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** Partially functional.

The real grow-out runs in the canonical tick system, once per Night, and it does everything the docs claim: 120 growth days, mortality, oxygen, disease, shared water, structure wear, notices and disposal postings. It is not driven by the `advance_aquaculture_night` tool - that tool is now a read-only preview whose projection ignores most of the Night rules (AQ6-17). Pond water also bypasses the farm's water authority (AQ6-15), and the mortality arithmetic cannot reach the mass-mortality branch (AQ6-18).

## Persona path

1. End the evening phase (`end_phase`) or use `advance_one_day`; the dispatcher advances the clock and runs the standard systems in canonical order. On the Night→Morning tick the `aquaculture` system runs `advanceAquacultureNight` with the completed Night clock.
2. Every stocked pond gains growth, loses some fish, updates oxygen/disease/health, consumes water, and wears its structure. Notices `POND_*` appear in the observation.
3. After 120 growth nights the pond reports `harvestReady: true` and `POND_HARVEST_READY`.
4. `advance_aquaculture_night` can be called at any time but only reports `projectedGrowthDays = min(120, growthDays + 1)`; it never mutates.

## Evidence matrix

| Gate | Public tool / action (exact schema keys) | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `advance_aquaculture_night` - generic read keys only | one entry, order 152.7, `livestock`, phase `*`, `readOnly: true` | returns status preview; state unchanged | none | none | `previewOnly:true`, ponds with `growthDays/projectedGrowthDays/daysRemaining/harvestReady` | none | `crop-animal-expansion.ts:809-842` | source-verified |
| Reachable | canonical Night pass | no tool needed | `createAquacultureSystem().run` → `advanceAquacultureNight(state, context.completedClock, systemSeed(context))` | `createStandardSystems` (`systems.ts:188`), `standardSystemNames` includes `aquaculture` (`:141`), `runTick` (`tick.ts:83-120`) | exactly one `night → morning` tick per day runs it (`clock.phase !== 'night'` returns early, `animal-enterprises.ts:816`) | none directly | none | `systems.ts:116-126`; `tick.ts:26-43` | source-verified |
| Executed | growth | Night pass | `growthDays = min(120, growthDays + (health>=50 ? (ration==='under'?0.5:1) : 0))`; maturity stamps; status `daysRemaining` | same | invariant 0..120 (`invariants-extra.ts:247-250`) | `POND_HARVEST_READY` when 120 | none | `animal-enterprises.ts:923-933`; `fishPondStatus` 376-424 | source-verified |
| Executed | mortality and survival | Night pass | mortality `0.005 × (1+stress)`; `survivalPct = clamp(previous×(1-mortality), 40, 100)`; integer survivors; disposal charge 5 cents/death | same | `fingerlings` integer and capped; `survivalPct` 0..100 | `POND_MORTALITY` each Night with deaths | `losses` debit / `cash` credit | `animal-enterprises.ts:902-921,1017-1031,1053-1067` | source-verified |
| Executed | oxygen | Night pass | `pondOxygenPct` from heat, dryness and density; + paid aeration carries the level | same | 0..100 clamp | `POND_OXYGEN_ALERT` below 60 | none | `animal-enterprises.ts:510-525,934-959` | source-verified |
| Executed | disease | Night pass | `pondDiseasePressure` = per-pond illness + 5 per other stocked pond already ≥50 | same | 0..100 clamp | `POND_DISEASE_ALERT` at 50 | none | `animal-enterprises.ts:532-552,960-983` | source-verified |
| Executed | water | Night pass | `pondWaterSupplyL` reads `state.water.wells/rights` and drought from raw `dailyWeather(seed, day)`; delivered litres, shortage stamp | same | stamps `waterDeliveredLToday`, `waterShortagePct`, `waterLPerAcreToday` | `POND_WATER_SHORTAGE` above 5% | `losses`/`cash` indirectly via mortality | `animal-enterprises.ts:443-497,849-868,1035-1040` | source-verified |
| Executed | structure wear | Night pass | each stocked Night subtracts `clamp(2 + healthWear + shortageWear, 0, 10)` condition from the `POND-` structure via `applyStructureConditionWrite` | same | structure condition 0..100; pond `conditionPct` mirror | status `conditionPct` | NAV write-down through the structures bucket | `animal-enterprises.ts:987-1015`; `scoring.ts:460-478` | source-verified |
| Effective | season and year boundary | Night pass | `POND_SEASON` notice on days 60/330; weather day clamped 1..365; growth is cumulative across year indexes; maturity stamps are year/day pairs | same | `pondActionInSeason` carry-over; `fishPondStatus` year-index arithmetic | notices | none | `animal-enterprises.ts:839-847,375-424,426-441` | source-verified |
| Effective | domain activation | any mutation | `activeDomains` adds `aquaculture` when ponds exist; `domainCapabilityMap` reports enabled/present | `assertDomainCapabilities` on facade commits | pond seam is optional and additive | `get_enterprise_status` does not show it (AQ6-21) | none | `active-domains.ts:11-35,49-107`; `state-model.md:45` | source-verified |

## Horizon arithmetic (source-verified)

- Season window is day 60..330 = 271 days (`lifecycle-chains.ts:318-357`).
- 120 growth nights fit twice: stock day 60 → mature ~day 180 → harvest/restock → mature ~day 300, still inside 330. A pond stocked after day 210 cannot reach maturity before the season closes and must be harvested early at reduced weight/grade, which the handler permits (`animal-enterprises.ts:1328-1349`).
- The aquaculture chain crosses year-end, and `chainSeasonStage` handles wrap-around (`enterprise-economics.md:41`); a pond stocked late in one year may be harvested in the first 59 days of the next (`animal-enterprises.ts:431-441`).

## Findings in this stage

- **AQ6-15 (Medium)** - pond water is a private authority and never debits the water-right allocation or irrigation budget.
- **AQ6-17 (Low)** - `advance_aquaculture_night` is named as an advance but is a preview that ignores health, ration, mortality, oxygen and disease.
- **AQ6-18 (Low)** - the mass-mortality branch is unreachable at the bounded nightly rate, and the worst-night stamps have no reader.

## What is not proved

The actual survival curve of a 40-acre pond over 120 Nights was not run. The 40% survival floor and break-even arithmetic are read from source constants, not observed outcomes.
