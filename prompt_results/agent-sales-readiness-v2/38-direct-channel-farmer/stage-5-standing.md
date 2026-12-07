# Stage 5 - Standing

Does `directStandingDelta` change observable standing and therefore the next premium?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Delta helper | `src/farmbench/engine/direct-channels.ts:147-153` (+2 on time, -2 late, -8 unfulfilled) | source-verified |
| Delivery outcome | `directDeliveryOutcome` (`:167-196`) derives from miss markers and past-due bookings | source-verified |
| Write | `src/farmbench/tools/registry/market-channels.ts:1190-1216` writes `counterpartyStanding[channelId]` | source-verified |
| Read | `getBuyerStanding` -> `buyerStandingKey(channelId)` (`buyer-standing.ts:32-36`, `:100-118`) | source-verified |
| Feedback to premium | yes - standing is passed to `directSalePriceCents` next sale (`market-channels.ts:894-895`, `:1095`) | source-verified |
| Observable | `get_market_standing` exposes `counterpartyStanding` (`market-channels.ts:401-404`) | source-verified |
| Obligation to miss | none on an unbooked sale (F38-06) | source-verified |

## Trace

`directDeliveryOutcome` returns unfulfilled for a non-positive quantity, late for a `delivery_miss:<channelId>` marker or a past-due `delivery` booking, else on-time. `clampStanding` bounds the updated score to 0..100. The write key and the read key are the same for direct channels (only `elevatorStaff` is remapped), so the loop closes: sale -> standing -> next premium.

## Result

Functional as a feedback loop. Weakness: without a booking the outcome is always on-time, so standing only rises (F38-06).
