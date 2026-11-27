# Stage 6 — Demand capacity and unsold bunches

**Gate result:** Exposed ✓ (generic channel caps) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-06).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/marketing-channels.md`, `lat.md/events-markets.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Direct-channel capacity is live for known channels | `engine/direct-channels.ts#directCapacityRemaining:47` | source-verified | Effective ✓ (generic) |
| `contractSettlementMode` returns `contract` for non-discounted crops | `timing-curves.ts#contractSettlementMode:1004-1010` | source-verified | Effective ✗ (flower) |
| `CONTRACT_FALLBACK_FACTOR`/`contractFallbackPriceCents` are live | `timing-curves.ts:1013`; `market-sale-paths.ts#contractFallbackPriceCents:20-22` | source-verified | Effective (no flower lot) |
| `CONTRACT_DISCOUNTED_CROPS` has no flower id | `timing-curves.ts:968-990` | source-verified | **Effective ✗** (FBE-06) |
| Zero market quote yields zero cash, not a mint | `market-sale-paths.ts#settledLotPriceCents:137-147` | source-verified | Effective ✓ (generic) |
| `buildObservation` cannot disclose flower demand headroom | `engine/observe.ts#buildObservation:2280` | source-verified | Observable ✗ |
| Unsold bunches cannot incur cooling/cull cost (no lot) | `crop-quality.ts:935`; `grade-discounts.ts:19` | source-verified | Settled ✗ |

## Full trace

- **Public tool / action + schema.** `sell_spot` (`markets-tool-sell-spot.ts:94`), `sell_direct`/CSA (`market-channels.ts`), `get_observation`; no flower channel.
- **Registration / availability predicate.** `registry.ts:714`; no flower lot to cap or sell.
- **Handler.** Generic sale handlers apply `settledLotPriceCents:123`; `directCapacityRemaining:47` caps known channels; no flower capacity.
- **Engine mutation.** Generic sale mutates lot/cash/receivable; no flower sale.
- **Scheduler / Night caller.** `tick.ts:26-43`; `marketing-contracts.ts#settleDueCollections`.
- **Persisted state and invariants.** `state.market`/`state.inventory`/receivables validated at `state/invariants.ts:102`; no flower state.
- **Observation / alert.** No flower demand headroom in `buildObservation:2280`.
- **Ledger / NAV settlement.** No cash mint generically, but no flower fallback path either.
- **Exact symbols.** `direct-channels.ts:47`; `timing-curves.ts:968,1004,1013`; `market-sale-paths.ts:20,123,137`; `observe.ts:2280`.

## Defects

FBE-06 (High): no florist bunch demand cap and no unsigned-buyer fallback; unsold bunches cannot carry cooling/cull cost.
