# Stage 6 - Standing feedback

- Status: **works**, with a Low evidence gap.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `direct-channels.ts#directDeliveryOutcome` (162), `#directStandingDelta` (142), `#clampStanding` (203), `market-channels.ts` standing writes (`:940-944`, `:1092-1120`, `:1307-1335`), `src/farmbench/engine/buyer-standing.ts:166`, `recordBuyerSale`.

## What works

- `directDeliveryOutcome` derives lateness from persisted state: a `delivery_miss:<channelId>` marker or a past-due `delivery` scheduled item. Caller flags are not read.
- `directStandingDelta` gives +2 on time, -2 late, -8 unfulfilled, and the result is clamped 0..100 and persisted to `marketSalePaths.counterpartyStanding[channelId]`; `buyer-standing.ts:166` reads that map, so the next sale's `getBuyerStanding` sees it. `recordBuyerSale` also moves the buyer standing authority.
- A forged caller value cannot manufacture an on-time delivery.

## What is broken

With no delivery booking and no miss marker, the outcome is "fulfilled and on time", so each plain sale earns +2 standing without any delivery evidence (bounded by daily capacity and labour cost). Standing is also shared across channels through the common buyer contact (stage 7).

## Fix

Treat "no recorded delivery obligation" as neutral (0 delta) or require a delivery booking for standing credit; give the florist channel its own contact.
