# Gate 8 — Valued and refused correctly

Verdict: **Partially verified**.

| Outlet | Consumes persisted truth | Symbol | Evidence |
|---|---|---|---|
| Milk grade | SCC/components | `milkGrade` (`engine/dairy-operations.ts`) | source-verified (symbol) |
| Milk price | SCC discount | `milkSccDiscountFactor`, `milkSettlementMultiplier`, `milkSettlementValueCents` (`dairy-operations.ts`) | source-verified (symbols) |
| Machine resale | condition | `resaleValueAtCondition` (`engine/machinery.ts:488`), `auctionSettlement` | source-verified |

Bypass attempts (alternate processor, feed diversion) were not executed; no laundering is claimed closed without a run.
