# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed `--seed 1` year plus the ledger suites show balance and immutability holding in cash and state, or is the guarantee cosmetic?

## Intended contract (docs)

`lat.md/scoring#NAV and outcomes` (lines 7–11) says NAV is the single source of truth and bankruptcy forces the liquidation basis. `lat.md/finance.md#Ledger` (line 11) derives P&L, balance sheet, and cash flow from the same postings. `lat.md/persistence-formats#Snapshot storage module` (lines 43–47) says ledger rows are append-only past a watermark and post-commit edits are rejected. `lat.md/runner-scripts#Scripted farm driver` (lines 7–11) points to the committed 365-day reference result.

## Observed 365-day evidence (`--seed 1`, public dispatcher)

| Signal | Observed |
|---|---|
| Phase calls | 1460 advancing steps (`end_phase:OK` ×1095, `end_day:OK` ×365) |
| Final clock | `yearIndex 1, day 1, phase morning, ticks 1460` |
| Ledger postings | 393 |
| `assertLedgerBalanced` | passes on the final ledger |
| `balanceSheetCents.balanced` | true |
| Ledger cash vs finance cash | `8,240,845` = `8,240,845` |
| Year-end P&L | −1,760,139 cents (never closed) |
| Close-like postings | 0 |
| Final observation trial-balance / closed-period mentions | false / false |
| Ledger state keys | `["accounts","postings"]` (no seal) |

The no-op CLI year independently completed 1460 steps with `finalHash: 284b22173a04…` and `navCents: 24825861`. The ledger unit and property suites passed 6/6 with 932 assertions. Smoke plumbing passed. Per-posting balance and cash/state reconciliation therefore **hold in cash and state** across the season; the immutability half of the lens does not exist.

## What works

- Real settlement: finance-night passes and tool handlers post to the same journal, and the invariant hub keeps ledger cash equal to `finance.cashCents` on every validated tick (`src/farmbench/engine/state/invariants.ts:696-709`).
- Statements are live and consistent: `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport:252-257` and `#buildCashFlowReport:267-274` delegate to `balanceSheetCents`/`cashFlowCents`, which have live callers in `financial-report.ts` and `src/farmbench/validity/methodology.ts:5,43`.
- Persistence detects **edits to an existing posting id** (`src/farmbench/persistence/snapshot-storage.ts:169-176`), so a committed posting cannot be rewritten without detection.

## What is broken or missing for an AI agent

- The cash evidence proves *balance*, not *period immutability*: zero close postings and a non-zero year-end P&L show `closePeriod` never ran, and no seal exists to mutate (stages 5/7).
- A backdated but balanced posting is appended and persisted with a fresh id (stage 7), so the append-only watermark does not substitute for a period guard.
- `parsePersistedState` accepts an unbalanced ledger (`parsePersistedStateThrewOnUnbalancedLedger: false`), so replay evidence can load a state that the tick invariant would reject.
- The scripted reference driver — the artifact intended to make finance evidence reproducible — aborts at seed 1: `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `Canonical JSON does not allow values of type undefined` (twice, distinct data dirs). This blocks regeneration of the finance baseline; the no-op driver still completes.
- Across 408 tools there is no ledger-status, trial-balance, or close-period observation, so an agent cannot distinguish "balanced and open" from "balanced and sealed."

## Fix

1. Implement the closed-period state, guard, night close, and observation/tool surface from stages 5–7 and [F1–F3](findings-and-fixes.md).
2. Add `assertLedgerBalanced`/`assertStateInvariants` to the persisted-read boundary ([F4](findings-and-fixes.md)).
3. Diagnose the `undefined` value in the scripted driver's canonical serialization (start at `src/farmbench/runner/scripted.ts#runScriptedFarmYear:798`) and restore the `--seed 1` reference path before claiming reproducible finance evidence ([F5](findings-and-fixes.md)).
4. Add a seed-1 readiness assertion that the season produced exactly one close posting, zero P&L after close, and a `PERIOD_CLOSED` rejection for a backdated posting.

## Evidence citations

`src/farmbench/engine/state/invariants.ts#assertLedger:696-709`; `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport:252-257`, `#buildCashFlowReport:267-274`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198`; `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-98`; `src/farmbench/runner/scripted.ts#runScriptedFarmYear:798`; `--seed 1` probe fields `season`, `persistedReadProbe`; CLI `run --seed 1` and `run --seed 1 --driver scripted_farm_year` outputs in [README.md](README.md).
