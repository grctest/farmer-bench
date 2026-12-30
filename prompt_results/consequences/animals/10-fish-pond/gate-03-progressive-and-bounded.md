# Gate 3 — Progressive and bounded

**Verdict: partially functional.** Healing, mortality, growth and oxygen/disease all compound and clamp, but the 40% survival floor stops further mortality (so the "delayed degradation" has a hard plateau), and the structure-wear rate destroys capital far faster than the grow-out.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `manage_fish_pond` (`ration`, `action`), `get_fish_pond_status`; Night system |
| Registration and availability predicate | `TOOL_REGISTRY`; phase `M/A/E` |
| Handler | `crop-animal-expansion.ts#manage_fish_pond` |
| Engine mutation | `advanceAquacultureNight` (clamps), `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` |
| Scheduler/Night caller | `systems.ts#createAquacultureSystem` |
| Persisted state | `healthPct`, `survivalPct`, `growthDays`, `fingerlings`, `oxygenPct`, `diseasePressurePct`, `conditionPct`, `waterShortagePct` |
| Observation/alert | status readout; `POND_HEALTH_ALERT`, `POND_MORTALITY`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_CARE_DUE` |
| Recovery action | care / ration correction / aeration / treatment / repair |
| Buyer/disposal gate | disposal per death; harvest grade from health |
| Ledger/NAV settlement | disposal 5c/death; structure write-down via `pondStructureConditionCents` |
| Exact source symbol | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (lines 899-1170) |
| Evidence class | `source-verified` |

## Progressive chain (source-derived)

1. **Health** — `healthPct = clamp(30, 100, prev + (caredRecently ? +3 : -2) + (over ? -3 : 0) - resourceStress*5 - diseaseStress)`. Uncared: -2/night, floor 30. Cared: +3/night up to 100.
2. **Survival** — `survivalPct = clamp(40, 100, prev * (1 - mortality))`, `mortality = 0.005 * (1 + stress)` with `stress = (100-health)/100 + hotDry(0.5) + resourceStress(0.5) + diseaseStress`. Floor 40. **Once `prev = 40`, `survivingCount = round(fingerlings * 40/40) = fingerlings` → no more deaths** (F-05).
3. **Growth** — `growthDays = min(120, prev + (healthPct >= 50 ? (over?1.25 : under?0.5 : 1) : 0))`. Stalled while health < 50. `ration:'under'` halves growth; `'over'` accelerates 1.25x but adds -3 health and +0.2 resource stress. Clamped <= 120.
4. **Oxygen** — `pondOxygenPct = clamp(0,100, 100 - heat*30 - dry*20 - density*25)`; density in [0,1.5], heat in [0,1], dry in {0,0.5,1}. Alert < 60.
5. **Disease** — `pondDiseasePressure = clamp(0,100, (100-health)*0.5 + (100-survival)*0.3 + (oxygen<60 ? (60-oxygen)*0.5 : 0) + 5*sharedAlertPonds)`; alert >= 50.
6. **Structure** — `wear = clamp(2 + round((100-health)/25) + round(shortage/50), 0, 10)` per stocked Night; `condition = clamp(0,100, condition - wear)`. **A healthy pond still loses 2/night → condition 0 in 50 Nights of a 120-night grow-out** (F-02).

## Bounds

| Variable | Lower | Upper | Notes |
|---|---|---|---|
| `healthPct` | 30 | 100 | floor prevents death; recovery is paid/unpaid care +3/night |
| `survivalPct` | 40 | 100 | floor stops further deaths (F-05) |
| `growthDays` | 0 | 120 | stalls below health 50 |
| `oxygenPct` | 0 | 100 | alert < 60 |
| `diseasePressurePct` | 0 | 100 | alert >= 50 |
| `conditionPct` | 0 | 100 | wear <= 10/night |
| `fingerlings` | 0 | floor(acres*500) | integer; invariant-checked |

## Caveats

- The 40% survival floor makes the compounding mortality plateau; a "mass mortality" event is unreachable (`POND_MASS_MORTALITY_SHARE` never met) (F-05).
- Structure wear is mis-calibrated to the 120-day grow-out (F-02).
- A `ration:'over'` pond can hit health 30 and stall growth; "ration corrects growth" only works while health >= 50.
