# Step 1 — Locate gaps

Coverage output and source inspection were used together: line coverage says *where* code never runs, and zero-reference greps say *why* (no test asserts the branch's documented outcome). Bun's coverage is line/function-based, so text-code fallbacks sharing a line were verified by reading source and grepping for the exact thrown messages and codes.

## Focused coverage evidence (read-only runs)

| Modules under test | Command (abbreviated) | Result |
|---|---|---|
| `core/rng.ts` | `bun test --coverage tests/unit/core/rng.test.ts tests/unit/core/rng-distributions.test.ts` | 100% funcs, 93.26% lines; uncovered `115,118,140,166-167,299,336-339,395,453,456-469,512-513,525,528,531` |
| `core/rng.ts` via weather | `bun test --coverage tests/unit/engine/calibrated-weather.test.ts` | 61.18% lines; `456-469` now covered (produced by `gammaPrecipMm`), but `115,118,140,166-167,299,336-339,395,453,512-513,525,528,531,534,537,544,550-552` still uncovered |
| `core/errors.ts`, `tools/tool-codes.ts` | `bun test --coverage tests/unit/core/errors.test.ts tests/unit/tools/boundary.test.ts` | `errors.ts` 91.80% lines, uncovered `202-206`; `tool-codes.ts` 99.79% lines (lcov `DA:579,0`) |
| `tools/tool-codes.ts` | lcov over `boundary.test.ts` + `insurance-readiness-fixes.test.ts` | 7/7 functions hit; **line 579 (`HarnessError` branch) never executed** |
| `persistence/persisted-json.ts` | `bun test --coverage tests/unit/persistence/integrity.test.ts tests/unit/zz-todo-v3-contracts.test.ts` | 70% funcs, 64.15% lines; uncovered `135-168,173-182,187-199` |
| `runner/tool-validation.ts` | lcov over `dry-run-safety.test.ts` + `boundary.test.ts` + `schema-handler-parity.test.ts` | 3/3 funcs, 97.37% lines; `DA:56,0` (permissive no-schema path) |
| `tools/registry-types.ts` | `bun test --coverage tests/unit/tools/insurance-readiness-fixes.test.ts` | 57.74% lines; uncovered `136-145,150-157,162-166,190,247-286` |
| `providers/types.ts` | `bun test --coverage tests/unit/providers/provider-paths.test.ts` | 100% lines, 7/7 funcs — but classification is only asserted for 4 outcomes (see below) |

Full raw output is in `code-quality/untested-logic-coverage` validation notes (see [step-6](step-6-validation.md)); no coverage files were written into the repository.

## Zero-reference checks (exact error strings / symbols in `tests/**`)

All of the following returned **0 matching test files**:

```
year index must be a non-negative safe integer      (rng.ts:115)
RNG phase identity parts must not be empty          (rng.ts:118)
RNG input part is too large                         (rng.ts:140)
choice candidate array contains a hole              (rng.ts:299)
Poisson inverse CDF did not converge                (rng.ts:337)
beta samples could not be normalized safely         (rng.ts:395)
gamma rejection sampler exceeded its attempt limit  (rng.ts:513)
seed / stream / phase must not be empty             (rng.ts:525,528,531)
```

Symbol references in tests:

| Symbol | Test files | Status |
|---|---|---|
| `classifyToolError`, `canonicalToolCode`, `requireToolResultCode` | 1 (`tests/unit/tools/boundary.test.ts`) | Narrow branches only |
| `isBoundaryResultCode` | 0 direct | Indirect via `toolStatusForCode` |
| `withFallbackWarnings`, `recordFallbackWarning` | 1 (`tests/unit/zz-todo-v3-contracts.test.ts`) | One inline happy path only |
| `ToolInputError` | 1 | No direct construction assertion |
| `HarnessError` | 0 (only a similarly named helper `assertReplacementOnlyForHarnessError`) | Constructor + classifier branch uncovered |
| `parsePersistedScore`, `parsePersistedToolCalls`, `parsePersistedOutcome`, `decodeJsonArtifact` | 0 direct | Rejections never asserted |
| `classifyProviderError` | 1 (`tests/unit/providers/provider-paths.test.ts`) | 4 of ~13 outcomes only |
| `toolStatusForCode` | 1 (`tests/unit/tools/insurance-readiness-fixes.test.ts`) | `queued`/`partial` outcomes not asserted |

## Located gaps (source-verified)

1. **Typed harness fault path**: `classifyToolError` `error instanceof HarnessError` at `src/farmbench/tools/tool-codes.ts:578-580` (lcov line 579 = 0) and `HarnessError` constructor at `src/farmbench/core/errors.ts:202-206`. The only production throw is `src/farmbench/season/attempt.ts:480`.
2. **Persisted boundary rejections**: `src/farmbench/persistence/persisted-json.ts:135-199` — score reconciliation/safe-integer/outcome checks, tool-call string check, outcome enum narrowing, and invalid-JSON labeling.
3. **Provider taxonomy and retry-after**: `src/farmbench/providers/types.ts:139-210` (status and text branches) and `readRetryAfterMs` at `:105-126`.
4. **RNG coordinate validation and defensive branches**: `src/farmbench/core/rng.ts:114-119`, `:140`, `:165-167`, `:297-301`, `:336-339`, `:394-396`, `:452-454`, `:512-513`, `:524-532`.
5. **Fallback-warning scope semantics**: `src/farmbench/core/fallback-warnings.ts:16-26`; production emitters at `compliance.ts:260`, `crop-operations.ts:608`, `grid-tick.ts:848`; sole scope at `season/attempt.ts:344`.
6. **Tool-code predicates / status mapping**: `src/farmbench/tools/tool-codes.ts:517-543`, `src/farmbench/tools/registry-types.ts:305-323`.

Gaps intentionally **not** claimed after verification: `gamma` shape<1 lift (`rng.ts:455-469`) is covered via `calibrated-weather.test.ts` because both `PRECIPITATION_GAMMA` shapes are 0.65/0.88 (`calibrated-weather.ts:185-188`); `navSnapshot` forced-basis branch (`facade.ts:302-306`) is covered indirectly by `tests/unit/scoring/nav-basis.test.ts:57-69`.
