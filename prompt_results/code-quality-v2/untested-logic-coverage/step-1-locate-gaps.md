# Step 1 — Locate gaps

Coverage output could not be produced (`bun` missing), so gaps were located by searching all 741 `tests/**/*.test.ts` files for direct references to the source symbols and by reading the implementation branches. All results are **source-verified static findings**, not runtime coverage probes.

## Already covered — do not duplicate

| Symbol | Existing evidence |
|---|---|
| `core/errors.ts#errorMessage` | `tests/unit/core/errors.test.ts:83-88` asserts non-`Error` values (`'plain'`, `null`, `undefined`, `42`); `// @lat:` at :18/:60 with spec leaves in `lat.md/tests/unit-core.md:21,31`. |
| `tools/tool-codes.ts#canonicalToolCode` | `tests/unit/tools/boundary.test.ts:154-156,325-355` covers aliases and canonical identity; `// @lat:` at :52/:160/:260/:289/:325; spec leaves in `lat.md/tests/unit-tools.md:17,29,33,41`. |
| `core/rng.ts#uniform` | `tests/unit/core/rng.test.ts:13-46,77-95` covers seed/stream/day/phase/index addressing, invalid input and cross-process determinism; property suite `tests/property/core/rng-calibration.test.ts` and `tests/unit/rng-isolation.test.ts`. |
| `engine/tick.ts#runTick`, `#assertSameSystemSet` | `tests/unit/engine/tick-completeness.test.ts:20-88` covers missing/extra/duplicate systems and validation flag; `// @lat:` at :20. |

## Confirmed gaps

| Gap | Source evidence | Why it matters |
|---|---|---|
| `cli/commands/run.ts#persistScoredRun` | No file in `tests/` references the symbol; function at :76-140 writes snapshot, terminal commit, score, run manifest and archive, and swallows storage errors into a `warn` log at :316-321 | A silent persistence failure changes what an operator can verify but leaves the CLI exit code at 0. |
| `engine/crop-completion.ts#applyHarvestCompletion` | No file in `tests/` references the symbol; 1,193-line function at :1438 with cover-termination branch, `stones.damage` draw at :2448 and three ledger postings at :2462/:2494/:2515 | Largest function in the tree; a branch regression would only surface in a golden hash. |
| `runner/dispatcher.ts#invokeToolCore` | No direct symbol reference; 663-line guard body at :915 with round budget, JSON/arg-size limits, unknown-tool 3-strike lock, external-labor gate and dry-run handling | Guard order is part of the agent contract; a reorder can change result codes or round charges. |
| `season/orchestration.ts#orchestrateSeason` | Exists at :177; suites cover season flows broadly but no direct symbol-level guard test was found for `maxParallel` / `daysPerAttempt` validation (:178-186) | Input validation is cheap to pin at unit level. |

## Suite shape (source-verified)

741 test files across `tests/unit`, `tests/unit/{catalog,cli,core,engine,entity-readiness,persistence,providers,runner,scoring,scripts,season,tools,validity}`, `tests/property/{core,engine}`, `tests/integration`, `tests/golden`. Spec index: `lat.md/tests/tests.md:5-20` lists 16 suite families; 15 leaf-bearing spec files carry `require-code-mention: true`.
