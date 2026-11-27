# Step 1 — Locate gaps

This document implements prompt §3.1 ("Locate gaps") as read-only analysis. No test was added; gaps are identified from coverage output, zero-reference greps, and source reads against the current tree.

## Method

1. Read design docs first: `README.md`, `CONTRIBUTING.md`, `lat.md/testing.md`, `lat.md/tests/tests.md`, the `lat.md/tests/**` per-suite specs, `lat.md/design-decisions.md`, `lat.md/error-model.md`, plus `lat.md/core-primitives.md`, `lat.md/providers.md`, `lat.md/code-quality-improvements.md`.
2. Ran focused `bun test --coverage` over the suites that own the load-bearing contracts (core, tools boundary, providers, persistence, runner dispatcher, calendar, tick/invariants). Full output is in [validation-evidence.md](validation-evidence.md).
3. Cross-checked every suspicious uncovered line with `grep -rn <symbol> tests --include=*.ts` to avoid claiming a gap that another suite already covers (focused coverage under-reports; e.g. `core/ids.ts` helpers looked uncovered but are covered by `p0-canonical-persistence.test.ts`, `tier0-notice-id.test.ts`, and `w1b-livestock-tool-fixes.test.ts`).
4. Ran read-only `bun -e`/`bun <probe>` probes for candidate branches to capture exact thrown messages/return values.

## Coverage evidence (focused runs, current tree)

| Module | Run | Result | Uncovered lines of interest |
|---|---|---|---|
| `core/errors.ts` | core+tools+providers+persistence | 100% funcs / 100% lines | none — prior HarnessError gap closed |
| `core/fallback-warnings.ts` | same | 100% / 100% | none — prior gap closed |
| `persistence/persisted-json.ts` | same | 100% / 100% | none — prior gap closed |
| `providers/types.ts` | same + providers-only | 100% / 100% | none — taxonomy + injected clock landed |
| `tools/registry-types.ts` | same | 100% / 100% | none — prior arg-reader gap closed |
| `tools/tool-codes.ts` | boundary run | 88.89% / 97.40% | 120–133 (`blockedAlternatives`) |
| `tools/tool-codes.ts` | 6 injury-related suites combined | 80% / 95.55% | **127–132** still uncovered (crew-hired branch) |
| `core/rng.ts` | core run | 100% / 97.68% | 140, 336–339, 395, 512–513 (defensive); prefix cache 166–167 covered only when property suite included |
| `core/rng.ts` | core+property run | 100% / 95.16% | prefix-cache lines covered by `rng-calibration.test.ts:173` |
| `core/money.ts` | money-only run | 100% / 94.31% | **61, 72, 75**, 143, 154–156 |
| `core/canonical.ts` | core run | 100% / 94.78% | **110, 131, 136, 150–152** |
| `core/first.ts` | grep of all tests | no references | whole module effectively untested (local `first` helper in `state-canonical.test.ts` is unrelated) |
| `core/calendar.ts` | 5 calendar suites combined | 100% / 93.96% | **96, 99, 124, 160**, plus defensive 114, 137, 166, 206 |
| `core/numerics.ts` | core run | 100% / 90.48% | 38, 45–47 (finite-overflow guards) |
| `providers/prompt.ts` | providers-only run | 100% / 98.47% | **517–522, 610–611** |
| `engine/tick.ts` | tick/invariants run | 100% / 100% | none |
| `engine/state/invariants.ts` | tick/invariants run | 57.41% / 40.90% | under-reported; 63 test files reference `assertStateInvariants` with explicit reject assertions, so not counted as a gap |

## Zero-reference / source-verified gaps

| Gap | Evidence |
|---|---|
| `core/first.ts#firstOrThrow` throw branch | `grep -rn "firstOrThrow\|\bfirst(" tests` → only a local helper in `tests/property/engine/state-canonical.test.ts:25`. Production caller: `src/farmbench/engine/livestock-detail-tick.ts:437`. Documented in `lat.md/core-primitives.md:35`. |
| `core/money.ts#roundHalfEvenRatio` non-tie branches | `tests/unit/core/money.test.ts:18-21` uses only `5/2, 7/2, -5/2, -7/2` — all exact ties. Lines 72/75 (`<`/`>` half comparisons) never executed. |
| `core/canonical.ts#encode` typed rejections | `tests/unit/core/canonical.test.ts` covers NaN/unsafe-int/undefined/bigint/cycle/reserved-key only; four documented rejections have no assertion. |
| `tools/tool-codes.ts#blockedAlternatives` crew branch | Injury suites assert only the solo branch (`agent-readiness-v2-crew-solo.test.ts:228`, `agent-readiness-wave-h.test.ts:275`, `w3-runner.test.ts:75`); combined coverage leaves 127–132 red. |
| `providers/prompt.ts#buildDayPrompt` late trims | No test constructs an observation with >25 postings or a `yesterday` field while the prompt exceeds `maxPromptChars`. |
| Property seeds | 35 `fc.assert` calls; only one (`rng-calibration.test.ts:182`) passes `{ seed: 1 }`. |
| `core/calendar.ts` boundary rejects | No test asserts `absoluteRunDay(-1,1)`, `absoluteRunDay(0,366)`, `weekdayForRunDay(1,-1)`, or `runDayFromCalendarDate(13,1)` throws. |

## Verified already fixed (light cross-check only)

The prior audit's findings F-01 through F-09 were re-verified against current source and are **fixed**: `boundary.test.ts:100-114` (HarnessError), `persisted-json-boundaries.test.ts` (all parsers), `provider-paths.test.ts:94-232` (taxonomy, retry-after with fixed `nowMs`, token redaction), `provider/types.ts:107,135` (injected clock), `rng-calibration.test.ts:173-183` (cache eviction with `{ seed: 1 }`), `fallback-warnings.test.ts`, `boundary.test.ts:308-348` (predicates + full alias table), `tool-arg-keys.test.ts` + `p0-canonical-persistence.test.ts` (arg readers / non-negative integer).

## Accepted gaps (no test proposed)

Defensive guards that cannot fail at valid inputs remain uncovered and are recorded, not chased: `rng.ts` 140 (>4 GiB frame), 336–339 (Poisson non-convergence), 395 (beta normalization), 512–513 (gamma attempts); `canonical.ts` 114/137/166/206; `money.ts` 143/154–156; `numerics.ts` 38/45–47. These are implementation-fault guards rather than domain behaviors.
