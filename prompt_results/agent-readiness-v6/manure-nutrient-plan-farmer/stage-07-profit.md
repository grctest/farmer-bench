# Stage 7: Profit

Whether manure compliance and nutrient return are economically viable, and whether cash, inventory and NAV settle once across a season and year boundary.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Fees, freight, overflow fines, amendment costs and nutrient effects are all posted through `postLedgerEntry`. |
| Reachable | Verified | Every cost path above is reachable from the stages 2–6 tools. |
| Executed | Verified (symbol) | `pay` (`engine/manure-storage.ts:251`), `postLedgerEntry`, `computeNav`. |
| Effective | Not verifiable | No fixed-seed 365-day persona margin. |
| Observable | Verified | `get_mmp_status`, `manage_manure status`, ledger balances. |
| Settled | Verified (symbol) | Each posting is balanced and cash is recomputed from the ledger (`accountBalanceCents`). |
| Repeatable | Not verifiable | A second storage-application-compost cycle is source-plausible but was not run. |

## Trace

- Public tool/action: all of the above plus `get_financial_report`.
- Registration/availability: n/a.
- Handler: manure/compost/haul/filing handlers.
- Engine mutation: ledger, cash, soil, storage.
- Scheduler/Night caller: `createFinanceSystem` (settlement then storage then covenants).
- Persisted state/invariants: ledger, storage mass ledger, MMP plan.
- Observation/alert: notices and alerts.
- Ledger/NAV: filing fees, construction permit fee, annual fee, late penalty, overflow fines, haul freight/revenue, compost amendment and labour; nutrient value arrives via crop yield/NAV.
- Source symbol: `src/farmbench/engine/manure-storage.ts#pay` and `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: source-verified for posting; not verifiable for margin.

## Verdict

**Not verifiable** for economic viability. Technical settlement is single-post and balanced, but no seed-42 run establishes that the manure/nutrient strategy is profitable, and the provisional 1.2c/kg export price against separate freight suggests surplus hauling may be a net cost.
