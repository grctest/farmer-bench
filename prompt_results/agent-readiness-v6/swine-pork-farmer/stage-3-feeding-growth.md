# Stage 3 - Feeding and growth

Verdict: **Fully functional** for the live growth path; one published-only helper is a Low finding.

Goal: feed a four-component swine ration, draw inventory, pay bunk/transition/heat effects, and reach processor-accepted weight in one season.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Ration table | `SPECIES_RATIONS.swine` (`src/farmbench/engine/livestock-ration.ts:79-83`): required `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix` | source-verified |
| Ration scoring | `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `assessBunkSpace` (`livestock-ration.ts`) - applied in the livestock tick through `herdDiscipline` (`livestock-husbandry.ts`) | source-verified |
| Growth | `SPECIES_GROWTH_CURVES` / `weightAtAgeKg` (`src/farmbench/engine/livestock-growth.ts`) feed the Night growth; `calibratedFeedConversionRatio` and `cohortStatus` agree on FCR | source-verified |
| Inventory draw | feed/water actions in `manage_livestock` consume inventory lots through the reserve helpers (`livestock-reserves.ts`) | source-verified |
| Reserves read | `reserveQualityReport` (`livestock-reserves.ts`) publishes quality/cover |
| `feedForGainKg` | `src/farmbench/engine/calibrated-livestock.ts:148` - re-exported by `src/farmbench/engine/livestock.ts:4-9` but not called anywhere (F13-01) | source-verified |
| `mix_tmr` | not required for swine (`SPECIES_RATIONS.swine` has no `tmr-ration`) | source-verified |

## Gate results

- Exposed/reachable/executed: pass - feed and water are ordinary herd actions drawing real inventory.
- Effective: pass - ration sufficiency scales production; growth uses the calibrated curve.
- Observable: pass - reserve report and herd detail publish feed/water status.
- Settled/durable: pass - inventory and herd weight persist.
- Repeatable/economical: season-length weight gain is curve-derived but not runtime-proven.

Finding: F13-01 (Low).
