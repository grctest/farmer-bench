# Stage 3: Slot booking

Trace schedule_delivery and haul_load booking consumption, work-order activation, freight cash posting, queue deferral, SLOT_FULL alternatives and orphan/double-booking guards.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`schedule_delivery` and `haul_load` in logistics.ts (M/A/E); `sell_spot` with `scheduleHaul:true` (markets-tool-sell-spot.ts, `markets/E`); `scheduleHaulBooking` (logistics.ts:598), `bookedDeliveryBu` (:530).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | logistics.ts#logisticsToolEntries; sellSpotToolEntries | source-verified | Pass |
| Reachable | M/A/E; E for sell_spot | source-verified | Pass |
| Executed | sell-spot.ts#scheduleHaulBooking:305 | source-verified | Pass |
| Effective | logistics.ts#bookedDeliveryBu:640 capacity check | source-verified | Pass |
| Observable | SLOT_FULL enabling tools | source-verified | Pass |
| Settled/durable | freight cash posting | source-verified | Pass |
| Repeatable | unique delivery IDs | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `schedule_delivery` (M/A/E), `haul_load` (M/A/E), `sell_spot` (E, `scheduleHaul:true`)
- **Registration and availability predicate:** Domain logistics/markets; requires lot and destination.
- **Handler / dispatcher validation & normalization:** `bookedDeliveryBu` aggregates farm + NPC bookings for the due day (logistics.ts:642); `scheduleHaulBooking` checks capacity.
- **Engine mutation:** Delivery booking consumes receiving capacity; haul order activated via `activate_work_order` (logistics.ts:1101).
- **Scheduler / Night caller:** Market system consumes queue at Night.
- **Persisted state and invariants:** Unique delivery IDs persisted and validated.
- **Observation / alert / recovery:** `SLOT_FULL` alternatives and next tool returned.
- **Ledger / NAV settlement:** Freight posts once with the haul order.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
