# Stage 5 — Standing

**Works (source-verified).** `directStandingDelta(fulfilled, deliveredOnTime)` (`src/farmbench/engine/direct-channels.ts:147`) returns +2 on-time, -2 late, -8 unfulfilled; `clampStanding` bounds the score to 0..100. The sale tool derives `fulfilled`/`deliveredOnTime` from `directDeliveryOutcome(state, channelId, quantity)` (`market-channels.ts:707-711`) — which reads persisted `delivery_miss:<channelId>` markers and past-due bookings, not caller flags — computes `nextStanding = clampStanding(standing + delta)` (`:999-1005`), and persists it under `marketSalePaths.directSales[channelId]` (`:1006-1014`).

That stored standing is read back at `:728-729` on the next sale and passed to `directSalePriceCents`, so standing genuinely changes the next realized premium. `get_market_standing` (runtime-probed) exposes the standing view to the agent.

**Broken / missing.** No standing-stage defect. The suspected "standing delta never changes realized premium" seam is **resolved**: the helper has a live caller in the sale path and the result is persisted and re-read.

**Fix.** None.

Grounding: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md#Direct channels`.
