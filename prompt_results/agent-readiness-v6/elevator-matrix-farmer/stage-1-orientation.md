# Stage 1: Orientation

Verify lot moisture/grade, buyer alternatives, net revenue, queue state, freight and next enabling tools are visible before hauling.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_elevator_matrix` (logistics.ts `logistics/*`), `get_storage_status` (observability.ts), `get_field_status` (observability.ts), `get_inventory` (observe.ts), `get_profit_levers` (profit-levers.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | logistics.ts#logisticsToolEntries; observability.ts; observe.ts | source-verified | Pass |
| Reachable | phase `*`, active domain | source-verified | Pass |
| Executed | logistics.ts:798-824 previews | source-verified | Pass |
| Effective | elevator.ts#elevatorBuyerAlternatives:585 → logistics.ts:521 | source-verified | Pass |
| Observable | get_elevator_matrix enablingTool | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_elevator_matrix` (`*`), `get_storage_status` (`*`), `get_field_status` (`*`), `get_inventory` (`*`), `get_profit_levers` (`*`)
- **Registration and availability predicate:** One provider-visible entry per read tool; domain logistics/observe.
- **Handler / dispatcher validation & normalization:** Dispatcher routes read-only handlers that build previews from engine elevator and storage truth.
- **Engine mutation:** No mutation; previews call `elevatorBuyerAlternatives`, `rankHaulDestinations`, `buildSettlementTicket`.
- **Scheduler / Night caller:** Queue occupancy is updated in the market-system Night tick.
- **Persisted state and invariants:** Inventory lots and bookings persisted; invariants asserted at Night close.
- **Observation / alert / recovery:** Matrix shows alternatives, freight, queue and enabling tools.
- **Ledger / NAV settlement:** No cash effect until a sale path settles.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
