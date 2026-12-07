# Stage 6 - Standing feedback

Do `directStandingDelta` and `directDeliveryOutcome` derive fulfilment from recorded misses and
bookings, so a caller flag cannot manufacture an on-time delivery and the next premium?

## Gate verdict

**Partially functional.** Caller flags cannot fake on-time, but a live sale can never be
"unfulfilled", and the miss marker is cleared by Night so lateness may be invisible.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Delta | unfulfilled -8; late -2; on-time +2 | `src/farmbench/engine/direct-channels.ts:147-153` | source-verified |
| Outcome | quantity<=0 -> unfulfilled; miss marker -> late; past-due bookings -> late | `direct-channels.ts:167-196` | source-verified |
| Caller | `directDeliveryOutcome(state, channelId, quantity)` with sale quantity | `src/farmbench/tools/registry/market-channels.ts:873-877` | source-verified |
| Miss marker write/clear | Night posts the penalty then zeroes `delivery_miss:<buyer>` | `src/farmbench/engine/market-system.ts:933-960` | source-verified |
| Standing persist | `nextStanding` stored then averaged by `getBuyerStanding` | `market-channels.ts:1190-1216`; `src/farmbench/engine/buyer-standing.ts:109-118` | source-verified |
| Clamp | 0..100 | `direct-channels.ts:207-210` | source-verified |

## What works

- The outcome is derived from state (miss marker, scheduled bookings), not a caller boolean.
- `nextStanding` is persisted and read back into the next score.

## What is broken

- `quantity` is always > 0 at a sale, so `fulfilled` is always true and the -8 branch is dead.
- The miss marker that marks a sale "late" is zeroed by the same Night pass that charges it, so a
  sale can be credited +2 on-time after a missed delivery (F59-01).

## Fix

Derive lateness from a durable per-channel miss history (or the standing delta already stored under
the buyer id), not a transient funds counter that Night clears.
