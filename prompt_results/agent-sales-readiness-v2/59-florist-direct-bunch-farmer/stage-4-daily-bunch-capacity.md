# Stage 4: Daily bunch capacity — The florist-direct-bunch farmer

**Stage verdict: works.** The 2,400-bunch daily cap is enforced with an explicit `CAPACITY_EXCEEDED` before any price or cash effect.

## Intent from the design docs
`lat.md/marketing-channels.md#Marketing channels#Direct channels` specifies daily capacity; the prompt requires an over-capacity rejection, not a silent fill.

## What the current source actually does
- **runtime-probed:** `sell_direct {channel:"florist_direct", crop:"cut_flowers", quantity:5000}` -> `CAPACITY_EXCEEDED`, cash delta 0.
- **runtime-probed:** after a 10-bunch sale, `get_market_channels` reports `soldToday:10`, `remainingCapacity:2390` under `counterKey:"florist_direct:*:bunch"`.
- **source-verified:** `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` is called at `src/farmbench/tools/registry/market-channels.ts:880-884` on the live sale path before pricing.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59.ts`
- Seed: `1`
- Observed ledger delta: cash 0 on over-capacity; remaining 2390 after 10 bunches
- Source symbols inspected: `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, `src/farmbench/tools/registry/market-channels.ts:860-885`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
