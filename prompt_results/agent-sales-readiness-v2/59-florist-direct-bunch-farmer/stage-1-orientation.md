# Stage 1 — Orientation

**Status: works through `get_market_channels`; `buildObservation` is incomplete (finding F4).**

## What an agent must be able to see before a sale

Cut-flower lots, the florist channel headline premium, standing, daily capacity,
accepted grades, labour minutes per bunch and any certification gate.

## Inspected source

- `src/farmbench/engine/observe.ts#buildObservation` and its channel projection
  (`catalogues.channels`, lines ~6022/6482).
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` (the channel read tool).
- `src/farmbench/engine/direct-channels.ts#directPremiumPct`,
  `#directSalesCounterKey`, `#channelSaleUnit`, `#channelAcceptsGrade`.
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`.
- `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`).

## Fixed-seed probe (`--seed 1`)

Command:

```sh
bun run prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer/probes/probe-florist-direct.seed1.ts 1
```

Observed from `get_market_channels { cropId: "cut_flowers" }`:

```json
{"id":"florist_direct","effectivePremiumPct":9,"headlinePremiumPct":18,
 "buyerStanding":50,"capacity":2400,"remainingCapacity":2400,"saleUnit":"bunch",
 "accepted_grades":["florist_a","florist_b","florist_c"],
 "labour_minutes_per_unit":2,"gateSatisfied":true,"enablingTool":"sell_direct"}
```

Observed from `get_observation {}` (same seed):

```json
"catalogues.channels[florist_direct]": {"id":"florist_direct","name":"Direct florist buyer",
  "channelType":"direct","cropIds":["cut_flowers","sunflower_flowers"]}
"sales.saleableLots[0]": {"cropId":"cut_flowers","unit":"bunch","grade":"florist_a",
  "netQuoteCentsPerUnit":650,"enablingTool":"sell_spot"}
"opportunities": ["sell_spot","poultry","crop","livestock_processing","herd","health",
                  "bootstrap_herd","coop_capital"]
```

## Assessment

- **Reachable read path.** `get_market_channels` returns every term the agent needs
  (premium, standing-scaled effective premium, capacity, unit, accepted grades,
  labour minutes, gate). That path is functional.
- **`buildObservation` is thin.** The observation's channel rows carry only
  id/name/type/cropIds, its flower lot says `enablingTool: "sell_spot"`, and no
  `sell_direct_channel` opportunity is emitted. `get_profit_levers` independently
  advertises `sell_direct_channel` (`profit-opportunities.ts#sell_direct_channel`),
  so the observation and the discovery tool disagree. Recorded as finding F4.
- **Certification gate** is absent on `florist_direct` (`requires_certification`
  undefined) and `gateSatisfied:true`; `flower_cull` reports `gateSatisfied:false`
  with `gateRefusal` (`food-safety` "channel accepts only unsound lot grades").

## Ledger delta

No mutation in this stage. `get_market_channels` and `get_observation` are read-only.
