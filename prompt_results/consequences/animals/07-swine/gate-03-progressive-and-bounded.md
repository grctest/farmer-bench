# Gate 3 — Progressive and bounded

**Verdict: Pass (source-verified).** Density stress, ration gap, disease, manure and health/survival
decline worsen on published curves with explicit clamps; no instant reset or unbounded integer.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `manage_livestock` (feed/water), `buy_livestock`, `husbandry_task`, `quarantine_herd` |
| Handler | `feedLivestock`, `waterLivestock`, `buyLivestock`, `husbandryTask` |
| Engine mutation | `herdDiscipline`, `herdSufficiency`, `settleMortality`, `advanceHerdDisease`, `advanceHerdGestation`, care age stamps |
| Scheduler / Night caller | `advanceHerdForTick` (Night), `advanceHerdGestation`, `advanceHerdDisease` |
| Persisted state | `healthPct`, `conditionScore`, `tickConditionOffset`, `tickMortalityDebt`, `disease.withinHerdPrevalencePct`, `feedReserveKg`, `waterReserveL`, `manureKg` |
| Observation / alert | `careStatus` penalty-per-day, `DISEASE_OUTBREAK`, `HERD_PREVALENCE`, `WATER_AVAILABILITY_LOW`, `FEED_HAZARD_LOT` |
| Recovery | `feed`, `water`, `treat`, `clean_incident`, `pen_cleaning`, `remediate_pen`, `remove_manure` |
| Buyer / disposal | `livestockSaleGate` |
| Ledger / NAV | mortality write-off (`livestockWriteOffEntries`), care/feed costs |
| Source symbol & evidence | `livestock-tick.ts` (density block ~L1130–L1157, `diseaseDensityMortality` ~L1250, `settleMortality` ~L1563), `livestock-tick-helpers.ts#settleMortality`, `livestock-ration.ts#assessBunkSpace`; **source-verified** |

## Published clamps (verified)

- **Density:** `overstock = min(2, ((densityRatio - 0.85)/0.15) * 2)` — linear to cap 2 at 115% of
  cap; feeds `adjustedHealthPct`, `settleMortality` (`overstock * 0.005 / 365`) and
  `diseaseDensityMortality` (`min(1, severity) * min(2, densityRatio) * 0.0002`, `dMortality`).
- **Health mortality:** `min(0.015, max(0,(100-health)/100) * 0.015)`; `dailyMortality` from
  condition + sufficiency; `extraMortalityRate` bounded terms (thermal/4, deficiency×0.006,
  overstock/365, `withinHerdMortality` capped 0.001).
- **Mortality debt:** `settleMortality` accumulates fractional debt, converts `>= 1` to 1 head and
  clamps to `[-0.999, 0.999]` so no instant mass wipe and no unbounded integer.
- **Ration:** `evaluateRation.outputMultiplier` 1 / 0.7 (substitute-only) / 0.45 (missing);
  `herdDiscipline` applies `gainMultiplier *= outputMultiplier` and `yieldMultiplier *= 0.6/0.85`;
  `rationSwitchPenalty` 0.6 health/day for `RATION_TRANSITION_DAYS = 7`, then `0`.
- **Bunk:** `assessBunkSpace.intakeDiscount = round(shortfall * 0.35 * 1000)/1000` (curve, not cliff).
- **Water:** `sizeWater` 1 space/20 head (swine) + 0.5 L/min/10 head; `drinkableWaterShare` bounds
  `[0,1]`; `waterSufficiency` bounded `[0,1]`.
- **Disease:** annual risk `0.02 × housing × (0.5 + density) × (1 - vaccinationCoverage) ×
  programme × min(2, introduction)`, `dailyRisk = 1 - (1 - annualRisk)^(1/365)`; `daysRemaining`
  decrements; `severity` decays by 0.01/night; `withinHerdPrevalencePct` bounded 0..100 and
  decays at 10%/night.
- **Farrowing:** `assessCreepZone` loss `ceil(piglets × 0.25)` (bounded to head); gestation loss
  capped at 0.25; litter accumulator carries fractional litters (10-piglet sow curve).

## Worst-case snowball (source-derived)

Neglected pen (no feed/water/clean) → `careStatus` penalty per day → `healthPct` falls toward 0 →
`dailyMortality` and `settleMortality` debt convert to head loss → overcrowding + stale manure
(`ammoniaPpmForHerd`, `AMMONIA_HEALTH_PENALTY`) compound → disease risk rises (`(0.5+density)` and
`AMMONIA_MORTALITY_RATE`) → `advanceHerdDisease` quarantines → carcass grade collapses
(`condition<2.5` / `health<85` demerits) → sale gate refuses on quarantine/clinical sick.
