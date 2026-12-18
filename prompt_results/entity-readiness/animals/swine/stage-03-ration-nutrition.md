# Stage 3 - Ration and nutrition: good and bad

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

Swine need cattle-grain, soy-meal, fodder-roots and mineral-mix every tick.
Silage may substitute for one component, never for protein or mineral. The
"grew corn, forgot soy" trap must visibly cut intake, gain and health. The 2.5
kg/day feed, 0.85 kg/day gain and 3.0 FCR arithmetic must move herd weight.
Colostrum must matter inside the two-day window, and unrestricted water must
matter as much as feed.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=feed` (81): `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`, plus opt-ins `allowIncompleteRation`, `rationPolicy` | `livestock.ts#livestockToolEntries` -> `LIVESTOCK_ACTION_HANDLERS.feed` | `feedLivestock` | debits named component lots, credits `feedReserveKg`/`feedReserveValueCents`, writes `feedLot.components`, `rationOutputDebitPct`, transition stamps | Night `herdDiscipline` reads the seam | `HerdState.feedLot`, reserves >= 0 invariant | incomplete-ration notice; `PRECONDITION_FAILED` in strict/mix modes | debit `feed`/credit `inventory` for care feed; feed purchase is an input cost | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` | source-verified |
| Exposed | `manage_livestock action=water` (81) and `manage_water` (81.2) | same/livestock water entry | water handler | water reserve to current-day need | tick reads reserve | `waterReserveL` >= 0 | water sizing / freeze | utilities cost | `registry-livestock.ts`, `src/farmbench/tools/registry/water.ts` | source-verified |
| Exposed | `give_colostrum` (foundation 132): litres/calves/litresPerCalf | `foundation.ts#PLACEHOLDER_TOOLS` | `colostrumFollowup` -> `giveColostrum` | `colostrum.reserveL`, `calvesFed`, `calvesMissed` | Night `colostrumMortalityInputs` | window derived from birth stamp | fed/missed counts | none | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` | source-verified |
| Reachable | swine ration enumerates all four components and silage as substitute | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | `evaluateRation` | none (pure) | feed handler and Night | fed component list persisted in `feedLot.components` | missing list in result | none | same | source-verified |
| Executed | declared ration debits every named component at an equal share (primary lot carries remainder), requiring a backed lot for each | `feedLivestock` | `feedLivestock` | inventory quantities and values | none | `INSUFFICIENT_INVENTORY` before mutation if any component unbacked | coded rejection | inventory value | same | source-verified |
| Effective | `evaluateRation` returns completeness, missing, substituteOnly and outputMultiplier 1 / 0.7 / 0.45 | `livestock-ration.ts#evaluateRation` | pure helper | none | `herdDiscipline` multiplies gain and yield | none | notice "incomplete swine ration (missing ...)" | none | same | source-verified |
| Effective | 2.5 kg/head/day feed and 3.0 FCR move weight | catalog `daily_feed_kg_per_head` 2.5; `CALIBRATED_GROWTH_RATIO.swine` 3.0; `finalizeHerdTick` | `advanceHerdForTick` | `feedConversionGainKg(feedConsumed/ratio)` | Night | `avgWeightKg` capped at 140 | n/a | feed consumed | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` | source-verified |
| Effective | heat depresses intake from 32 C using persisted humidity, airflow, density, water | `livestock-ration.ts#heatIntakeFactor` | `thermalReserveForHerd`, `herdDiscipline` | gain/yield multiplier and thermal health/mortality | Night | persisted levers | no swine heat alert | none | same | source-verified |
| Effective | a bought swine is at the 140 kg cap, so `cohortGrowthPotentialKg` is 0 and the ration gain multiplier multiplies zero | `livestock-tick.ts#finalizeHerdTick`, `livestock-health.ts#cohortGrowthPotentialKg` | Night tick | gain 0 | Night | `avgWeightKg` 140 | notice only | none | same | source-verified |
| Effective | colostrum cover feeds neonatal mortality share | `colostrumMortalityInputs` in `herdSufficiency` | Night tick | `neonatalMortality` | Night | window 2 days, negative ages closed | colostrum status | none | `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | source-verified |
| Settable | water need 8 L/head/day (quarter per phase, 1.5x drought) | catalog 8; `herdSufficiency` | tick | water sufficiency | Night | reserve cap | frozen/under-cover alerts | utilities | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` | source-verified |

## Trace

1. Agent buys cattle-grain, soy-meal, fodder-roots and mineral-mix lots
   (`buy_inputs`), then calls `manage_livestock action=feed` with
   `components: [cattle-grain, soy-meal, fodder-roots, mineral-mix]` and a
   `quantityKg`. `feedLivestock` proves each component has a backed kg lot and
   debits an equal share from each, crediting the herd reserve at lot value.
2. The handler calls `evaluateRation('swine', components, daysSinceBirth)` and
   stores `feedLot.components`. In non-strict mode an incomplete card is accepted
   with an output haircut; strict mode or a persisted mix refuses with
   `RATION_INCOMPLETE`.
3. On Night, `herdDiscipline` recomputes `evaluateRation` from the persisted
   components. Missing lines multiply gain by 0.45 (or 0.7 with silage) and yield
   by 0.6 (or 0.85). A ration change inside 7 days adds the acidosis health
   penalty.
4. `finalizeHerdTick` converts consumed feed / 3.0 FCR into gain, capped by
   `cohortGrowthPotentialKg(swine, 140) = 0`, so the weight does not move.
5. `herdSufficiency` computes water need 8/4 L per phase and neonatal mortality
   from colostrum cover. `give_colostrum` credits fed calves inside the 2-day
   window.

## Findings

- **SW-11** (Medium): silage substitutes for any missing component, weakening
  the protein/mineral penalty from 0.45 to 0.7.
- **SW-06** (High): because a bought pig is already at the 140 kg cap, the
  missing-soy gain penalty has no weight effect - it only emits a notice. The
  central "forgot soy" trap is inert for purchased swine.
- **SW-02** (Medium): colostrum and litter are herd-level; sow count does not
  scale them.

## Stage verdict rationale

The four-part card, component debits, FCR arithmetic, water sizing, heat intake
and colostrum window are real and source-verified. But the penalty cannot move a
purchased herd's weight, and the silage substitute softens the protein/mineral
trap. Partial.
