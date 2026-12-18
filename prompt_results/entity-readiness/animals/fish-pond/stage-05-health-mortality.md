# Stage 5 - Health, mortality and biosecurity

## Verdict

**Partial.** The 0.005 daily mortality is really applied each Night to the persisted fingerling count, counts stay integers and never go negative, and mortality is observable before harvest. But a hard survival floor of 40% caps lifetime loss at 60% (FP-26), the mass-mortality marker can never fire, disease is a bare number with a paid subtract visit and no named pathogen model (FP-04), and there is no biosecurity/quarantine state for ponds.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_fish_pond` actions `care/aerate/treat/repair`; `get_fish_pond_status` publishes survival, health, oxygen, disease | source-verified | pass |
| Reachable | Stocked pond required; aerate/treat need an available hired worker | source-verified | partial |
| Executed | `advanceAquacultureNight` computes health, stress, mortality, survival and integer survivors each Night | source-verified | pass |
| Effective | `mortality = 0.005*(1+stress)`; `survivalPct = max(40, prev*(1-mortality))`; `surviving = min(fingerlings, round(fingerlings*survival/prev))` | source-verified | partial (floor) |
| Observable | `POND_MORTALITY` notice, `POND_HEALTH_ALERT`, `survivalPct`, `healthPct`; `worstNightDeaths` persisted | source-verified | pass |
| Settled / durable | Deaths are charged 5c each to `losses`/`cash`; the count is persisted; no dead-fish lot is created | source-verified | pass |
| Biosecurity | Shared-water disease exposure across ponds; no quarantine, no pathogen identity, no movement controls | source-verified | partial |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `manage_fish_pond` (`action`, `pondId`; `action=treat` charges 1,200c, `action=aerate` 800c, `action=repair` 400c/point). |
| Registration / availability | `cropAnimalExpansionToolEntries` order 152.6, `phase: 'M/A/E'`. |
| Handler | `treatFishPond` (`animal-enterprises.ts:617-677`), `aerateFishPond` (`555-614`), `careForFishPond` (`1452-1531`). |
| Engine mutation | Night: health floor 30, survival floor 40, `fingerlings` reduced by integer deaths, `diseasePressurePct` rewritten, `worstNightDeaths` stamped (`811-1095`). Treat: `diseasePressurePct -50`, `healthPct +5`, once per pond-day. |
| Scheduler / Night caller | `advanceAquacultureNight` in the `aquaculture` system. |
| Persisted state / invariants | `healthPct`, `survivalPct` bounded 0..100, `fingerlings` integer 0..cap, `growthDays` 0..120 (`invariants-extra.ts:229-257`). `survivalPct` is not checked against `fingerlings`. |
| Observation / alert | `POND_MORTALITY` (`animal-enterprises.ts:1053-1067`), `POND_HEALTH_ALERT` (`1074-1075`), `pond:*:health` and `pond:*:disease` alerts (`observe-alerts.ts:1969-2014`). |
| Ledger / NAV | Mortality disposal: `losses` debit / `cash` credit `deaths*5` (`animal-enterprises.ts:1017-1031`). Treat/aerate: `veterinary`/`fuel` debit, cash credit. |
| Exact source symbols | `FISH_DAILY_MORTALITY_RATE`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `POND_MASS_MORTALITY_SHARE`, `POND_DISEASE_ALERT_PCT`, `POND_OXYGEN_ALERT_PCT`, `pondDiseasePressure`, `pondOxygenPct`, `treatFishPond`. |
| Evidence class | source-verified |

## Mortality arithmetic

- Best case (health 100, no heat/drought/disease): mortality 0.5%/night. Over 120 nights survival = `0.995^120 = 54.8%`.
- Hot dry day: stress +0.5 -> 0.75%/night. Full water shortage: +0.5 -> another 0.25 points of stress. High disease (pressure 100): +1.0.
- Worst case stress = 0.7 (health 30) + 0.5 + 0.5 + 1.0 = 2.7 -> mortality 1.85%/night, still far below the 50% mass-mortality share.
- Floor: once `survivalPct` reaches 40, `surviving = round(fingerlings*40/40) = fingerlings`, so no further deaths are ever applied. Lifetime loss is capped at 60% of the stocked count, and `survivalPct` can never show the true cumulative loss below 40.

## Findings

- **FP-04 (Medium, preserved)** - no named pond disease model. `diseasePressurePct` is a number; `treatFishPond` only subtracts 50 and adds 5 health; there is no pathogen identity, no case record, no withdrawal and no state-derived cure. Fix: add a named pond pathogen table and case state (mirroring `HERD_PATHOGENS`) in `animal-enterprises.ts`, and make `treat_fish_pond` clear named cases with a persisted record. Regression: positive - a case appears under high pressure and treat clears it; negative - a caller label cannot clear it.
- **FP-26 (Medium)** - `Math.max(40, ...)` on survival (`animal-enterprises.ts:909-912`) caps mortality, and `POND_MASS_MORTALITY_SHARE = 0.5` (`132`) is unreachable because one Night's mortality is at most 1.85%. The `POND_MORTALITY` mass branch (`1061-1067`) is dead. Fix: remove the artificial floor (or make it a documented collapse threshold with a durable failed state), and make the mass-mortality marker fire off the real per-night share. Regression: positive - a fouled, overstocked, diseased pond reaches a durable collapsed state and a mass-mortality notice; negative - a healthy pond loses only its baseline share.
- Note: there is no quarantine/biosecurity action for ponds and no dead-fish inventory; see stage 11.

## Proposed regressions

- Positive: after 120 Nights at baseline, `fingerlings` is an integer near 54.8% of stock and the sum of deaths equals stock minus survivors.
- Negative: with maximal stress the pond never silently recovers; survival can fall below 40 after the fix (currently it cannot).
