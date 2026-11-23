# Stage 3 — Price helper

The core question is whether `finishedGoodPriceCentsPerKg` is a live engine quote or a published-but-unused helper. It is live: four production callers use it, including both finished-good sale tools, and the value it returns is the price the sale settles from. The prompt's suspected dead/advisory seam does not exist in the audited tree.

## What works

- Definition: `src/farmbench/engine/value-added-processing.ts:133-141` — strips the `processed_` prefix, checks `isProcessingLineId`, and returns `PROCESSING_LINES[kind].salePriceCentsPerKg` (cheese 8,500, butter 9,500, canning 1,200, freezing 1,500, curing 3,000 cents/kg at `:38,51,74,97,121`); returns `undefined` for any other product id. [[lat.md/crop-operations#Value-added processing]]
- Live caller chain 1: `src/farmbench/tools/registry/markets.ts:109` inside `sellFinishedGoodLot` (`:95-151`) → passes the quote to `sellSpotLot` at `:126-136` → cash posted at `src/farmbench/engine/markets.ts:419,445-484`.
- Live caller chain 2: `markets.ts:1048` in `sell_product` (`:1033-1078`) detects finished goods and routes to `sellFinishedGoodLot` at `:1054-1059`.
- Live caller chain 3: `src/farmbench/tools/registry/market-channels.ts:218` in `sell_direct` (`:208-642`) uses the quote as `basePrice` (`:495-501`) and settles through `sellSpotLot` at `:549-559`; caller price marks are listed in `ignoredArgs` (`:339-341,628`).
- Live caller chain 4: `src/farmbench/tools/registry/value-added-processing.ts:83-90` in `get_value_added_status` publishes `salePriceCentsPerKg` and `expectedRevenueCents` to the agent.
- The same register price is used when *minting* the finished lot (`value-added-processing.ts:406-411`), and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-179`) treats a lot's book value/grade as authoritative on other sale paths, so the quote cannot be undercut by a stale caller mark.
- Seed-1 probe: `get_value_added_status` reported `salePriceCentsPerKg: 8500`, `expectedRevenueCents: 93500`; `sell_product` settled at `priceCentsPerKg: 8500` and `revenueCents: 42500` for 5 kg, with cash rising by exactly 42,500c.

## What is broken or missing for an AI agent

- The price source is a hard-coded provisional constant rather than a catalog row (F-02); the agent has no catalog tool to discover or trust it beyond `get_value_added_status`. [[lat.md/catalog-domains#Products, markets, and finance]]
- `sell_direct` applies a channel premium and standing multiplier on top of the engine quote (`market-channels.ts:518-538`), so the cash realised there is `quote × channel terms`, not literally the register number. This is documented channel behaviour ([[lat.md/marketing-channels#Direct channels]]), not a defect, but an agent comparing "published price" to cash on `sell_direct` must account for it. The `sell_product` path used by the persona pays exactly the quote.
- No helper returns a price *band* or date-effective schedule; the quote is a single point value with no market-season coupling (contrast [[lat.md/events-markets#Markets and prices]]), so a finished good's price does not move with the seeded market path.

## How to fix

1. Keep the four live callers; when catalog-backed prices land (F-02), leave `finishedGoodPriceCentsPerKg` as the single engine-facing accessor so all four chains reprice together.
2. Add a regression asserting that every `processed_<kind>` id's status price equals the price used by both `sell_product` and `sell_direct` at settlement, so the accessor cannot silently become advisory again.
3. If date-varying finished-good prices are intended, route the accessor through the market/price regime with a dedicated RNG stream instead of adding caller-supplied overrides.

## Evidence

Source-verified: `src/farmbench/engine/value-added-processing.ts:38,51,74,97,121,133-141,406-411`; `src/farmbench/tools/registry/markets.ts:95-151,1033-1078`; `src/farmbench/tools/registry/market-channels.ts:208-218,495-559,628`; `src/farmbench/tools/registry/value-added-processing.ts:83-90`; `src/farmbench/engine/market-sale-paths.ts:109-179`; `src/farmbench/engine/markets.ts:419,445-484`; `tests/unit/tools/wave-a-value-added.test.ts:141-176,203-229`. `--seed 1` probe: quote 8,500c/kg settled to +42,500c cash on 5 kg. Probe availability caveat: see F-10.
