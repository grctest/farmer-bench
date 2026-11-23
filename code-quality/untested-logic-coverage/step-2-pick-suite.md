# Step 2 — Pick the suite

`lat.md/testing.md` assigns one contract per suite: unit for pure logic and boundaries, property for generated inputs, integration for opt-in live providers, golden for whole-run hashes. No new live-provider test is proposed: the spec forbids invoking a provider without operator authorization, and `lat.md/tests/integration.md` marks those tests opt-in. Golden fixtures are explicitly out of scope (`tests/golden/**` must not change as a side effect).

| Gap (from [step 1](step-1-locate-gaps.md)) | Proposed suite | Target file | Why this suite |
|---|---|---|---|
| `HarnessError` classification branch | unit — tools | `tests/unit/tools/boundary.test.ts` (extend `exception classification`) | Pure classifier; belongs beside existing domain/TypeError cases. |
| Persisted score/tool-call/outcome rejections | unit — persistence | new `tests/unit/persistence/persisted-json-boundaries.test.ts` | Pure structural parsers; no filesystem or DB required. |
| Provider taxonomy + retry-after | unit — providers | `tests/unit/providers/provider-paths.test.ts` (new describe) | Adapter-free classification of synthetic error shapes. |
| RNG coordinate validation, `choice` hole, `gamma` scale=0 | unit — core | `tests/unit/core/rng.test.ts`, `tests/unit/core/rng-distributions.test.ts` | Deterministic error assertions on pure functions. |
| Bounded prefix-cache eviction | property — core | `tests/property/core/rng-calibration.test.ts` (new describe) | Generated (>1024) seed/stream coordinates with `{ seed: 1 }`. |
| Fallback-warning scope semantics | unit — core | new `tests/unit/core/fallback-warnings.test.ts` | Tests `AsyncLocalStorage` scoping with synchronous and async callbacks. |
| Tool-code predicates / `QUEUED`/`PARTIAL_FILL` status | unit — tools | `tests/unit/tools/boundary.test.ts`, `tests/unit/tools/insurance-readiness-fixes.test.ts` | Closed taxonomy table checks. |

## Spec-surface consequences

Every file under `lat.md/tests/**` carries `lat: require-code-mention: true` (`lat.md/tests/tests.md`). Therefore:

- Tests added to an **existing** top-level `describe` inherit its existing `// @lat:` backlink; the matching spec's "Covers … with N tests" sentence must be updated for accuracy (for example `unit-tools#…#exception classification` currently says 4 tests).
- A **new** test file or new top-level `describe` needs its own `// @lat:` comment adjacent to that describe **and** a new leaf spec section in the matching `lat.md/tests/<suite>.md` with a ≤250-character leading paragraph. Exact proposed spec text is in [`findings-and-fixes.md`](findings-and-fixes.md).
- Adding no backlink is not an option: `lat.md/testing.md` states `lat check` fails on unreferenced specs or dangling code references.

Integration and golden suites stay unchanged. No live model provider is invoked.
