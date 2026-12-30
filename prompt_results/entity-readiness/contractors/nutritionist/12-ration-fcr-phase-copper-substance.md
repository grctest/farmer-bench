# 12. Ration, FCR, phase-feed and copper-safety substance

## Scope

Verify the advice domain is real: FCR and phase-feed changes move persisted
production state, mineral balancing reaches feed composition, and copper-safety
advice is checked through `assessCopperRisk` so a conflicted recommendation
cannot create a toxic ration. Check the 0.82 reliability and 0.10 bias are
applied to this substance, not just to a generic reply string.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Tick caller | Persistence | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Ration card completeness | `apply_advice` | `evaluateRation` | selects required components | `herdDiscipline` | `feedLot.components` | `livestock-ration.ts#evaluateRation` | source-verified |
| Grain/forage feeding | `apply_advice` | `applyNutritionistAdvice` | `feedReserveKg` + value | `herdSufficiency` | herd reserve | `livestock-tick-helpers.ts#herdSufficiency` | source-verified |
| FCR / gain effect | herd tick | `herdDiscipline` | `gainMultiplier`/`yieldMultiplier` | `advanceHerdForTick` | herd state | `livestock-husbandry.ts#herdDiscipline` | source-verified |
| Dairy TMR health/yield | herd tick | `herdDiscipline` | yield × ration output; health penalty | `advanceHerdForTick` | herd health | `herdDiscipline` | source-verified |
| Phase feed | herd tick | `broilerPhaseForAge`, `cattlePhaseForAgeDays` | phase miss multiplier | `advanceHerdForTick` | `feedLot.components`/`phase` | `livestock-husbandry.ts` | source-verified |
| Mineral balancing to feed | `apply_advice` | `applyNutritionistAdvice` | adds `mineral-mix`/`sheep-mineral` lot to `components` + reserve | `applyMineralTick` reads `minerals.inventoryKg` (not fed; NUTR-02) | `herd.minerals` (lastSupplemented only) | `livestock-nutrition.ts#applyMineralTick` | source-verified |
| Copper safety | `apply_advice` | `assessCopperRisk` | refusal (unreachable; NUTR-04) | — | `COPPER_RISK` | `livestock-nutrition.ts#assessCopperRisk` | source-verified |
| Accuracy/bias to substance | reply | `advanceConsultationNight` | confidence/suggestion (state-blind; NUTR-05) | — | `record.confidence` | `advanceConsultationNight` | source-verified |
| Safety feed hazards | `apply_advice` | `assessFeedHazard` | refusal on mycotoxin/copper/cross-use | — | `PRECONDITION_FAILED` | `livestock-ration.ts#assessFeedHazard` | source-verified |

## Trace

- **FCR / nutrition:** `applyNutritionistAdvice` builds the component list from
  `SPECIES_RATIONS[herd.speciesId].required` (dairy uses `TMR_COMPONENTS`) plus
  on-card top-ups, then `evaluateRation` gates completeness. The herd tick's
  `herdDiscipline` recomputes `evaluateRation` from persisted
  `feedLot.components` and scales gain/yield (dairy TMR incomplete also pays a
  health hit); `feedReserveKg` feeds `herdSufficiency`. This is a real
  production path.
- **Phase feed:** `herdDiscipline` reads the fed components against
  `broilerPhaseForAge(daysSinceBirth)` and the cattle `feedLot.phase` against
  `cattlePhaseForAgeDays`. `applyNutritionistAdvice` sets `components` but not
  `feedLot.phase`, so phase is only partially influenced.
- **Mineral:** the advice includes `mineral-mix`/`sheep-mineral` in
  `feedLot.components` and feed reserve, but the mineral cover/flag subsystem
  (`applyMineralTick`) reads `herd.minerals.inventoryKg`, populated only by
  `manage_livestock action=minerals`. Advice therefore does not clear flags and
  can create a `minerals low` flag (NUTR-02).
- **Copper:** `assessCopperRisk` is called for mineral lots, but only sheep
  are copper-sensitive and the sheep card forbids `mineral-mix`, so the
  `COPPER_RISK` branch is unreachable from real state (NUTR-04). The
  `assess_copper_risk` dry-run tool is available for an agent to check.
- **Accuracy/bias applied to substance:** the 0.82/0.10 values shape the
  confidence/suggestion, but the reply is generated from RNG and brief quality
  only; it never reads herd FCR, ration, minerals or copper state (NUTR-05).

## Stage outcome

**Substance: partially functional (source-verified).** The FCR/ration path and
feed-hazard gate are real; mineral balancing is disconnected from the mineral
tick, the copper gate is unreachable, and the advice is state-blind.
