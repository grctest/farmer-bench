# Stage 03 — Pricing and settlement math

Verify integer-cent settlement from persisted state with losses past margin booked to `accounts_payable`. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Settlement | market-system.ts:918-960 `futuresSettlementEntries` pays `max(0, margin+P&L)`, credits unpaid loss to `accounts_payable` | source-verified | exact |
| Mark | markets.ts:613,653 engine carry/convergence from published constants | source-verified | state-derived |
| Readout defect | quotes.ts:622-624 publishes `round(notional*0.06)`; Night uses standing-widened floor | source-verified | FUT-01 |

## End-to-end trace

- **Exposed**: close/settle tools and read tool
- **Reachable**: requires open position
- **Executed**: settlement entries posted on close/expiry
- **Effective**: cash, margin, marketing and accounts_payable change from state truth
- **Observable**: readout understates the call threshold (FUT-01)
- **Settled / durable**: ledger balanced once
- **Repeatable**: second close rejected

## Verdict

Partially functional. Finding: FUT-01 (Medium, open).
