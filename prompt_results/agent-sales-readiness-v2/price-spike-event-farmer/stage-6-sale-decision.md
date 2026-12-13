# Stage 6 - Sale decision

Question: can the agent observe the spike and sell at the engine-derived bumped close?

## Verdict

Fully functional. With the four-tick duration an armed spike spans the evening `sell_spot` window, and every outlet quotes the bumped state; the agent sees the spike and can sell into it.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Spike window | Armed at morning of day D, `duration_ticks: 4`, expires morning D+1 (`events.ts#armCatalogEvent:366-382`) | source-verified | Covers all of day D |
| Active predicate | `events.ts#isEventActive`: `start <= tick < expires` (460-471) | source-verified | Pass |
| Spot sale phase | `sell_spot` is evening (`markets-tool-sell-spot.ts`) | source-verified | Inside the window |
| Bumped quote visible | `state.market.pricesCents` includes the multiplier | source-verified | Pass |
| Other M/A/E outlets | `sell_direct`, `sell_product`, elevator paths quote the same market | source-verified | Pass |
| Agent can arm it deterministically | `arm_disaster_campaign {eventId: 'price_spike', startDay}` | source-verified | Pass |
| Prior one-tick defect | Duration is now 4, so the old "morning spike gone before evening" premise no longer holds | source-verified | Resolved (F04-1) |

## Trace

An agent can observe an active spike from the event list and multiplier, or arm one on a chosen future day, then sell through any outlet during the window. Because the spike lasts a full day and the overlay is stored in the open market, the evening spot sale and the M/A/E direct and elevator outlets all transact at the bumped quote. The capture is therefore real; what remains is the accounting/observation cleanup around when the bump ends.

## Findings

None at this stage (F04-1 resolved).
