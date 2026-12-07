# Stage 3 - Ration and nutrition: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Phase card | `SPECIES_RATIONS.broiler.required = ['broiler-starter','broiler-grower','broiler-finisher']`, substitutes `cattle-grain`, `soy-meal`, `layer-ration` (`src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`) | source-verified |
| Authoritative boundaries | `BROILER_PHASES` starter <= 21 d, grower <= 42 d, finisher after (`livestock-ration.ts`); doc comment explicitly declares older 0-14/14-28/28-63 planning prose stale | source-verified |
| Phase scoring | `evaluateRation('broiler', fed, ageDays)` requires only the phase-correct SKU when an age is supplied (`#evaluateRation`) | source-verified |
| Live consumers | `#evaluateRation` from husbandry feed, `registry-livestock.ts` feed handler, `livestock-nutrition.ts`; `#broilerPhaseForAge` from husbandry discipline | source-verified |
| Switch penalty | `#rationSwitchPenalty` (0.6 health/day, 7 days) from `livestock-husbandry.ts` | source-verified |
| Feed/water | 0.11 kg and 0.22 L per head per day from the catalog; intake modified by heat (`#heatIntakeFactor`) | source-verified |

## Findings

### BR-F01 - Planning-prose phase drift (Low, documentation)

The prompt records B-F3 (planning prose 0-14/14-28/28-63 vs code 21/42) as still open. The shipped engine consumes `BROILER_PHASES` (21/42) in `evaluateRation` and husbandry; the stale prose lives outside the code path.

- Fix: correct the planning prose in `lat.md/` (it describes the old cut-offs) rather than changing `BROILER_PHASES`; keep tests pinning both sides of 21/42.
- Positive regression: `broilerPhaseForAge(21) === 'starter'`, `(22) === 'grower'`, `(42) === 'grower'`, `(43) === 'finisher'`.
- Negative regression: a finisher-only bin at day 10 scores incomplete.
