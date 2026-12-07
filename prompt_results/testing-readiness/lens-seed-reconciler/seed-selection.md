# Seed selection

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `selectLensCounterfactualSeed`, `lensSeedProfitable`, `LENS_COUNTERFACTUAL_SEEDS` are exported (`src/farmbench/runner/scenario-library.ts:822-868`). |
| Reachable | Yes | `runLensCounterfactual`, `runAllLensCounterfactuals` and `collectPartialReferenceEvidence` call it when no seed is supplied (`:899`, `:938`; `src/farmbench/validity/reference-sample.ts:108`). |
| Executed | Not re-probed | Requires running scripted years; runtime not re-probed. |
| Effective | Partial | It selects the first profitable seed, else falls back to seed 3 (`:863-867`), which the artifact marks unprofitable. |
| Observable/recoverable | Yes | Seed is carried on every lens result (`LensCounterfactualResult.seed`). |
| Settled/durable | Yes | Seed is recorded in the committed artifact entry. |
| Repeatable/economical | Yes | Per-seed profitability is memoized in `lensSeedProfitability` (`:849-860`). |

## Trace

- Tool/schema: internal runner helper, not an agent tool.
- Registration/availability: exported module function.
- Handler: loop over `['2','3','1']`; return first seed where `score.profitable && profitCents > 0`; else `'3'`.
- Engine mutation: runs `runScriptedFarmYears` for profitability, then paired lifecycle drivers for the lens.
- Scheduler/Night caller: reference sample / lens harness.
- Persisted state/invariants: result seed is persisted in the artifact.
- Observation/alert: none.
- Ledger/NAV: profitability check uses `score.profitable` and `profitCents`.
- Source symbol: `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed`.
- Evidence class: source-verified.

## Result

The mechanism works as coded, but the docstring "Selects the first published seed whose scripted year actually makes money" (`:862`) is false when no seed is profitable: it returns seed 3 anyway. The current design docs acknowledge this fallback, so the behavior is intentional; the comment and the prompt's "only profitable seeds are graded" assumption are what need reconciliation.
