# Stage 5 — Monetization

**Current state: the sale seam works; in-season reachability does not (S-01).**

`harvestBlock` mints a graded, value-bearing fruit lot and redirects to `sell_perennial_fruit`; `sellPerennialFruitLot` settles the lot at its authoritative book value through `sellSpotLot` with no catalog quote (N-01 FIXED). A repeat sale returns `NO_SUCH_LOT`, and depleted lots are now **removed** from inventory by `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts:348-374`) — V3-02 FIXED.

**Blocking limit (S-01).** `harvestBlock` rejects `age < bearingAgeYears` with `NOT_BEARING` (`src/farmbench/engine/perennial-blocks.ts:402`), and profiles bear at 3–5 years while `clock.yearIndex` stays 0 within the scored season. The lot→cash loop is therefore unreachable for a normally established block; only an artificially aged block can be harvested. This is disclosed pre-commitment via `noMonetizationPath`. Source-verified, runtime not re-probed.
