# Livestock cold-winter-ration farmer - agentic readiness audit (v2)

Lens: cold winter and wind-chill - how freezing weather raises feed demand, bedding need
and dangerous wind-chill, and how housing and rations decide survival over a 365-day
season. Workspace: `/workspace/farmer-bench`, current tree. Prompt:
`prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or live
model provider was used. Claims are source-verified (`file#symbol`) or
committed-artifact; runtime behaviour is **not re-probed**.

## Overall verdict

**Partial.** The cold chain is real in code: `thermalBandsForDay` imposes cold health and
mortality bands, `coldStressIndex`/`stressIsDangerous` detect dangerous wind-chill, shelter
relief cuts the cold leg, `winterRationForHousing` raises hay/silage demand with species
cold uplifts, bedding demand rises 1.5x in winter, and `dailyMortality` prices shortages.
Housing and shelter actions mutate persisted state.

The chain has a serious inconsistency: the winter ration projection assumes confined
herds have heated water, while the live tick freezes the trough unless a heater was bought
(High). Around it, the cold uplift is calendar-windowed and binary, wind-chill never raises
feed demand, bedding shortfalls only harm poultry, the status water read is regime-blind
with a warm fallback, and no forecast cold alert exists.

- Technical result: all six links exist; the plan and the settlement disagree on water,
  and several links are cosmetic for the species the lens is about.
- Economic result: under-feeding and frozen water can kill stock, and preparation costs
  cash, so the trade-off exists; the modeling gaps distort it. Profitability is not
  established.
- Runtime result: **not re-probed**.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Cold/wind-chill readable; water read regime-blind; no forecast alert |
| 2 Cold uplift | [stage-2-cold-uplift.md](stage-2-cold-uplift.md) | Species uplift live but winter-windowed and binary |
| 3 Winter ration and housing | [stage-3-winter-ration-housing.md](stage-3-winter-ration-housing.md) | Ration real; confined heated-water assumption contradicts tick |
| 4 Bedding | [stage-4-bedding.md](stage-4-bedding.md) | Demand real; consequence poultry-only; null age inconsistent |
| 5 Wind-chill danger | [stage-5-wind-chill.md](stage-5-wind-chill.md) | Detected and priced; not fed into demand |
| 6 Reserves and mortality | [stage-6-reserves-mortality.md](stage-6-reserves-mortality.md) | Cold demand draws reserves and drives loss; cover read uses baseline |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Preparation has real stakes; net payoff not demonstrated |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 1, Medium 5,
Low 3.

## Primary evidence

- `src/farmbench/engine/grazing.ts` - `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`,
  `WINTER_BEDDING_MULTIPLIER`, `winterRationForHousing`.
- `src/farmbench/engine/livestock-depth.ts` - `coldStressIndex`, `stressIsDangerous`,
  `COLD_DANGER_WINDCHILL_C`.
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`, cold uplift in the
  feed-need block.
- `src/farmbench/engine/livestock-reserves.ts` - `reserveCoverageDays`, `dailyMortality`,
  `conditionDrift`, `waterFreezeFraction`.
- `src/farmbench/engine/livestock.ts` - bedding need/draw, `updateLivestock`.
- `src/farmbench/engine/livestock-husbandry.ts` - `herdDiscipline`, `beddingDryFor`,
  `beddingAgeDays`, `winterBeddingShortfall`.
- `src/farmbench/engine/water-operations.ts#waterSystemStatus`.
- `src/farmbench/tools/registry/foundation.ts#herdStatus`,
  `src/farmbench/tools/registry/field-work.ts` (`get_winter_ration`),
  `src/farmbench/tools/registry/housing.ts` (`create_housing`, `move_herd`).
