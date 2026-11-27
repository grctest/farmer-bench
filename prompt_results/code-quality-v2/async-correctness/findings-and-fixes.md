# Findings and fixes — async correctness

Severity-ranked, proposals only. No repository file was changed.

## F1 — LOW — two `void` calls discard synchronous pure results

**Evidence (source-verified):** `src/farmbench/engine/livestock-cohorts.ts:1019-1020`:
```
void missedMilkingFactor(Math.min(3, missedSessions));
void mastitisSccUplift(cow.scc ?? 100, 0);
```
Both functions are synchronous (`dairy-operations.ts:77` and `:518` return numbers), so these are not floating promises and `bun run floating-promises` EXIT=0 is correct. `mastitisSccUplift` is used with its result at `livestock-cohorts.ts:1079`, confirming it is a pure calculator. The two calls have no side effects and compute values that are thrown away.

**Exact fix:** delete lines 1019-1020 of `src/farmbench/engine/livestock-cohorts.ts`. If the intent was to apply missed-milking or SCC penalties to `milkLbDay`/`scc`, instead thread the returned factors into the `deriveMilkComponents`/`scc` computation at `:1012-1024` and add a focused unit test in `tests/unit/engine/livestock-dairy-depth.test.ts`. Do not change any calibrated coefficient while doing so.

## F2 — MEDIUM — inline `unknown`-to-string conversions on provider evidence paths

**Evidence (source-verified):** `src/farmbench/providers/session.ts:639` records a telemetry failure via `error instanceof Error ? error.message : String(error)`; `:848` uses `error instanceof Error ? error.message : 'INVALID_BATCH'` for a caught `invokeBatch` exception and emits `failureClass: 'agent_failure'`; `:401,442,452,695,713` repeat the inline ternary. `src/farmbench/core/errors.ts:172-180` defines `errorMessage` as the audited extractor, and `lat.md/error-model.md:53` says call sites never cast a caught value to `Error`.

**Exact fix:** import `errorMessage` from `../core/errors.ts` in `src/farmbench/providers/session.ts` and replace the six inline conversions, including `:848` (use `errorMessage(error)` rather than the hard-coded `'INVALID_BATCH'` fallback string, preserving the `notify` shape). Keep the best-effort telemetry semantics at `:641` and the existing failure-class values; this is a message-normalization change only. Add a regression assertion in `tests/unit/providers/session-day-loop.test.ts` that a non-`Error` telemetry throw produces a non-empty `telemetryErrors` entry.

## F3 — LOW — scoped timing abstraction exists but is not universally used

**Evidence (source-verified):** `session.ts:603` uses an injectable `options.telemetry?.now`, and `providers/types.ts:107,135` accept `nowMs`, but `openrouter.ts:100,152` and `ollama.ts:71,126` call `Date.now()` directly for latency. No wall-clock value reaches state or a canonical hash (step 5), so this is not a determinism defect.

**Exact fix:** none required. If latency telemetry must become host-independent in a future audit, inject the clock into the adapter constructors rather than rounding or clamping `Date.now()` after the fact.

## F4 — MEDIUM — aggregate gate red

**Evidence (runtime-probed):** `bun run check` EXIT=1 at `file-size` (stale baselines `scripts/file-size-baseline.json:301-302`), `bun run cycles` EXIT=1. `lat.md/code-quality-improvements.md:33` says all gates green.

**Exact fix:** refresh the baselines and repair the cycle (architecture audit F1/F2), then re-run `bun run check`. Do not relax the floating-promise gate or add `void` suppressions to silence warnings.
