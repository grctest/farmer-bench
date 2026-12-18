# Stage 4 — Diversity (does `rotationDiversityIndex` pay, or only read out?)

**Stage verdict: Partial.** `rotationDiversityIndex` and `rotationDiversityAdvisory` exist and are correct pure helpers, but the only live caller is a dashboard projection (`src/_elysia/app/src/sessions/observation.ts:4696`); no registered tool exposes them and no settlement path consumes them. Diversity does not change crop quality, yield, grade or lot value on its own. The economic benefit of a diverse *sequence* comes from separate rotation factors (legume credit, consecutive-crop and pathogen/weed penalties, continuous-corn ceiling), not from the diversity index. Finding RP-04 (Medium).

## Evidence matrix

| Gate | Public tool/action + schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | No registered tool named for diversity; `get_field_status`/`get_observation` expose raw `fieldHistory`, not an index or advisory | — (not in `TOOL_REGISTRY` as a callable) | — | — | — | — | `rotationDiversityAdvisory` is called only by a private UI projection (`observation.ts:4696`); not by `observabilityToolEntries`/`observeToolEntries` | — | `field-history.ts#rotationDiversityIndex` (214), `#rotationDiversityAdvisory` (235); `public/engine.ts:777–778`, `api-manifest.json:920–921` | source-verified |
| Reachable | Not reachable from public tool surface | — | — | — | — | — | — | — | grep across `src/farmbench/tools`: 0 matches for `rotationDiversityAdvisory`/`diversityIndex` | source-verified |
| Executed | Pure function: 0 for monoculture, 1 for all-distinct, `undefined` (or caller `emptyValue`) for empty series | — | — | No write | None | — | Advisory carries `basis:'observed-history'|'empty-history'` and `seasons`/`distinctCrops` | — | `field-history.ts#rotationDiversityIndex` (214–225) | source-verified |
| Effective | No live settlement caller; diversity index never multiplies yield/quality/NAV | — | — | — | — | — | Advisory only | — | `field-history.ts#rotationDiversityAdvisory` (235–247) | source-verified |
| Repeatable | Monoculture / multi-field / zone diversity compute consistently from the bounded history; zone series keyed `fieldId:zoneId` merged via `mergeFieldZoneHistoriesToField` | — | — | — | — | 4-season bound on both field and zone series | — | — | `field-history.ts#zoneHistoryKey`, `#mergeFieldZoneHistoriesToField` (347) | source-verified |

## Complete trace

1. **Helper correctness.** `rotationDiversityIndex(history)` returns `options.emptyValue` for an empty series (default `undefined`), else `(distinct − 1)/max(1, records − 1)` clamped to 0..1: one crop → 0, all-distinct → 1. `rotationDiversityAdvisory(field)` wraps it with `seasons`, `distinctCrops` and an `empty-history` basis marker. This matches the documented intent (`lat.md/crops.md` §Crop quality and rotation memory). **PASS (helper).**
2. **No live caller.** Across `src/farmbench`, `rotationDiversityIndex` is called only inside `rotationDiversityAdvisory`, and `rotationDiversityAdvisory` is called only by `public/engine.ts`/`engine-production.ts` (public re-export), `api-manifest.json` (manifest) and the private dashboard projection `src/_elysia/app/src/sessions/observation.ts:4696`. No registered tool (`src/farmbench/tools/**`) references either symbol. **FAIL for the persona — RP-04.**
3. **No economic effect.** Diversity does not enter `yieldPotential`, `biologicalYield`, `refinedRotationQualityFactor`, `harvestedYield` or `scoreFarmRun`. The economics of diverse sequences come from other rotation seams: `refinedRotationQualityFactor` legume +2% (`crop-quality.ts:667–672`), consecutive-crop and root-crop penalties (651–666), pathogen/weed pressure (675–676), and `continuousCornFactorForHistory` at harvest (`yield.ts:63–86`). A diverse sequence can therefore pay, but the *diversity index itself* never does. **PARTIAL.**
4. **Zone diversity.** Zone histories are keyed `fieldId:zoneId` (`zoneHistoryKey`), bounded to four seasons and merged into field history by `mergeFieldZoneHistoriesToField`; there is no per-zone diversity readout exposed. **PARTIAL (ties to RP-06).**
5. **Settlement/durability.** None — the index is advisory and persists nowhere.

## Persona note

Because the rotation architect's stated edge is *diversity*, the absence of any live, observable diversity metric is materially misleading: the agent must infer diversity from raw `fieldHistory` and cannot read a diversity score through its tool surface. The rent is nevertheless collected through the separate tight-rotation factors, so this is a partial mechanic rather than a dead loop.

## Finding references

- RP-04 (Medium) — diversity index is readout-only and not exposed via public tools; diversity does not change quality/yield.

## Limits

Runtime not re-probed. Monoculture/diverse outcomes are source-derived helper arithmetic, not runtime observations. No seed/ruleset/opening scenario consumed.
