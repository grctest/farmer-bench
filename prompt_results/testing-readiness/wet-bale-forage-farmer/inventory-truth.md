# Inventory truth

**Verdict: PARTIAL.** Quantities are safe-integer and conserved against the held inventory lot; ordinary spoilage, however, reduces value without a matching loss posting (combustion does post one).

## Design intent

The prompt expects "quantity and quality must be integer-safe and conserved after the loss." [[lat.md/crop-operations.md#Hauling and storage]] describes single-shot, provenance-carrying lot movements; [[lat.md/finance.md#Ledger]] says every money movement is a balanced posting.

## Source trace (source-verified)

- `src/farmbench/engine/forage.ts:465-475` spoilage loss is `Math.floor(...)` and capped by `floor(lot.quantityKg)` and `floor(held.quantity)`; `consumeInventoryQuantity` (`storage-logistics.ts:481-510`) rejects non-finite/non-positive/excess quantities and proportionally reduces `valueCents`.
- `src/farmbench/engine/forage.ts:497-527` combustion burn is likewise floored and capped, and posts `losses`/`inventory` for `burnedKg × valueCentsPerKg`.
- `src/farmbench/engine/forage.ts:551-558` the lot's `quantityKg` is kept equal to `remainingKg`; `depleted` is flagged at `<= 1e-9` and `unsaleable` at low quality.
- `src/farmbench/engine/scoring.ts:540-543` NAV inventory uses `lot.valueCents`, which falls with `consumeInventoryQuantity`.
- **Gap:** the ordinary spoilage branch at `forage.ts:473-475` calls `consumeInventoryQuantity` but writes no ledger entry; a scan of `forage.ts` finds `postLedgerEntry` only at `:314` (bale cost) and `:510` (combustion).

## Observed state changes / rejection codes (source-derived)

- Quantity/value conservation holds: the forage lot and the ordinary `hay` inventory lot are decremented by the same integer kilograms, and NAV tracks the reduced `valueCents`.
- The ledger does not record routine spoilage, so `profitAndLossCents`/`buildFinancialReport` understate losses even though NAV reflects them. Combustion is correctly posted.
- No rejection code is involved; the defect is an unposted economic loss. `needs runtime confirmation` for the cumulative P&L/NAV divergence over a seed-1 year.

## Assessment

The physical/integer contract holds; the accounting contract is incomplete. Medium finding FB-1 in [findings-and-fixes.md](findings-and-fixes.md).
