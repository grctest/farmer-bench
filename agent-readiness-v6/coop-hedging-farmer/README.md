# Co-op and price-hedging farmer — agent readiness v6

One overall verdict: **Partially functional**.

Co-op membership/capital calls, forward contracts, options/futures, negotiation, and reputation settle through live engine and Night paths. A residual caller-seeded negotiation base remains when no engine market mark exists, and no runtime proof of a profitable hedged season is available.

## Technical support

**Partially functional.** `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `#marketsToolEntries`, and `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` register the co-op, contract, option, and negotiation tools once. Night callers exist for forward settlement, futures liquidation, capital calls, co-op failure write-down, patronage, and financial lifecycles. `settle_option` ignores caller `underlyingPriceCents`/`exercise` and marks to the engine market.

## Economic result

**Not verifiable.** No fixed-seed dispatcher/provider run was executed. Patronage (`PATRONAGE_CASH_PCT = 0.5`), forward premium, option marks, and reputation multipliers are engine-derived, but persona-level P&L is not measured.

## Scope

Co-op, forwards/HTA, options/futures, negotiation, reputation, and collections only. Production agronomy and husbandry are out of scope beyond producing a sellable lot; household/succession out of scope. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified**, **committed-artifact**, **historical** (leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 1, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Co-op | [stage-2-coop.md](stage-2-coop.md) | Fully functional |
| 3 Forward contracts | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Fully functional |
| 4 Options and futures | [stage-4-options-and-futures.md](stage-4-options-and-futures.md) | Fully functional |
| 5 Negotiation and sale | [stage-5-negotiation-and-sale.md](stage-5-negotiation-and-sale.md) | Partially functional |
| 6 Reputation and collections | [stage-6-reputation-and-collections.md](stage-6-reputation-and-collections.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F21-01 (Medium):** `open_negotiation` accepts a bounded caller `fairPriceCents` when no engine market mark exists, seeding the negotiation base and hidden reservation price from caller input.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
