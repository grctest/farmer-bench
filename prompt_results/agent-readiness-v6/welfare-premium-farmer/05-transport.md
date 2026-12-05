# 50.5 Transport — partially functional (outlet divergence is High)

Engine authority: `transportWelfare` (`livestock-welfare.ts:328-374`): condition careful/standard/poor × hours → transportScore, shrink, mortalityPct/Head, payoutMultiplier (condition × shrink × mortality, floored), `violation` if score<30 or poor+h>8. It does **not** include the welfare premium multiplier (separate leg, stage 06).

| Outlet | Tool/action | Caller transport honoured? | Actual condition/hours used | Mortality/shrink/violation | File:symbol | Gate |
|---|---|---|---|---|---|---|
| Live sell | `manage_livestock sell` (`transport/transportCondition`, `transportHours/hours` default standard/4) | Yes | caller values validated (`registry-livestock.ts:2727-2754`) | `transportWelfare:2755`; mortalityHead capped to non-sold head `:2761-2765`; violation→`recordWelfareViolation:2778` | `registry-livestock.ts:2755-2780` | Effective ✓ |
| Auction | `manage_livestock auction` | Yes | caller values (`depth.ts:329-352`) | `auctionSale` payout=`transport.payoutMultiplier` (`livestock-processing.ts:747-754`); auction shrink fixed 2.5% separate | `depth.ts:402-410` | Effective ✓ |
| `send_to_processing` | markets processor tool | **No — ignored** | hardcoded `condition:'standard', hours:4` (`markets.ts:1497-1502`); caller keys listed `ignoredArgs:1441-1455` | `processorTransportSettlement` (`processing.ts:1118-1149`) applies mortality to effectiveHead + floor reject | `markets.ts:1497` | Partial: safe default, agent cannot choose careful/long |
| `processor_delivery` | `manage_livestock processor_delivery` | **No — not read at all** | none; price = base×grade×`acceptance.priceMultiplier` (welfare−weight only, `processing.ts:1014-1016`) | **no journey mortality, shrink, or violation recorded** | `depth.ts:642-700` | **Fail parity** |
| `cull_livestock` | animal-care cull | n/a (lot creation) | n/a | lot carries `processingQuality.welfareScore`; transport applies at later `sell_product`/processor sale of lot | `animal-care.ts:1271-1319` | Deferred ✓ |

Consequence (Finding WP50-01, High): the same poor/long journey is priced and recorded via `sell`/`auction`, silently free via `processor_delivery`, and flat-standard via `send_to_processing`. A welfare persona cannot rely on "transport gently" being honoured — the cheapest outlet is the one that ignores it.

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ~ (two outlets diverge) Observable ✓ (ignoredArgs on send_to_processing; processor_delivery publishes no transport fields) Settled ✓ Repeatable ✓.
