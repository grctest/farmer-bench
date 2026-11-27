# Stage 4 — Published price

Intent: `finishedGoodPriceCentsPerKg` must have live callers and set the price the finished-good sale settles from (`lat.md/enterprise-economics#Chains and sale paths`, `lat.md/catalog-domains`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified caller chain below; no runtime dispatcher result claimed.

**Source symbols inspected:** `finishedGoodPriceCentsPerKg` (`engine/value-added-processing.ts:195-203`), `isProcessingLineId` (`:361`), `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`), `sellFinishedGoodLot` (`tools/registry/markets.ts:111-211`), `finishedPrice` (`tools/registry/market-channels.ts:384`, `:660`).

- Definition: product id must start `processed_`; the suffix must be a published line id; otherwise `undefined` (`:198-202`). `processed_bouquet` → 4,200c/kg, `processed_wreath` → 3,600c/kg, `processed_dried_flowers` → 5,800c/kg.
- Four production call sites: `tools/registry/markets.ts:125` (authors the sale quote), `tools/registry/markets.ts:669` (route selection in `sell_product`), `tools/registry/market-channels.ts:384` (channel finished-price branch), `tools/registry/value-added-processing.ts:109` (read-only status readout).
- In `sellFinishedGoodLot`, the only price passed to `sellSpotLot` is `priceCentsPerKg = finishedGoodPriceCentsPerKg(product)` (`:125`, `:181-191`); there is no caller price parameter in the helper signature.
- In `sell_direct`, `finishedPrice` becomes `rawBasePrice` (`market-channels.ts:886-894`) and feeds `directSalePriceCents` and `settledLotPriceCents` (`:928-944`). Both outlets therefore read the engine register.
- Caveat: the register is provisional code data with no catalog row and no calibration band (F-02). It is live, but its magnitude is not catalog-authoritative.

**Verdict:** `works` — live callers exist and engine price is authoritative; `advisory-only` with respect to catalog provenance.

**Findings:** F-02 (price magnitude), F-06 (no `processed_*` catalog product).
