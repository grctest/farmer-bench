# Findings and fixes

Counts: Critical 0, High 0 open, Medium 0, Low 1.

## F23-A - Low - Night spoilage reduces inventory without posting a ledger loss

- **Evidence (source-verified):** `src/farmbench/engine/forage.ts#advanceForageNight` - ordinary spoilage computes `lossKg` and calls `consumeInventoryQuantity(inventory, held.id, lossKg)` (`:727-729`) with no ledger entry, while the spontaneous-combustion branch on the same lot posts `losses` debit / `inventory` credit (`:762-781`).
- **Impact:** the physical lot and its value fall while the `inventory` ledger account keeps the lost value, so the ledger stops being the inventory authority; any read that trusts the ledger account (borrowing base, balance sheet) overstates the asset. NAV reads lots, so the score itself is not inflated.
- **Exact fix:** in the spoilage branch of `advanceForageNight`, when `lossKg > 0`, post `losses` debit / `inventory` credit for `lossKg x lot.valueCentsPerKg` (mirroring the combustion posting) before/after consuming the quantity.
- **Positive regression:** Hold a lot for one Night with a positive spoilage rate -> inventory quantity falls by `lossKg` and a balanced `losses`/`inventory` entry for the same value is posted once.
- **Negative regression:** No spoilage (loss rate 0 or depleted lot) -> no ledger entry; a combustion Night still posts its own single entry, not two.

## Carried-forward item now verified resolved

- **F23-01 (prior High):** `sell_forage` certification coverage now prefers the lot's persisted `storageQuality.cropId` and echoes a conflicting caller `cropId` in `ignoredArgs` (`src/farmbench/tools/registry/markets.ts:829-852`). Source-verified resolved; the prompt's "still open" note no longer matches current source.
