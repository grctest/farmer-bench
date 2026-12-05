# Stage 4 — Diversity

Function: `rotationDiversityIndex`; question: live caller? does diversity
change quality/yield, or only a readout?

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `rotationDiversityIndex(history)` (`field-history.ts:202-213`): 0 monoculture → 1 all-distinct; empty ⇒ `undefined` (or `emptyValue`) | pure helper | sole internal caller is `rotationDiversityAdvisory` (`:223-235`) | **no Night/scheduler caller** | reads bounded 4-season history | advisory reports `basis: empty-history|observed-history`, omits index when undefined | none | grep over `src/**` for `rotationDiversityAdvisory`: definition only, **zero callers** | SV — **not functional, R-04** |
| Effective | diversity → quality/yield? | — | daily quality uses `refinedRotationQualityFactor` (consecutive/same-crop/root/pathogen/weed/legume terms, `crop-quality.ts:640-675`) — no diversity term | agronomy tick + spatial grid tick call refined factor (`agronomy.ts:1984`, `spatial/grid-tick.ts:670`) | — | the only named use outside the helper is a scripted-lens label: `'growing crops yield (rotationDiversityIndex proxy)'` (`runner/lifecycle-drivers-environmental.ts:1746`) — a counterfactual *proxy*, not settlement | NAV lens delta is driver-modelled, not engine diversity | SV — **R-04** |
| Reachable | single-field monoculture vs multi-field vs zone diversity under recorded ruleset | — | multi-field diversity has no engine representation at all: index is per-field-history only; farm-level diversity is never computed in engine code found by grep | — | — | agent can compute distinct-count from Stage-1 rows itself | — | SV — partial (agent-side arithmetic only) |

## Trace

Test by source arithmetic: two fields, one corn×4, one corn/soy/wheat/oats —
`rotationDiversityIndex` returns 0 vs 1, but neither value is read by
agronomy, yield, harvest, or scoring (grep-verified). What the engine *does*
price is the absence of repetition (Stage 5 refined factor + ceilings), which
correlates with diversity but is not the index. Zone diversity likewise feeds
only the acre-weighted zone penalty (repetition-based), not a diversity term.

**Stage verdict: Not functional as a mechanic (R-04, Medium).** The persona's
"diversity" edge survives only as repetition-avoidance. Runtime not re-probed.
