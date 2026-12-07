# Stage 8 - Evidence and settlement

Does a fixed-seed year plus the guard/scoring harnesses show the freeze holding identically, or does one path keep settling?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Dispatcher guard spec | Yes (unit) | `tests/unit/runner/invoke-guards.test.ts` | committed-artifact |
| Terminal-basis spec | Yes (unit) | `tests/unit/scoring/nav-basis.test.ts` | committed-artifact |
| Fixed-seed full-year probe | Not run | runtime not authorized | - |
| Full seasonal freeze | Yes except paid `get_*` | F13-1 | source-verified |

## Per-stage trace

- **Tool/schema**: `get_insolvency_status`, `get_credit_status`, `get_lender_status` are all `phase:'*'` reads and remain callable after termination.
- **Registration/availability**: see F13-2 for the advertised-list mismatch.
- **Handler**: `get_credit_status` (`src/farmbench/tools/registry/finance.ts:1078`) and `get_lender_status` (`:1261`) do not publish a bankruptcy reason; `get_insolvency_status` (`:1502`) does.
- **Engine mutation**: none for these reads.
- **Scheduler/Night caller**: n/a.
- **Persisted state/invariants**: n/a.
- **Observation/alert**: forced-window deadline + `get_insolvency_status`.
- **Ledger/NAV**: the only post-termination ledger mutation found is `get_advice` (F13-1); every settlement tool is blocked and the tick is frozen.
- **Source symbol**: `src/farmbench/tools/registry/finance.ts#get_insolvency_status`.
- **Evidence class**: source-verified; committed-artifact for the two specs.

## What works

The committed harnesses cover the two contract halves: the guard's name sets (`invoke-guards.test.ts`) and the bankruptcy-authoritative basis across score/snapshot/observation/manifest (`nav-basis.test.ts`). The agent can read the reason and the forced-basis liquidation order from `get_insolvency_status`.

## What is broken or missing

- The fixed-seed 365-day dispatcher probe was **not** run (runtime not authorized), so "the freeze holds identically over a whole season" is argued from source, not measured. Recorded as a verification caveat (F13-3).
- The paid `get_*` settlement leak (F13-1).

## Fix

- Add the `get_advice` case to `tests/unit/runner/invoke-guards.test.ts` after F13-1.
- When a provider is authorized, replay a seed-42 year to bankruptcy and batch a `get_advice(source:'...')` call after the triggering call to confirm the observed `BANKRUPT` rejection.
