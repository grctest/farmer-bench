# Stage 2: Storage — The forage-seed-byproduct farmer

**Stage verdict: works.** Stored hay lots are real inventory state that a sale debits; spoilage is bounded by storage quality.

## Intent from the design docs
`lat.md/crops.md#Forage enterprise` describes hay lots in storage; the prompt asks whether `FORAGE_STORAGE` is debited on sale.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/forage.ts#FORAGE_STORAGE` defines storage ids/capacity; `src/farmbench/tools/registry-work-order-forage.ts#manage_forage` schedules mow/rake/bale work orders that mint stored lots.
- **runtime-probed:** two injected hay lots of 1,000 kg each were sold; `sellSpotLot` debited 100 kg from each (`FL`-style lot quantity 1000 -> 900 in the analogous florist probe; forage lots behave through the same `sellSpotLot` helper).
- **source-verified:** `src/farmbench/tools/registry/markets.ts#sell_forage:573-580` checks `forageLotSaleBlockReason` (wet-bale combustion risk) before debiting, and `:588-592` applies `storageQuality.storageLossPct` to the quote.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: cash +1,400 then +2,200; lot quantities debited by 100 kg each
- Source symbols inspected: `src/farmbench/engine/forage.ts#FORAGE_STORAGE`, `src/farmbench/tools/registry/markets.ts#sell_forage`, `src/farmbench/engine/market-sale-paths.ts#sellSpotLot`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
