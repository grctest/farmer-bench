# Stage 7 - Low-price direct sale and margin comparison

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Direct channel premium is standing-scaled | source-verified | `src/farmbench/engine/direct-channels.ts#directPremiumPct` | Headline 18% for `florist_direct`, scaled by standing/100 |
| Direct capacity is bounded | source-verified | `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | 2,400 bunches/day for florist_direct, 900 for flower_cull |
| Channel unit must match the lot | source-verified | `src/farmbench/engine/direct-channels.ts#channelSaleUnit` | Bunches for florists; oilseed sunflower is pounds |
| Sale prices from the engine, not the caller | source-verified | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | Caller price aliases reported as ignored |
| Grade gates exist on flower outlets | source-verified | `src/farmbench/catalog/data/markets/markets.json` (`florist_direct` accepts florist_a/b/c; `flower_cull` accepts cull only) | Low grade reaches a cheaper outlet instead of being unsaleable |
| Standing can block a sale | source-verified | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | Standing gate precedes pricing |
| Cash posts once | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | Balanced double entry |

## Trace

- Public tool/action and schema: `sell_direct` (lot, channel, quantity), `get_market_standing`; `marketsToolEntries`/`marketChannelsToolEntries`.
- Registration and availability predicate: markets domain; lot must exist and be positive quantity.
- Handler: market-channels handler -> direct channel pricing.
- Engine mutation: inventory decrement via `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; cash/receivables.
- Scheduler/Night caller: direct labour cost is charged on the sale (`directLabourCostCents`).
- Persisted state and invariants: inventory lots, ledger; sale counters keyed `channel:crop:unit`.
- Observation/alert: standing observation; delivery miss markers feed later standing deltas.
- Ledger/NAV settlement: one cash/crop-sales posting; NAV drops inventory.
- Repeatability: capacity resets daily; second sale works.

## Gate verdict

Exposed: yes. Reachable: yes (grade and capacity permitting). Executed: yes. Effective: yes - lower grade and lower standing realize a lower price. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified). For this persona the observed difference is economic, not technical: `flower_cull` pays -60% versus florist_direct's +18% headline, so withholding inputs lowers the grade and the realized price through the same settlement path. A high-input baseline comparison would need a dispatcher run, so no numeric margin claim is made here.
