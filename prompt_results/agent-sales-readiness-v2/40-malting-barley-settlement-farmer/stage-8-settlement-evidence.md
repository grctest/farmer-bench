# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| In-spec premium posts cash | `markets-specialty.ts:1537-1577` -> `postSpecialtySettlement` | source-verified |
| Out-of-spec discount posts cash | `market-sale-paths.ts:713-714` used at `markets-specialty.ts:1520-1524` | source-verified |
| Caller price cannot mint | ignored args (`markets-specialty.ts:1506-1519`) + `settledLotPriceCents` | source-verified |
| Spec from persisted state | `markets-specialty.ts:1450-1475` | source-verified |
| Contract required | **no** - caller flag can select the branch (F40-01) | source-verified |
| Buyer-standing effect | malting settlement does not update buyer standing (no call in the branch) | source-verified |
| 365-day realized outcome | not executed | not re-probed |

## Trace

The malting branch consumes the lot, posts the computed settlement and returns the price breakdown. There is no second posting and no caller-controlled price. The premium/discount is real cash against real inventory, so the mechanic is not cosmetic. The evidence for *entitlement* to the premium is weak only because the contract is not required.

## Result

Partial. Real settlement, real spec-driven price, but caller-selected malting branch (F40-01) and duplicated quality authorities (F40-02). No fixed-seed run was executed.
