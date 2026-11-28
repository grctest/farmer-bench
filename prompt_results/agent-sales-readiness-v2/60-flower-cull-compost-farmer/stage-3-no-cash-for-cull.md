# Stage 3: No cash for cull — The flower-cull-compost farmer

**Stage verdict: works.** A cull lot cannot settle for cash: the dedicated `flower_cull` sale channel was removed and the live sale path refuses cull explicitly.

## Intent from the design docs
`lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` defines what a zero or absent market quote settles at; the prompt requires that cull never mints cash.

## What the current source actually does
- **runtime-probed:** `sell_direct {channel:"florist_direct", crop:"cut_flowers", lotId:"CULL-1", quantity:10, priceCents:9999}` -> `UNACCEPTED_GRADE`, `cullOutlet:false`, cash delta 0. A forged price is irrelevant because no sale occurs.
- **source-verified:** `src/farmbench/catalog/data/markets/markets.json` no longer contains the prior `flower_cull` channel (removed in commit d65e9624e); `src/farmbench/tools/registry/market-channels.ts:542` rejects `grade === CULL_GRADE` unless `isCullChannel(channel)` is true, and no catalog channel now satisfies that.
- **source-verified:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` would price a cull at `GRADE_DISCOUNTS.cull = 0.65`, but no live dispatcher route offers that grade a buyer, so no phantom cash is posted.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60.ts`
- Seed: `1`
- Observed ledger delta: cash 0; UNACCEPTED_GRADE with named accepted list
- Source symbols inspected: `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/tools/registry/market-channels.ts:536-589`, `src/farmbench/engine/direct-channels.ts#isCullChannel`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
