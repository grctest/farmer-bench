# Stage 5 — Settlement

`buildSettlementTicket` prices the persisted grade and moisture once, and NAV
counts the lot once.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Ticket | `buildSettlementTicket(input)` line-item math | source-verified `src/farmbench/engine/elevator.ts:916-1015` |
| Inputs | quantity, price, shrink, drying, grade discount, dockage, handling, freight | source-verified `elevator.ts:874-900` |
| Net | `max(0, gross + deductions)`; lines sum to net | source-verified `elevator.ts:1004-1014` |
| Reputation | applied once; pre-adjusted price + multiplier throws | source-verified `elevator.ts:951-974` |
| Callers | logistics settlement, community programmes | source-verified `src/farmbench/tools/registry/logistics.ts:866`, `:1942`, `src/farmbench/tools/registry/community.ts:704`, `:1066` |
| Grade/moisture source | `effectiveGrade` and `moisturePct` from lot state at the elevator caller | source-verified `logistics.ts:1668-1694`, `:1709-1739` |
| NAV lot count | inventory sums each lot's `valueCents` once | source-verified `src/farmbench/engine/scoring.ts:565-573` |
| Warehouse receipt | receipt marker on the lot id, counted once in eligible collateral | source-verified `lender.ts:156-189`, `:236-239` |

## Trace

The elevator caller resolves the persisted moisture and the effective grade
(`logistics.ts:1668-1705`), then prices through `settledLotPriceCents` with that
grade (`:1709-1739`) and assembles the ticket (`:1942`). The ticket is pure
arithmetic over the caller's already-derived lines (`elevator.ts:916-1015`), so
it cannot reprice from a caller label on its own. NAV counts the lot's
`valueCents` once (`scoring.ts:565-573`) and the warehouse receipt is keyed per
lot (`lender.ts:156-189`).

## Gates

- Exposed: **pass** (settlement tools provider-visible).
- Executed: **pass** (ticket sums exactly; reputation double-apply throws).
- Effective: **pass at the elevator / spot / direct callers**, **fail at the
  specialty caller** (F1) because the grade handed in is the raw lot grade.
- Settled/durable: **pass** (single lot value; single receipt key).
