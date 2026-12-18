# Stage 3 — Ration and nutrition: good and bad

Scenario reasoned about (not run): seed `beef-cow-calf-audit-7`, ruleset
`realism_v1`, canonical opening, 365 days. Runtime not re-probed.

**Verdict: partially functional in source.** The beef ration card, water need
and mineral programme are real; the "intake changes body condition via
`advanceHerdDetail`" claim is only partly true (condition is a herd-level
`conditionDrift`, while detail tick scales per-head weight by feed share).

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Beef ration requires hay + mineral-mix; silage and cattle-grain are substitutes | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (`beef_cow_calf`) | source-verified |
| Complete ration scores 1.0; missing line scores 0.45 (0.7 substitute-only) | `src/farmbench/engine/livestock-ration.ts#evaluateRation` | source-verified |
| 12 kg feed / 50 L water per head per day; per tick quartered | animals.json; `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (`dailyWaterLPerHead / 4`), `advanceHerdForTick` feed need `/ 4` | committed-artifact + source-verified |
| Ration completeness gates gain/yield | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (calls `evaluateRation`) | source-verified |
| Ration switch acidosis window (7 days, 0.6 hp/day) | `src/farmbench/engine/livestock-ration.ts#RATION_TRANSITION_DAYS`, `#rationSwitchPenalty` | source-verified |
| Heat cuts intake on the same THI curve | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, consumed inside `herdDiscipline` via `heatFactorForHerd` and for layers in `advanceHerdForTick` | source-verified |
| Water shortage reduces condition and raises mortality | `herdSufficiency.waterSufficiency` → `conditionDrift` and `settleMortality` shortfall rate | source-verified |
| Drought raises water need | `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` used in `herdSufficiency` | source-verified |
| Mineral reserve consumes daily need and clears deficiencies at Night | `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` | source-verified |
| Per-head intake changes body condition via `advanceHerdDetail` | `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` → `advanceAnimalsGrowth` (`feedShare`); condition itself is `conditionDrift` in `updateLivestock` | partially source-verified (see finding BF-02) |
| Thin cow fails the breeding BCS gate | `src/farmbench/engine/livestock-breeding.ts#breedingReady` (`conditionScore >= 2.5`) | source-verified |

## Complete trace

- **Tools/schemas:** `manage_livestock` actions `feed`, `water`, `minerals`
  (`src/farmbench/tools/livestock/registry-livestock.ts`,
  `…-followups.ts`); `manage_water` (order 81.2) for fills/thaws/tests/repairs.
- **Registration/availability predicate:** `manage_livestock` and
  `manage_water` are available only when `state.livestock.length > 0`
  (`available` + `prerequisite: 'livestock'`).
- **Handlers:** `feed`/`water` handler table in `registry-livestock.ts`;
  `mineralsFollowup` in `registry-livestock-followups.ts`; `manage_water`
  delegates to `manageLivestock` with `action: 'water'`.
- **Engine mutation:** `herd.feedLot` (components, last change date),
  `herd.minerals.inventoryKg`, `herd.feedReserveKg/ValueCents`,
  `herd.waterReserveL`, `herd.conditionScore`, `herd.healthPct`.
- **Scheduler/Night caller:** every phase, `advanceHerdForTick` computes feed
  need, pasture intake, winter top-up, water availability, sufficiency and
  mortality; `advanceHerdDetail` advances per-head growth at Night.
- **Persisted state/invariants:** herd reserves are non-negative finite
  (`assertLivestock`); mineral flags bounded by the nutrition helper.
- **Observation:** `HerdObservation.ration` (components, missing, completeness,
  switch penalty, feed days remaining), `nutrition`, `mineral` (deficiency flags,
  copper band), `drinkableSharePct`.
- **Ledger/NAV settlement:** consumed feed posts `feed` debit / `inventory`
  credit in `finalizeHerdTick`; winter top-up posts the same; water fill posts
  through the water operations handler.

## Findings

- **BF-02 (High)** and **BF-03 (Medium)** touch this stage; see
  `findings-and-fixes.md`. BF-02 lets a fully fed beef herd gain ~2 kg/head/day
  against the 12 kg ration at FCR 6, exceeding the published 1.2 kg peak.
