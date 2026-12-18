# Stage 6 - Processor acceptance

**Question:** does `processorDeliveryAcceptance` actually reject or reprice a load on a low welfare score?

## The gate

`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`966-1026`):

- rejects on `clinical sickness`, `quarantine`, `withdrawal`, `welfare < DELIVERY_WELFARE_FLOOR` (50), `underweight`, `overweight`, a past slot, or a booked-capacity overflow (`970-1000`);
- reprices: `welfarePremium = welfarePremiumMultiplier(score) - 1` and `priceMultiplier = 1 + welfarePremium - weightPenalty` (`1014-1018`).

Note the weight penalty is only non-zero *outside* the accepted weight bounds - and those bounds are rejection reasons - so on any accepted load `priceMultiplier` equals `welfarePremiumMultiplier(score)`. That makes the reported `welfareMultiplier` field honest; there is no hidden second reprice.

## Live callers

| Caller | Line | Uses |
|--------|------|------|
| `send_to_processing` (`markets.ts:1418`) | `1750-1777` | `accepted`/`reasons`/`grade`; rejects with `DELIVERY_REJECTED` |
| `manage_livestock action:processor_delivery` (`registry-livestock-depth.ts:512+`) | `676-691` | full result; `priceMultiplier` is consumed at `786-788` |

The transport leg is a second, independent welfare gate: `processorTransportSettlement` (`livestock-processing.ts:1120-1153`) rejects if either the herd score or the transport score is below 50 and folds the welfare premium into `payoutMultiplier` (1140). `processorDeliverySlots` (`807-879`) orders by ready day, declared priority, then welfare as a tie-breaker (`828-834`) - welfare never blocks a slot by itself.

Probe P6 (seed 1): `send_to_processing {species:'layer', headCount:10}` at welfare 80 was accepted, paid `welfareBasePayoutCents:1504`, moved processor standing 50 -> 52 and scheduled receivable `PROC-0-1-1`. This is the observable accept/reprice path working.

## What is broken or missing

### F2 (High) - the same gate is absent on the `sell_product` processor-pickup branch

Detailed with its caller chain in [05-minimum-standard.md](05-minimum-standard.md#finding-f2). Summary: `sellLivestockProduct` (`registry-livestock-sales.ts:476`) schedules a processor pickup and books a receivable (`1389-1455`, `1487-1497`) after only `livestockSaleGate`, which has no welfare check (`livestock-sale-gate.ts:74-88`). `processorDeliveryAcceptance` is imported by `markets.ts` and `registry-livestock-depth.ts` but not by `registry-livestock-sales.ts`. A below-50 herd can deliver head there.

### Observation gap (Low) - processor terms are only visible after the sale

`send_to_processing` publishes the acceptance reasons, the grade and the standing delta in its *result* (`markets.ts:1994-2014`), and `get_processor_queue` (`markets.ts:2086-2093`) is a read-only queue view, but the observation does not show the processor welfare floor, the slot availability or the standing price multiplier before marketing. The agent learns the terms by attempting the delivery. With 10 interactive rounds per phase, a rejected delivery is an expensive way to discover the floor.

**Fix:** extend `get_processor_queue` to publish `welfareScore`, `deliveryWelfareFloor`, `welfarePriceMultiplier`, `processorStanding.priceMultiplier` and `transportPayoutMultiplier` per herd.

### Design note - welfare moves standing only on the processor door

`recordWelfareReputation` (`reputation.ts:423-441`) is called only from `send_to_processing` (`markets.ts:1915`). Product and live-animal sales call `recordSaleReputation` (`reputation.ts:252-259`), which ignores welfare entirely. So a high-welfare sale at the auction or product outlet earns no buyer-standing gain, while the same animal at the processor does. If standing is intended to be the durable reward for welfare, it should be wired at every welfare-priced outlet.

**Fix:** call `recordWelfareReputation` (or a neutral variant) from `sellLivestockProduct`, `sellLivestock` and the auction branch after the welfare-priced settlement.

## Verdict for the stage

**Partial.** The gate genuinely rejects below 50 and reprices above it on both live-animal processor doors, and welfare moves standing. One product-pickup branch bypasses it, and the terms are not readable before the attempt.
