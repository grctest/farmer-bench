# The direct-channel farmer — agentic readiness audit (v2)

This folder re-audits FarmBench from current source under one narrow lens: CSA/local/food-hub premiums scale with standing under a daily capacity, certification gates and packing labour. The agent lists direct channels, builds standing through on-time fulfilment, sells up to capacity, earns a certification gate and checks that premium net of labour reaches cash. Elevator hauling, forwards and home life are out of scope.

## Scope and method

- Grounded in `README.md`, `CHANGELOG.md` "Unreleased" and the non-test topic docs [[lat.md/marketing-channels#Marketing channels#Direct channels]], [[lat.md/compliance-trade#Compliance and trade integrity#Certifications]], [[lat.md/community-welfare#Community and welfare#Counterparty reputation]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains#Catalog domains]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]], [[lat.md/validity-evidence#Baselines]], [[lat.md/simulation]], [[lat.md/agent-readiness]]. Excluded test/cache/plan/deferred docs.
- Traced every section-4 symbol to definition and all callers: `directSalePriceCents` (`src/farmbench/engine/direct-channels.ts:32`), `directPremiumPct` (`:23`), `directCapacityRemaining` (`:46`), `directLabourCostCents` (`:60`), `directStandingDelta` (`:78`), `deliveryWindowStandingDelta` (`:87`), `clampStanding` (`:96`), `marketChannelsToolEntries` (`src/farmbench/tools/registry/market-channels.ts:53`), the `sell_direct` handler (`:246`), `get_market_offers` (`tools/registry/observe.ts:1324`) and `catalog/data/markets/markets.json`.
- **Runtime probe unavailable.** Three fixed-seed `bun` attempts aborted on shared-mount EIO (`error: EIO reading ".../cli/commands/<file>.ts"`) before any tool call; no result is fabricated. Findings are source-verified plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The core gap: `sell_direct` calls `directStandingDelta(true, true)` unconditionally, so standing is a counter of sales rather than a measure of on-time fulfilment, and nothing in the read surface exposes the channel premium, daily capacity or gate status an agent needs to plan.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Standing is readable; headline premium, capacity and gate status are hidden from read tools. |
| 2. Premium | [stage-2-premium.md](stage-2-premium.md) | Engine-derived premium and standing scaling are live and reach the settled price. |
| 3. Capacity | [stage-3-capacity.md](stage-3-capacity.md) | Daily per-channel/crop cap is enforced with `CAPACITY_EXCEEDED`. |
| 4. Labour | [stage-4-labour.md](stage-4-labour.md) | Labour is a real cash debit; crop-branch result reports gross, not net, revenue. |
| 5. Standing | [stage-5-standing.md](stage-5-standing.md) | Standing moves observable state but only on the on-time branch — fulfilment quality is never measured. |
| 6. Certification gates | [stage-6-certification-gates.md](stage-6-certification-gates.md) | Gate blocks, but the rejection omits the enabling tool and no read reports status. |
| 7. Catalog and tools | [stage-7-catalog-and-tools.md](stage-7-catalog-and-tools.md) | Catalog channels load and tools route; no `get_market_channels` tool exists. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash and standing mutations are real; no seeded direct-channel artifact or spot-vs-direct counterfactual. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-08 with fix order. |

## Cross-cutting facts

- `sell_direct` is registered and phase-gated `'M/A/E'` (`src/farmbench/tools/registry/market-channels.ts:246-248`) via `marketChannelsToolEntries` (`src/farmbench/tools/registry.ts:149`); [[lat.md/tool-catalog#Tool catalog#Markets and logistics]].
- Premium chain: `channel.price_premium_pct` (`catalog/data/markets/markets.json:68,94`) → `directPremiumPct` (`direct-channels.ts:23-29`) → `directSalePriceCents` (`:32-43`) at `market-channels.ts:568` → `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-194`) → `sellSpotLot` → cash.
- Capacity chain: `channel.daily_capacity_units` (`markets.json:69,94`) → `directCapacityRemaining` (`direct-channels.ts:46-57`) at `market-channels.ts:402-413` and `:681-685`.
- Labour chain: `channel.labour_minutes_per_unit` → `directLabourCostCents` (`direct-channels.ts:60-75`) at `market-channels.ts:418,590` → balanced `labor`/`cash` ledger entry (`:422-448,561-587`).
- Standing chain: `counterpartyStanding[channelId]` defaults to 70 (`market-channels.ts:415`) → `directStandingDelta(true,true)` (`:500,639`) → `clampStanding` (`direct-channels.ts:96-98`) → next sale's premium (`market-channels.ts:568`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- `docs/reference/scripted-year-baseline.json:14-44` records seed 1/2/3 profit −470,673 / +883,993 / +1,511,275 cents from generic `sell_spot`; none of its 13 mechanic scenarios (`:47-334`) is a direct-channel sale.
