# Findings and fixes - forage, seed and byproduct

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F58-1 - No seed revenue path (and no disclosure of it)
- `src/farmbench/engine/input-market.ts#isSeedProductId` (`:517-523`) and `#mintOrderedSeedLot` (`:539`) treat seed as a purchase that mints lots.
- The only seed-shaped outlet, `src/farmbench/tools/registry/inputs.ts#relicense_seed` (`:516-604`), charges a fine and sets `traitLicensed` via `input-market.ts#relicenseSeedLot` (`:529-531`); it never sells seed.
- Fix: add a seed-lot sale (catalog seed price, consumption gates) or state in the input tool description that seed cannot be sold.

## Low

### F58-2 - "Byproduct" is the generic sale path
- `profit-opportunities.ts:366-368` names the lever `sell_forage_byproduct` but routes to `sell_forage`; livestock byproducts use the ordinary `sellLivestockProduct` branch (`registry-livestock.ts:464-500`) and bulk lots use `sell_bulk_lot`.
- Fix: rename the lever or add a real byproduct channel.

### F58-3 - Needless cast when reading the RFV stamp
- `src/farmbench/tools/registry/markets.ts:792` casts the lot to `{ testedRfv?: number }`, although `src/farmbench/engine/state/storage-state.ts:178` declares `testedRfv` on `InventoryLotState`.
- Fix: read `lot.testedRfv` directly.

## Passing checks (no finding)

- `sell_forage` is registered, reachable and settles through `sellSpotLot` (`markets.ts:687-897`).
- Tested RFV changes the settled price band (`markets.ts:792-813`; `forage.ts:900-940`).
- Stored forage lots are real state debited on sale; `FORAGE_STORAGE` has live spoilage/capacity callers (`forage.ts:140`, `:797`, `:1032`).
- Caller price/grade/crop keys ignored and echoed (`markets.ts:886-893`).
- Lot hold, lien, contract-review and wet-bale gates run before cash (`markets.ts:739-785`).
