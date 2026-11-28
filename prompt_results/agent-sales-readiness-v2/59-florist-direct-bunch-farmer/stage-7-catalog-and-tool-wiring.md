# Stage 7: Catalog and tool wiring — The florist-direct-bunch farmer

**Stage verdict: works.** The florist channel, bunch unit and accepted flower grades are all present in current catalog data and routed by `marketChannelsToolEntries`; the prompt absence premise is stale.

## Intent from the design docs
`lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` describes channel records and `crop_ids`; `lat.md/flowers.md#Ornamental flower enterprise#Markets and settlement` describes the flower sale path.

## What the current source actually does
- **runtime-probed:** `src/farmbench/catalog/data/markets/markets.json` contains `florist_direct` with a `bunch` capacity unit and `florist_a/b/c` grades; the dispatcher exposes `sell_direct` and `get_market_channels`.
- **source-verified:** `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` registers `sell_direct` (:335); `src/farmbench/engine/grade-discounts.ts:61-64` has florist grades plus `cull`, and `src/farmbench/engine/flower-quality.ts:53-65` stamps grades from vase life.
- **runtime-probed:** a sale through the channel settled real cash and debited 10 bunches from the lot (100 -> 90), so the wiring is live rather than a label.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59b.ts`
- Seed: `1`
- Observed ledger delta: cash +400; lot 100 -> 90 bunches; channel routed
- Source symbols inspected: `src/farmbench/catalog/data/markets/markets.json#florist_direct`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
