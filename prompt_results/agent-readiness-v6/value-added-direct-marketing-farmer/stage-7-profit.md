# Stage 7 — Profit

Verdict: **Not verifiable** from source alone.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Capital, processing and sale tools are single registrations (source-verified) |
| Reachable | Pass | Cash, line capacity and sale prerequisites enforced (source-verified) |
| Executed | Pass | Ledger postings for capital, labour/energy, spoilage and sales (source-verified) |
| Effective | Pass | Engine-controlled finished prices; caller price/grade keys ignored (source-verified) |
| Observable/recoverable | Pass | `get_value_added_status` with expected revenue; alerts (source-verified) |
| Settled/durable | Pass | `assertValueAddedState` live; structures in NAV (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day reconciliation of raw cost, capital, labour/energy, spoilage, channel friction and receivables to NAV; specialty spoilage leak unpriced |

## Trace

`PROCESSING_LINES.salePriceCentsPerKg` is calibrated to recover raw input plus labour/energy for a conforming batch; `finishedGoodPriceCentsPerKg` is the engine price used by the sale handlers. `postLedgerEntry` balances each posting and `scoreFarmRun` includes inventory and structures. Source arithmetic cannot establish that a two-cycle finished-good operation pays back under a fixed seed, and the specialty spoilage gap means a spoiled batch can still realize revenue. No runtime probe was run; no profitability claim is made.
