# Stage 5 — Growth (ration and FCR farmer)

**Stage verdict: Partially functional.** `evaluateRation` output multipliers reach `herdDiscipline` gain/health and persisted weight/condition/reserve changes. The explicit FCR scoreboards `gainPerKgFeed`/`herdRationStatus` have no live consumer, and species keys diverge across growth tables. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=growth_curve` | action | depth layer | `SPECIES_GROWTH_CURVES`/`weightAtAgeKg` `livestock-growth.ts:52,?` | compare to persisted weight after `advanceHerdForTick` (`livestock-tick.ts:663`) | advisory read | source-verified |
| `herdDiscipline` | engine | `livestock-husbandry.ts:290` | `gainMultiplier *= completeness.outputMultiplier * (1 - rationDebit)` | Night gain | notices | source-verified |
| `gainPerKgFeed`, `herdRationStatus` | engine helpers | `livestock-ration.ts:1309,1321` | no production caller | — | — | source-verified |
| calibrated vs growth species keys | engine | `calibrated-livestock.ts:26,46,52` uses `swine_finish`/`beef_feedlot`; `livestock-growth.ts:63,75` uses `feedlot`/`swine` | detail-level divergence | — | — | source-verified |

## Complete trace

`herdDiscipline` is the live production consumer of ration quality: a missing TMR line cuts gain and dairy yield and adds a health penalty from the same `evaluateRation` authority, so advisory-only ration math is not the whole story. However, the explicit FCR metrics `gainPerKgFeed` (used only inside `herdRationStatus`) and `herdRationStatus` have no caller in observation or scoring, so an agent cannot see a feed-conversion scoreboard (RF-04). Species key divergence (RF-05) means detail-level lifecycle tables and public growth helpers can disagree about which curve applies to a finish pig or feedlot steer.

## Findings raised in this stage

- **RF-04 (Low):** FCR scoreboards advisory-only.
- **RF-05 (Low):** species-key divergence between growth and calibrated tables.
