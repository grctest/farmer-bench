# 08 — Settlement and evidence (prompt §3.8)

Question: does a fixed-seed 365-day year show the information advantage
landing in cash, receivables, NAV or buyer standing, or is the advice layer
cosmetic? **Evidence: source-verified chains; no 365-day probe run
(operator override).**

Landing map:

| Event | Posting / state | Evidence surface |
|---|---|---|
| Advice purchase | debit `professional_fees` / credit `cash` (`info-advice.ts:596-612`), hours charged (`chargeAdviceHours`) | result `costCents`, `observationFidelity`, `signalRef`, `dueAt` |
| Night delivery | no posting; `deliveredSignals` map (≤24) + `lastPriceSignal` written (`market-advice.ts:419-454`) | `get_advice(signalRef)`, observation `adviceSignal` slice |
| Spot sale w/ price signal | `sellSpotLot` cash/`crop_sales` at ±≤1% adjusted price, memo names signal+value±band (`adviceSaleMemo:484`); tool friction after (`markets-tool-sell-spot.ts:703`) | `advicePriceMultiplier`, ledger memo |
| Buyer standing | `recordBuyerSale` moves standing on the sale itself; signal stamps `standingEffect:'none'` (`market-advice.ts:98,397`) — buying advice never buys standing | standing in sale result/observation |
| Rumour | nothing posts; `stateChange:false` (`info-network.ts:200`) | `get_observation.rumours[]` only |

**Cosmetic or not?** The paid price signal is *not* cosmetic: it changes
settled cash by up to ±1% on `sell_spot`, with the mechanism named in the
ledger memo — small, bounded, auditable. Its *accuracy* is never scored
afterward (no Night pass compares delivered value to realized close;
`validity.md` analyst bands stay unobserved blockers), so a 365-day run
cannot show whether following signals helped — only that they moved price.
Rumours are fully cosmetic (metadata without payload, 04). NAV effect flows
only through the adjusted sale proceeds; receivables only if the timed sale
is deferred-pay (no signal effect there).
