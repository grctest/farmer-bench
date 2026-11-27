# Stage 6: Missed windows

Trace scheduled deliveries and `applyDeliveryWindowMisses` at Night, penalty funds, receivable/cash effects, recovery and year-boundary behavior.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`applyDeliveryWindowMisses` (market-system.ts:743) called at :325; `deliveryMissPenaltyCents` (:729).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | engine-only via delivery tools | source-verified | Pass |
| Executed | market-system.ts:325 | source-verified | Pass — live Night caller |
| Effective | buyer-standing.ts:101-117 | source-verified | Pass |
| Observable | notices + get_elevator_matrix | source-verified | Pass |
| Recovery | enabling tools in responses | source-verified | Pass |
| Settled/durable | Night fund posting | source-verified | Pass |
| Repeatable | year rollover handled | source-verified | Pass source-side |

## Complete trace

- **Public tool/action and schema:** Engine-only stage reached through scheduled delivery tools.
- **Registration and availability predicate:** No additional tool prerequisites beyond booking.
- **Handler / dispatcher validation & normalization:** No handler in scope.
- **Engine mutation:** `applyDeliveryWindowMisses` posts penalty funds and marks standing.
- **Scheduler / Night caller:** Runs inside `createMarketSystem` Night order (market-system.ts:325).
- **Persisted state and invariants:** Penalty funds bounded and unique.
- **Observation / alert / recovery:** `DELIVERY_REQUIRED`/`DELIVERY_DEFERRED`/`SLOT_REQUIRED`/`NOT_AT_ELEVATOR` are specific, non-destructive codes with enabling tools.
- **Ledger / NAV settlement:** Penalty flows to cash/receivable once.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
