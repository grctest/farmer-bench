# Verification

## Mode

Source-only audit. No app, dispatcher probe, test suite, check chain or live
model provider was run. No hash was recomputed in this audit; hashes cited are
committed constants from source or artifacts.

## Sources read

Design docs: simulation, architecture, state-model, provenance-integrity,
scoring, season-workflows, validity, validity-evidence, catalog,
catalog-domains, design-decisions, testing, runner-internals, spatial-internals,
spatial-realism, glossary, public-api, api-barrels, error-model, README.

Source:
- `src/farmbench/core/rng.ts` (streams, uniform, phase coordinate, prefix and
  uniform caches)
- `src/farmbench/core/canonical.ts` (full)
- `src/farmbench/engine/state/canonical.ts` (full)
- `src/farmbench/engine/state/model-canonical.ts` (surface per docs)
- `src/farmbench/engine/run-config.ts` (spatial/run config)
- `src/farmbench/engine/state/advanced-systems-state.ts` (RulesetId)
- `src/farmbench/engine/state/invariants-advanced-systems.ts` (run-config checks)
- `src/farmbench/engine/tick.ts` (full)
- `src/farmbench/engine/systems.ts` (names and assembly)
- `src/farmbench/engine/facade.ts#endPhase`
- `src/farmbench/season/manager.ts` (seed planning and commitment)
- `src/farmbench/runner/dispatcher.ts` (idempotency key, batch rollback)
- `src/farmbench/persistence/archive.ts` (root hash)
- `src/farmbench/persistence/run-manifest.ts` (ruleset verification)
- `src/farmbench/validity/metamorphic.ts` (relations, required ids, coverage)
- `src/farmbench/validity/nightly-harness.ts` (counts and blocked semantics)
- `src/farmbench/validity/gates.ts`, `calibration.ts` (surfaces)
- `src/farmbench/engine/verification.ts` (evidence derivation)
- `src/farmbench/version.ts`
- `tests/golden/canary-hashes.ts`, `tests/golden/noop-run.test.ts`
- `docs/reference/scripted-year-baseline.json` (header/attempts)

## What was verified vs not

| Claim | Status |
|---|---|
| Stateless seed-addressed draws, bounded memo caches | Verified in source |
| ~80 isolated RNG stream names | Verified in source |
| Locale-independent canonical JSON with domain prefix | Verified in source |
| Canonical envelope helpers are opt-in, not live | Verified via source/docs |
| Single ruleset, no ruleset flag | Verified in source |
| Prompt's `parseRulesetId`/`STANDARD_SPATIAL`/`REALISM_SPATIAL` | Absent (stale premise) |
| Legacy `standard` stamped states rejected | Verified in source |
| Library API can disable zones/grid | Verified in source |
| 16-slot canonical order, exact-set assertion, order validation | Verified in source |
| Season seed planning/order sensitivity | Verified in source |
| Metamorphic 12/12 required ids | Verified in source |
| Nightly 20,000 minimum only under requireMinimums | Verified in source |
| Golden 24-tick canary pins identity | Verified in source; not executed |
| Two processes produce identical bytes | Not re-probed |
| Published gate results match the nightly evidence | Not re-probed |

## Classification rules

- **Verified:** read end to end in source.
- **Absent:** a repository-wide search returned no match.
- **Not re-probed:** requires execution.

Severity: a silent cross-ruleset or cross-stream divergence would be High; a
legacy-state rejection or a labelled-run comparability escape is Low because it
is bounded and detectable, not silent physics drift.
