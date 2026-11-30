# Stage 2 — Delivery pricing (`diesel`)

`fuelBulkDiscountRate` applies 2%/5% tiers to delivered litres and `fuelDeliveryCostCents` adds the delivery fee before discount; the optional per-litre price parameter has no floor validation inside the helper, though all public callers derive it from the catalog quote.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Tiers | `FUEL_BULK_DISCOUNT_TIERS`: 1000 L -> 5%, 500 L -> 2% (fuel-pricing.ts:4-7) | source-verified | present |
| Discount helper | `fuelBulkDiscountRate` (:15-23), rejects negative/non-finite litres | source-verified | present |
| Delivery cost | `fuelDeliveryCostCents` (:31-43): `(litres × (price + 15¢)) − discount` | source-verified | present |
| Volume-only basis | public paths pass delivered litres (machinery-logistics.ts:683,910,1011) | source-verified | present |
| Price floor inside helper | optional `dieselCentsPerL` has only a `>= 0` guard (:38-40) | source-verified | gap (F-01) |
| Effective floor | default 120+15 = 135¢/L, 5% discount -> 128.25¢/L > 120 | source-verified | present |

## Complete trace

- **Public tool/action:** `refuel` with `litres`, yard delivery scheduling.
- **Registration/availability:** shared registry chain; `orderYardFuel`/`scheduleFuelDelivery` (machinery-logistics.ts:970,888).
- **Handler:** price from `dieselQuoteCentsPerL`; `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` for yard shortfall (:683).
- **Engine mutation:** prepaid expense posted once; scheduled delivery with unique id and lot id (:912-955).
- **Scheduler/Night caller:** `deliverDueFuel` adds the lot once (:909 dedupe).
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** quote and discount disclosed in delivery data.
- **Ledger/NAV:** prepaid debit at order, inventory debit at delivery; `postLedgerEntry` (ledger.ts:141).

## Related findings

F-01 (helper price floor).

## Resolved / now-fixed

Bulk tiers apply only to delivered volume; no caller price enters through public tools; confirmed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `fuel-pricing.ts`, `machinery-system.ts`, `machinery.ts`, `scoring.ts`, `supply-shocks.ts`, `machinery-logistics.ts`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
