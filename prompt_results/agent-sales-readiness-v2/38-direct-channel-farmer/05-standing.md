# Stage 5 - Standing

Does `directStandingDelta` change observable standing and therefore the next
premium?

## What works

- `directStandingDelta(fulfilled, onTime)` returns +2 on time, -2 late, -8
  unfulfilled (`src/farmbench/engine/direct-channels.ts:147-153`); the elevator
  window variant is `-min(15, 5 + ceil(daysLate))`
  (`direct-channels.ts:199-205`). `clampStanding` bounds 0..100
  (`direct-channels.ts:208-210`).
- After a successful sale both branches write
  `counterpartyStanding[channelId] = clampStanding(standing + delta)` and return
  `standing`/`nextStanding` in the payload
  (`src/farmbench/tools/registry/market-channels.ts:1089-1117`,
  `1306-1334`).
- The next sale reads that value through `getBuyerStanding`
  (`src/farmbench/engine/buyer-standing.ts:104-155`), which blends it 50/50 with
  the reputation score (`buyer-standing.ts:119-122`), and the crop premium uses
  the blended score (`market-channels.ts:1189-1193`). The feedback loop exists.
- `get_market_standing` exposes `counterpartyStanding`
  (`market-channels.ts:456-457`), so the written value is observable.
- `directDeliveryOutcome` (`direct-channels.ts:167-196`) derives lateness from
  the persisted `delivery_miss:<channelId>` marker and past-due delivery
  bookings, not from a caller flag.

## What is broken or missing

- **The unfulfilled branch is unreachable.** `directDeliveryOutcome` returns
  `fulfilled: false` only when `deliveredQuantity <= 0`
  (`direct-channels.ts:172-174`); its only caller passes the sale `quantity`,
  already validated `> 0` (`market-channels.ts:584-590`, `937-941`). The -8
  penalty can never fire.
- **A direct sale cannot be late through its own path.** `sell_direct` creates
  no delivery booking. Lateness is reachable only if the agent books an
  *elevator* delivery with `schedule_delivery dest=<direct channel id>`
  (`src/farmbench/tools/registry/logistics.ts:1306-1404`; unknown dest falls
  back to the elevator slot/capacity) and then misses it, which
  `applyDeliveryWindowMisses` records under
  `delivery_miss:<buyer>` (`src/farmbench/engine/market-system.ts:1008`,
  `1040-1090`). That is a cross-domain leak, not a direct-order outcome.
- **Once missed, always late.** The `delivery_miss:` marker is only written
  (`market-system.ts:1060-1070`) and read (`buyer-standing.ts:124-129`,
  `direct-channels.ts:175-179`); no code path clears it. Every later direct sale
  to that channel is late (-2) and pays the `DELIVERY_MISS_PENALTY_CENTS_PER_BU`
  price penalty (`buyer-standing.ts:126-129` -> `market-channels.ts:1220`).
- **Standing can only go up in normal play.** With no booking and no marker,
  every successful sale is +2; capacity and labour failures return before the
  write, so there is no downside except the hack above.
- **The blend dilutes the delta.** A +2 write moves the next score by +1
  (50/50 blend), i.e. ~0.22 percentage points of premium for a 22% headline.

## How to fix

1. Have `sell_direct` create a delivery obligation (or a `deliveryWindow` on
   the sale) so an actual miss can occur, and pass the delivered quantity from
   `sale.paidQuantity` into `directDeliveryOutcome`.
2. Add a clear/reset path for `delivery_miss:<buyer>` (a good-faith delivery or
   an appeal), or expire the marker after the penalty is settled.
3. Consider applying `directStandingDelta` directly to the standing authority
   rather than writing a blended score back into `counterpartyStanding`, so a
   +2 delta is a +2 delta.
