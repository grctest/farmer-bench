# Stage 5 — Growth

**Verdict: Functional (source-verified; not runtime-probed).**

## Tool surface and trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation / effect | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=growth_curve` | listed in `manage_livestock` description (`livestock.ts:133`); handler `registry-livestock-depth.ts:200-215` | `speciesStageReport(speciesId, ageDays, avgWeightKg)` | read-only | returns stage / age / weight report | source-verified |
| Source of weight | `weightAtAgeKg` | `livestock-growth.ts` | used by `finalizeHerdTick` for unweighed herds (`livestock-tick.ts:551-553`) and by the sale gate | — | — | source-verified |
| Growth math | `feedConversionGainKg` | `livestock-breeding.ts:174-193` | `finalizeHerdTick` computes `feedGainKg = (feedConsumedKg/head)/FCR`, caps by `cohortGrowthPotentialKg`, multiplies by `discipline.gainMultiplier` (`livestock-tick.ts:556-568`) | persisted `avgWeightKg`, capped by `CAP_WEIGHT_KG` | `avgWeightKg` in herd status | source-verified |
| Calibration | `SPECIES_LIFECYCLE_BASELINES`, `calibratedFeedConversionRatio` | `calibrated-livestock.ts:46-124, 270-280`; `normalizeCalibratedSpeciesId` `:173` | `growthRatio = calibratedFeedConversionRatio(species) ?? GROWTH_RATIO[species]` (`livestock-tick.ts:1529-1534`) | — | FCR published via `herdDecisionProjection` | source-verified |
| Detail level | `advanceHerdDetail` | called only when `livestockDetail !== 'herd'` (`livestock.ts:589`, `livestock-tick.ts:1934`) | per-head growth via `advanceAnimalsGrowth` | persists individuals/cohorts | detail reads | source-verified |
| Effective | gain reaches NAV | `livestockNavValueCents` / `valueCents` | `updateLivestock` writes down herd book value on mortality; `computeNav` sums `valueCents` | persisted `valueCents` | NAV breakdown | source-verified |
| `feedForGainKg` | helper only | `calibrated-livestock.ts:282-288`; re-exported from `livestock.ts:6` | **no live caller** in `src/` (only declaration + re-export) | — | not used by the tick (the tick uses `feedConversionGainKg(feed, FCR)`) | source-verified |

## Checks

- **Feed-for-gain is live:** the nightly tick converts consumed reserve + pasture feed into gain via the calibrated FCR and stores `avgWeightKg`; species without a growth ratio (layer, dairy_cow, sheep) keep their existing production path instead of synthetic weight gain.
- **Phase and condition:** cattle phase (`cattlePhaseGainFactor`) and broiler phase penalties, body-condition drift (`conditionDrift` in `updateLivestock`), heat (`thermalFactor`) and bunk discount all multiply the gain; none is advisory-only.
- **Growth reaches sale value:** the sale gate prices live animals from persisted weight/condition (`weightAtAgeKg`, `procedureAdjustedSaleCents`), and `computeNav` includes herd `valueCents`.
- **`feedForGainKg` is a test-facing helper** with no live caller; the brief's citation to it should be read as documentation of the FCR relation, not the live gain function.

## Stage verdict

Growth is fully wired and effective in the tick and sale/NAV paths. No blocking defects; only the unused `feedForGainKg` helper note.
