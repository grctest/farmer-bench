# Gate 3 — Progressive and bounded

Mortality, health decline, stalled growth, oxygen crash, disease pressure, and structure wear worsen under clamped rates.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated neglected Nights with bad ration and curtailed water | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Same-day repeats refused, so progression cannot be double-charged in one day | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Handler | Ration `over` adds shortage stress; `under` halves growth; care recency gates the Night credit | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Engine mutation | `FISH_DAILY_MORTALITY_RATE` scaled by bounded stress; health floor 30; survival floor 40; growth cap 120 | `src/farmbench/engine/animal-enterprises.ts#FISH_DAILY_MORTALITY_RATE` |
| Scheduler/Night caller | Oxygen recomputed from heat, rain, and density; disease from health, survival, oxygen, and shared water | `src/farmbench/engine/animal-enterprises.ts#pondOxygenPct`; `src/farmbench/engine/animal-enterprises.ts#pondDiseasePressure` |
| Persisted state | Clamped percentages and bounded per-Night structure wear (at most 10 points) | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | Alerts escalate as health, survival, oxygen, and disease cross published thresholds | `src/farmbench/engine/animal-enterprises.ts#POND_OXYGEN_ALERT_PCT`; `src/farmbench/engine/animal-enterprises.ts#POND_DISEASE_ALERT_PCT` |
| Recovery action | Aeration (+30 oxygen), treatment (-50 disease, +5 health), and repair gains all bounded | `src/farmbench/engine/animal-enterprises.ts#aerateFishPond` |
| Buyer/disposal gate | Grade falls with health and immature growth through `fishGrade` | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Ledger/NAV settlement | Integer-cent mortality disposal per fish; no unbounded accumulator | `src/farmbench/engine/animal-enterprises.ts#POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` |

Verdict: Pass
Evidence class: source-verified
