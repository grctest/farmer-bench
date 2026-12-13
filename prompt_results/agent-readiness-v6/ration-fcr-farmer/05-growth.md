# Stage 5 - Growth

Persona wants feed to become weight, condition and product. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_livestock action=growth_curve` | `registry-livestock-depth.ts:198-213` | stage report |
| Growth curves | `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg` | live callers in `livestock-tick.ts:553`, `livestock-cohorts.ts:279,685`, sale gate `717` |
| Feed for gain | `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` | called from `livestock.ts` |
| Night advance | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`787-...`), `advanceHerdDetail` (`livestock-detail-tick.ts`) | live |
| Herd update | `src/farmbench/engine/livestock.ts#updateLivestock`, `#createLivestockSystem` | live |
| Condition drift | `livestock-reserves.ts#conditionDrift`, consumed at `livestock.ts:317` | live |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | growth_curve action reachable | pass | `registry-livestock-depth.ts:198` | source-verified |
| Effective | feed sufficiency drives gain through `feedForGainKg` | pass | `livestock.ts:6, ...` | source-verified |
| Effective | heat, completeness, phase, bunk and switch multipliers reach gain/yield | pass | `herdDiscipline:224-381,519-531` | source-verified |
| Effective | condition and reserves change and price mortality | pass | `conditionDrift` (`livestock.ts:317`), `dailyMortality` (`livestock.ts:182`) | source-verified |
| Effective | growth EPD adjusts weight | pass | `epdGrowthMultiplier` (`livestock-cohorts.ts:674`) | source-verified |
| Effective | detail level honored | pass - `herd` without a seam keeps legacy; per-head detail runs when selected | `livestock-tick.ts:1864-1898` | source-verified |
| Observable | stage report returns age, weight, stage | pass | `registry-livestock-depth.ts:198-211` | source-verified |
| Durable | weight/condition persist across ticks | pass | herd state writes in the tick | source-verified |

## Trace

1. `growth_curve` resolves age from `daysSinceBirth`, else from weight, and returns `speciesStageReport`.
2. At Night `advanceHerdForTick` computes feed need per head, pasture offset, discipline multipliers, thermal factors, then gain (`feedForGainKg`), milk/egg yield, condition drift and mortality.
3. `recordHerdBirth`/`advanceHerdDetail` write weight, condition and per-head records; `ensureIndividuals` materializes individuals on demand.
4. `updateLivestock` persists head, reserves, condition and product buckets; scoring values live herds from `valueCents`.

## Notes

- The growth curve is an advisory projection of the same curve the tick weights animals with; the actual weight is persisted by the tick.
