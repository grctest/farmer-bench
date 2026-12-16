# Stage 8 — Evidence and settlement

Question: does a fixed-seed year plus the guard/scoring harnesses show the freeze holding identically, or does one path keep settling?

## What works

- The named harnesses are committed: `tests/unit/runner/invoke-guards.test.ts` and `tests/unit/scoring/nav-basis.test.ts` (committed-artifact; `lat.md/tests/unit-core.md`/`unit-catalog.md` spec index).
- The terminal settlement posting in `src/farmbench/season/attempt.ts#terminalSettlementPosting` is derived on the forced basis only, so the season record matches the frozen state.

## What is broken or missing

- No runtime probe was executed here: the Bun runtime is not installed in this environment, so the harnesses could not be run. The conclusion is source-verified.

## Evidence

- Committed-artifact: test specifications. Source-verified: shared predicate and guards.
