# Step 2 — Pick the suite

Per `lat.md/testing.md#Test layout`: fast pure logic → `tests/unit/`, generated inputs → `tests/property/`, live-provider checks → `tests/integration/` (opt-in), whole-run identity → `tests/golden/`.

| Proposed test | Suite | File | Why |
|---|---|---|---|
| `persistScoredRun` writes snapshot/score/manifest/archive; storage failure logs `warn` and keeps exit 0 | unit (CLI) | `tests/unit/cli/run-command.test.ts` (extend existing file if present) | Uses injectable `writeOutput`/`writeError` and environment map; no live provider. Needs a temporary data dir supplied through `FarmBenchEnvironment`, not a golden fixture. |
| `applyHarvestCompletion` cover-termination, stone-damage draw and three-posting order | unit (engine) | `tests/unit/engine/crop-completion.test.ts` (new) | Pure state function; fixed seed `'1'`; no harness. |
| `invokeToolCore` guard order including external-labor gate | unit (runner) | `tests/unit/runner/dispatcher-guard-order.test.ts` (extend `tests/unit/runner/dispatcher.test.ts` if its spec allows) | Dispatcher already has injected session factories; no provider needed. |
| `orchestrateSeason` rejects non-positive `maxParallel` / `daysPerAttempt` | unit (season) | `tests/unit/season/orchestration.test.ts` (extend) | Validation happens before any adapter call. |
| Apiary draw-address regression (if function-size split lands) | unit (engine) | extend `tests/unit/engine/bees.test.ts` | Already has `@lat:` at :25; fixed-seed assertions only. |

## Explicitly not proposed

- No new property suite: the gaps are concrete branch/error paths, not generated-input invariants (`tests/property/core` already covers RNG and numeric invariants).
- No integration test: none of the gaps needs a live provider; `tests/integration/providers-live.test.ts` stays opt-in.
- No golden fixture edit: adding a unit test must not change `tests/golden/**`; `scripts/check-golden-updates.ts#validateGoldenUpdate` would require a trailer and changelog note.
- No duplicate of `errorMessage`, `canonicalToolCode`, `uniform` or `runTick` tests — those are already spec-backed (see step 1).
