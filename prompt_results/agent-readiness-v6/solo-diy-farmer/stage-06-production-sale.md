# Stage 6: Production and sale

Following a public path from production to a sellable lot, sale gates, cash/receivable and NAV.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | Crop/livestock production tools plus `sell_product`, `sell_spot`, `process_livestock`. |
| Reachable | Partial | Sale gates (withdrawal, quarantine, welfare, cold chain) apply; not re-traced. |
| Executed | Partial | Production and sale handlers exist; not re-probed. |
| Effective | Partial | Unified sale gate is the documented authority (`engine/livestock-sale-gate.ts#livestockSaleGate`); crop settlement uses `settledLotPriceCents`. |
| Observable | Verified (doc) | Specific refusal codes and recovery tools. |
| Settled | Partial | One-time cash/receivable by design; not measured. |
| Repeatable | Partial | Second cycle depends on inputs and cash. |

## Trace

- Public tool/action: production and sale tools.
- Registration/availability: field-work, livestock, markets groups.
- Handler: sale handlers.
- Engine mutation: inventory reduction, cash/receivable.
- Scheduler/Night caller: Night settlement.
- Persisted state/invariants: inventory, ledger.
- Observation/alert: refusal codes.
- Ledger/NAV: cash/receivable, inventory margin.
- Source symbol: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Evidence class: committed-artifact + source-verified symbols.

## Verdict

Partially functional. The solo farmer can reach the same sale gates as any persona; no sale was executed here.
