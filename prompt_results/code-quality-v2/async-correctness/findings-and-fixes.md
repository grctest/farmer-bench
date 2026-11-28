# Findings and fixes — async correctness (current source)

Severity-ranked proposals only. No repository file was changed. Resolved items are listed at the end.

## S3 — MEDIUM — aggregate and test gates are red, so async claims are not machine-enforced end to end

**Evidence (runtime-probed):** `bun run floating-promises` EXIT=0 and `bun run types` EXIT=0, but `bun run check` EXIT=1 at `file-size`, `bun run cycles` EXIT=1, and `bun test` timed out at 900 s with 23 failures. `lat.md/code-quality-improvements.md:33` now records the red gates honestly.

**Exact fix:** resolve the size ratchets and source regressions owned by the architecture/validation audits, then re-run the full chain. Do not relax the floating-promise gate or add `void` suppressions to reach green.

## S2 — MEDIUM — inline `unknown`-to-string conversions on provider evidence paths

**Evidence (source-verified):** `src/farmbench/providers/session.ts:284,401,442,452,639,695,713` use `error instanceof Error ? error.message : String(error)`, and `:848` uses `error instanceof Error ? error.message : 'INVALID_BATCH'` for a caught `invokeBatch` exception while emitting `failureClass: 'agent_failure'`. `src/farmbench/core/errors.ts:178` defines `errorMessage` as the audited extractor; `lat.md/error-model.md:53` says call sites never cast a caught value to `Error`. `bun test tests/unit/providers/session-day-loop.test.ts` (5 pass) does not cover a non-`Error` telemetry throw.

**Exact fix:** import `errorMessage` from `../core/errors.ts` in `providers/session.ts` and replace the eight conversions, including `:848` (`errorMessage(error)` rather than the hard-coded fallback, keeping the `notify` shape). Preserve best-effort telemetry semantics and failure-class values; add a regression assertion that a non-`Error` telemetry throw yields a non-empty `telemetryErrors` entry. This is message normalization only.

## S1 — LOW — two `void` calls discard synchronous pure results

**Evidence (source-verified):** `src/farmbench/engine/livestock-cohorts.ts:1019-1020`:
```
void missedMilkingFactor(Math.min(3, missedSessions));
void mastitisSccUplift(cow.scc ?? 100, 0);
```
Both helpers are synchronous number calculators; `mastitisSccUplift` is used with its result at `:1079`, confirming it is pure. These are not floating promises — `bun run floating-promises` EXIT=0 is correct.

**Exact fix:** delete lines 1019-1020. If the intent was to apply missed-milking or SCC penalties, thread the returned factors into the `deriveMilkComponents`/`scc` computation at `:1012-1024` and add a focused unit test in `tests/unit/engine/livestock-dairy-depth.test.ts`. Do not change a calibrated coefficient.

## Resolved since the previous audit

- **LOW — scoped timing abstraction not universally used:** **resolved as a non-defect**. `openrouter.ts`/`ollama.ts` call `Date.now()` for latency telemetry only; no wall-clock value reaches state or a canonical hash. No change required.
- **Floating promises:** gate is green; no promise is discarded. The two `void` calls are synchronous dead calculations, now classified as S1 rather than an async defect.
- **Docs claim all gates green:** **resolved** — `lat.md/code-quality-improvements.md:33` records the red gates.
