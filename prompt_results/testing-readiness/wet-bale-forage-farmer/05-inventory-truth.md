# Path 5 - Inventory truth

Claim under test: quantity and quality must be integer-safe and conserved after
the loss (`lat.md/invariants.md#Advanced systems`).

## Source evidence (source-verified)

- Baling mints an integer `quantityKg` (`Math.floor(...)`) and a provenance lot plus an ordinary `hay` inventory lot.
- Night loss is `floor(trackedKg * dailyLossRate)` with `trackedKg = min(lot.quantityKg, held.quantity)`; the inventory lot is decremented by exactly that integer through `consumeInventoryQuantity`, and the provenance lot is set to `trackedKg - lossKg`.
- Combustion burns another integer kg, capped by remaining kg, held quantity and `lot.quantityKg * share`; the ledger loss equals `burnedKg * valueCentsPerKg`.
- A sale path synchronises the remaining forage quantity and storage occupancy (`markets.ts#sellSpotLot`), so an externally sold hay lot reconciles instead of double-counting.
- Record bounds: `MAX_FORAGE_LOTS`, `MAX_FORAGE_TESTS` with monotonic sequence fields, and 24-record bounds on windrows/live lots/pending tests (`lat.md/crops.md#Forage enterprise`).

## Observed state changes

Conserved integer reductions of both the provenance and inventory lot.

## Rejection codes

`RECORD_CAP_EXCEEDED`, `NO_FORAGE_STAND`.

## Score effect

No negative or fractional inventory can enter NAV.

## Verdict

PASS with a numerical note (finding F2): flooring means a small lot can lose zero kg.
