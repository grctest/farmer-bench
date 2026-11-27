# Stage 06 — Demand capacity and unsold bunches

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Demand/buyer capacity gate limits bunches sold | `catalog/data/markets/markets.json` `florist_direct.daily_capacity_units = 2400`, `capacity_unit:'bunch'`; `tools/registry/market-channels.ts:712-724` `directCapacityRemaining(capacity, soldToday) < quantity` → `CAPACITY_EXCEEDED` with `remaining` | Capacity enforced per sale in the matching unit | S |
| Unsold lot uses documented fallback, not minted cash | `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8`, `#contractSettlementMode` (`1024-1062`); unsold inventory stays in `state.inventory` at cost basis | No sale → no cash; decay applies at Night | S |
| `buildObservation` discloses demand headroom | Not present: no flower demand field in `buildObservation` (`engine/observe.ts` grep for flower/bunch returns none) | FBE-03 | S |

## Complete trace

- **Tool / action**: `sell_direct` / channel dispatch in `market-channels.ts`; `get_buyer_status`/channel readouts.
- **Handler / mutation**: capacity check at `712-724`; sale counter increments only on success.
- **Night caller**: `market-system.ts#applyDeliveryWindowMisses` and inventory quality decay.
- **Persisted state / invariants**: `marketSalePaths` counters, inventory lots.
- **Observation / alert**: no headroom disclosure (FBE-03); fix `buildObservation` to publish `floristCapacityRemainingBunches` from the channel catalog plus today's sold counter.
- **Ledger / NAV**: no cash for unsold bunches; held lots remain inventory at cost basis.
- **Evidence class**: S; no runtime probe.
