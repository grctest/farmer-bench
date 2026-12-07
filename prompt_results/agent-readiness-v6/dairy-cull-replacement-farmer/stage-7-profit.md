# Stage 7 - Profit

Can disciplined, overholding, overpaying and gate-blocked turnover be compared through milk, cull receipts, replacement cost, inventory/receivables, cash and NAV?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | NAV, cash and herd value readouts exist |
| Reachable | Pass | reads available |
| Executed | Pass | scoring computes NAV from persisted state |
| Effective | **Not established** | no runtime probe; DC-01 distorts replacement cost |
| Observable/recoverable | Pass | cash/NAV visible |
| Settled/durable | Pass | ledger is double-entry and balanced |
| Repeatable/economical | **Not established** | no 365-day run |

## Trace

- **Tool/schema:** `get_financial_report`, `get_score`, herd status, processor queue.
- **Registration/availability:** finance and observation registries.
- **Handler:** report builders; scoring.
- **Engine mutation:** none on read.
- **Scheduler/Night caller:** `src/farmbench/engine/finance-system.ts#createFinanceSystem` sequences Night finance passes.
- **Persisted state/invariants:** ledger journal, inventory, receivables, herd value.
- **Observation/alert:** `Observation.cashFlow` and payable wall.
- **Ledger/NAV:** `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` rescales herd value by surviving head/health/condition (head ratio capped 1.5x, health/condition 1.2x).
- **Source symbols:** `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`.
- **Evidence class:** source-verified for mechanics; economic outcome **not re-probed**.

## Assessment

The technical accounting path is sound: cull receipts, replacement purchases and milk sales all post through the balanced ledger, and terminal herd NAV moves once through `livestockNavValueCents`. The economic comparison the persona needs (turnover cost vs lost production vs empty-stall time) is **not established** by a source-only audit, and DC-01 means the replacement-cost arm can be bought below its productive value. No profitability claim is made for any seed.
