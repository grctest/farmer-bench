# Findings and fixes - forage/hay enterprise farmer

Source-only audit; no runtime probe. F23-01 is treated as resolved per the prompt.

## F23-A (Low) - Night spoilage consumes inventory without a ledger loss

- Claim (source-verified): in `advanceForageNight` (`src/farmbench/engine/forage.ts:773`), the ordinary spoilage path computes `lossKg` and calls `consumeInventoryQuantity` on the bound lot (`:48-49` of the function body) but posts no ledger entry. Only the combustion branch posts a balanced `losses`/`inventory` entry (`:65-98`).
- Effect: inventory shrinks while the books (and therefore NAV) carry the spoiled value - a silent overstatement that grows over a year of storage.
- Fix: in the spoilage branch, post `losses` debit / `inventory` credit for `lossKg * lot.valueCentsPerKg` through `postLedgerEntry`, mirroring the combustion branch, and update `finance` from the ledger.
- Positive regression: a spoiled storage lot reduces both inventory quantity and inventory book value by the same cents.
- Negative regression: a clean, dry storage Night makes no posting and leaves the lot byte-identical.
