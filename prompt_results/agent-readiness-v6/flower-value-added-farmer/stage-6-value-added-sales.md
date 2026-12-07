# Stage 6 — Value-added sales

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `sell_direct` and `sell_product` for `processed_*` lots with `finishedGoodSaleGate`, `finishedGoodPriceCentsPerKg`, `traceabilityComplete`, `finishedGoodSaleBlock`; all outlets reject spoiled or untraceable goods and ignore caller prices.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `sell_product`/`sell_direct` and market-channel entries | source-verified |
| Reachable | Yes | `availableToolsForState` exposes `sell_product` when value-added inventory/lines/batches exist (`src/farmbench/tools/registry.ts:751-769`) | source-verified |
| Executed | Yes | `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:145-251`); specialty and channel paths call the same gate | source-verified |
| Effective | Yes | price from the engine register, not the caller (`markets.ts:159`, `215-230`) | source-verified |
| Observable/recoverable | Partially | gate blocks spoiled/untraceable/withdrawal, but the lot chosen may not be the requested one (FV-01) | source-verified |
| Settled/durable | Yes | `sellSpotLot` posts cash/crop sales; `recordBuyerSale` updates standing | source-verified |
| Repeatable/economical | Yes | engine price ignores caller `grade`/`priceCentsPerKg` (tool echoes them as `ignoredArgs`, `value-added-processing.ts:133-138`) | source-verified |

## Stage trace

- Tool/action: `sell_product`, `sell_direct`, channel tools.
- Handler: `sellFinishedGoodLot` and channel equivalents.
- Engine mutation: inventory reduction, cash increase, buyer standing.
- Scheduler/Night: n/a.
- Persisted state/invariants: ledger cash equals `finance.cashCents` (invariant hub).
- Observation/alert: refusal codes `EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `RESIDUE_REJECTED`, `UNKNOWN_LOT`.
- Ledger/NAV: `postLedgerEntry`; NAV through `scoreFarmRun`.

## Findings

- **FV-01 (Medium):** `sellFinishedGoodLot` locates the lot by `productId` and positive quantity, not by the lot the agent named (`markets.ts:170-175`). With two batches of the same product and different shelf lives, the gate and sale may apply to the wrong lot: a fresh lot can be sold while a spoiled one remains, or a sale can be blocked by an unrelated spoiled lot. `sell_direct`'s lot-id guard (per `lat.md/crop-operations.md`) narrows but does not fix the `sell_product` path.

**Result: partially functional.**
