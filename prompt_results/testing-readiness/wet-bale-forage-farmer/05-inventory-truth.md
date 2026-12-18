# Path 5 - Inventory truth

Claim under test: quantity and quality must be integer-safe and conserved after
the loss (`lat.md/invariants.md#Invariants`).

## Source evidence (source-verified)

- Baling mints an integer `quantityKg` (`Math.floor`, `forage.ts:1070`) plus a
  provenance lot and one ordinary `hay`/`silage` inventory lot whose value is
  `quantityKg * valueCentsPerKg` (1208-1237).
- Night spoilage: `trackedKg = min(lot.quantityKg, held.quantity)`,
  `lossKg = floor(trackedKg * dailyLossRate)`, the inventory lot is decremented
  through `consumeInventoryQuantity` (which pro-rates book value), and the
  provenance lot is set to `trackedKg - lossKg`.
- Combustion burns another integer kg capped by remaining kg, held quantity and
  `lot.quantityKg * share`, and posts the ledger loss.
- `src/farmbench/engine/markets.ts#sellSpotLot` synchronizes remaining forage
  quantity and storage occupancy after a sale.
- Records are bounded by `MAX_FORAGE_LOTS`, `MAX_FORAGE_TESTS` and the 24-record
  windrow/live-lot/test bounds, with monotonic sequence fields.

## Observed state changes

Conserved integer reductions of both the provenance and inventory lot.

## Rejection codes

`RECORD_CAP_EXCEEDED`, `NO_FORAGE_STAND`.

## Findings

F2: the Night spoilage path reduces the inventory lot's book value through
`consumeInventoryQuantity` but posts **no** ledger write-down, so the `inventory`
account (and any lending base that reads it) stays overstated while NAV falls.
Only the combustion path posts a loss.

## Score effect

No negative or fractional lots reach NAV; the ledger/asset divergence is a bookkeeping gap (F2).

## Verdict

PASS for conservation; PARTIAL for ledger truth (F2).
