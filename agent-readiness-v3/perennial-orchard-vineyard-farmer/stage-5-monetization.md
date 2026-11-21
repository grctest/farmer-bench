# Stage 5 — Monetization

## Intended behavior

A bearing orchard block should convert recorded yield into an inventory lot, a sale, and recognized cash/NAV inside the horizon. `lat.md/crops#Orchard and perennial husbandry`: "Established blocks now contribute to NAV and can be harvested into a saleable fruit lot"; `lat.md/events-markets#Markets and prices`: sales settle against inventory lots; `lat.md/tool-catalog#Markets and logistics` covers the sale tools.

## What works now

- `harvestBlock` (`src/farmbench/engine/perennial-blocks.ts:374-431`) mints a graded, value-bearing lot (`id: FRUIT-<fieldId>-<yearIndex>`, `productId: <fruit>`, `quantityLb`, `unit:'lb'`, `valueCents`, `grade`) and sets `saleRedirect:['sell_perennial_fruit']` (`:408-429`). It is exposed as `harvest_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:154-177`).
- **FIXED since v2 (N-01):** a dedicated `sell_perennial_fruit` tool (`:178-196`) calls `sellPerennialFruitLot` (`:438-491`). Because fruit ids have no catalog quote, settlement uses the lot's own quality-adjusted value as the authoritative price (`priceCentsPerUnit = round(lot.valueCents/lot.quantity)`, `:464`) and routes through `sellSpotLot` (`src/farmbench/engine/markets.ts:376-...`), which decrements the lot and posts cash with no caller-supplied mark. Probe (engine-aged apple block): `harvest_perennial_block -> OK` lot `FRUIT-F-001-0` `720,000 lb` `valueCents 32,400,000` `US No. 1` `qualityFactor 0.9`; `sell_perennial_fruit -> OK` `priceCentsPerUnit 45`, `revenueCents 32,400,000`, cash `10,000,000¢ -> 42,400,000¢`. So v2's "fruit lot cannot be sold" is closed.
- The lot's `valueCents` also counts in the NAV `inventory` bucket before sale, and cash after sale, so value is recognized either way.
- Fruit ids are intentionally absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`); the dedicated sale tool is the correct seam, not `sell_spot`/`sell_product`.

## What is broken or missing now

- **The entire monetization seam is unreachable in-season (S-01, Critical).** `harvestBlock` rejects `age < bearingAgeYears` with `NOT_BEARING` (`src/farmbench/engine/perennial-blocks.ts:386-387`), and `yearIndex` stays 0 for all 365 scored days. Probes: day-10 harvest on a real credit-funded block -> `NOT_BEARING`; the only successful harvest/sale probe required an artificially engine-aged block (`establishedYearIndex:-3`). No public tool can age a block within the scored horizon.
- **Zero-quantity lot residue (V3-02, Low).** `sellSpotLot` leaves the depleted lot in `state.inventory` with `quantity:0, valueCents:0` (probe: `FRUIT-F-001-0` persists after a full sale). A repeat `sell_perennial_fruit` correctly returns `NO_SUCH_LOT` (`:456-463`), so there is no double-sale, but depleted lots accumulate.
- `sell_perennial_fruit` is registered in the `field_work` domain (`:182-183`), not `markets`; functionally reachable, but an agent looking only at market tools may miss the advertised `saleRedirect` target. The redirect string in harvest data does name it correctly.

## Exact fixes

1. (Critical, product decision) Resolve the in-season reachability as in stage 4: either accept the deliberate dead end (now disclosed by `get_perennial_profiles.noMonetizationPath`) or add a pre-bearing sale path / shorter bearing age. Do not change the scoring horizon.
2. (Low) In `src/farmbench/engine/markets.ts#sellSpotLot` or `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, drop inventory lots whose quantity reaches 0, matching the treatment of other fully consumed lots, and add a test that a fully sold fruit lot leaves no zero-quantity record.
3. (Info) No fix needed for lot minting, grading, authoritative book-value pricing, or ledger posting; all are implemented and probe-verified.
