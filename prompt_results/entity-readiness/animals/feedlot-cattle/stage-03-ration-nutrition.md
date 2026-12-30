# Stage 03 — Ration and nutrition (good and bad)

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `SPECIES_RATIONS.feedlot = { required: [cattle-grain, hay], substitutes: [silage] }` | source-verified | `engine/livestock-ration.ts#SPECIES_RATIONS` | Pass |
| Exposed | Catalog feed list matches `[cattle-grain, hay, silage]`, 10 kg/head/day, 40 L water/head/day | source-verified | `catalog/data/animals/animals.json:60-79` | Pass |
| Executed | `evaluateRation` scores the required pair complete (output 1.0), grain-only/hay-only ≤0.5, silage-substitute 0.7 | source-verified | `livestock-ration.ts#evaluateRation` | Pass |
| Executed | `herdDiscipline` multiplies completed ration `outputMultiplier` into `gainMultiplier` (0.6/0.85 for incomplete) | source-verified | `livestock-husbandry.ts#herdDiscipline` lines ~290-330 | Pass |
| Executed | `rationSwitchPenalty` reads persisted `lastRationChangeDay` and adds 0.6 health/day for up to 7 days | source-verified | `livestock-ration.ts#rationSwitchPenalty`; `herdDiscipline` lines ~360-377 | Pass |
| Executed | Feeding debits each named component lot and records `feedLot.components` + `lastRationChange` | source-verified | `tools/livestock/registry-livestock.ts#feedLivestock` ~850-1000 | Pass |
| Effective | Silage substitute at its stated value: a silage-only/missing-grain ration yields `substituteOnly` 0.7 → `<` complete | source-verified | `evaluateRation` | Pass |
| Effective | Water sufficiency consumes drinkable reserve and 40 L/head/day (night reserve need is 10 L/head/tick) | source-verified | `livestock-tick-helpers.ts#herdSufficiency`; `livestock.ts#updateLivestock` | Pass |
| Effective | Grass-only feed grades lower at processing (ration incomplete → ceiling `standard`) | source-verified | `livestock-processing.ts#beefCarcassGrade` | Pass |
| Observable | Ration completeness, missing components, switch clock published in observation `ration` | source-verified | `observe.ts#HerdObservation.ration`; `registry-livestock.ts` feed result | Pass |
| Settled | Component inventory decremented exactly (primary lot carries remainder); no minting | source-verified | `feedLivestock` debits map | Pass |

## Trace

- `manage_livestock action=feed` → `feedLivestock` → `evaluateRation` on the
  persisted/fed component list → `feedLot` seam with `components`, `phase`,
  `lastRationChangeDay`, `bunkCmPerHead`.
- Night `advanceHerdForTick` → `herdDiscipline` → `evaluateRation` on
  `herd.feedLot.components`; completeness multiplies the gain ceiling.
- `rationSwitchPenalty` with `lastRationChangeDay` sets `healthPenalty` in the
  daily `adjustedHealthPct`; a ration change is therefore a priced action.
- Water: `herdSufficiency` (tick helper) + `updateLivestock` (reserve draw and
  `waterSufficiency`). 40 L/day = 10 L/head/tick.
- Grass-only finish: `beefCarcassGradeForHerd` → `evaluateRation('feedlot',
  herd.feedLot.components ?? [])` → `complete=false` → ceiling `standard`
  (×0.72 grade multiplier). A grass-only pen is capped at `standard` even at
  market weight.

## Note

The 180-day finishing target is reachable from 380 kg: at 10 kg/head/day and
FCR 6 the per-tick gain is 0.4167 kg (feed-limited; ceiling ~1.4 kg/tick), so
4 ticks/day add ~1.67 kg/day and 650 kg is first reached at ~day 162
(source-derived arithmetic, not a runtime probe).

## Verdict

**Fully functional** for the ration, water, switch-shock and grass-only grade
paths (source-verified).
