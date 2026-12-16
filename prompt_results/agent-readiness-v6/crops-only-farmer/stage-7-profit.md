# Stage 7 - Profit

Goal: reconcile a fixed-seed 365-day rotation through seed, fertilizer, fuel, drying, freight, insurance/FSA, receivables, inventory and NAV; repeat a second path.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no crops-only fixed-seed margin. The mixed scripted reference is unprofitable on all three seeds (`docs/reference/scripted-year-baseline.json`) | committed-artifact |
| Observable / recoverable | pass | `get_nav_breakdown`, score breakdown, cash-flow statement | committed-artifact |
| Settled / durable | not verified | invariants exist at Night close; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | a second crop path is plausible (rotation) but unmeasured | - |

## Trace

- Reads: `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`.
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Committed artifact: `docs/reference/scripted-year-baseline.json` (mixed driver).

## Findings

- **CRO-01 (High)** no fixed-seed crops-only margin; persona profitability unproven. See `findings-and-fixes.md`.
