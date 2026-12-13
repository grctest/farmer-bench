# Stage 2 - What it actually does versus what it only records

Verdict: **Partially functional.** A price signal really moves a sale quote; the other topics only produce records.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Grounded truth per topic (price, yield, basis, hta, options, supply_shock, buyer_reputation) | `market-advice.ts#adviceTopicTruth:235-317` | source-verified |
| Immediate read is provisional, not decision-usable | `registry/info-advice.ts` `decisionUsable: false` | source-verified |
| Pending request is delivered after the lag | `makePendingAdviceRequest:317-356`; `advanceAdviceNight:358-...`; `finance-system.ts:197` | source-verified |
| Delivered signal is persisted and bounded | `deliveredSignals` map, 24 max (`:57`, `:430-446`) | source-verified |
| Fresh signal is resolved at sale time | `adviceSaleDecision:488-511` (`UNKNOWN_ID`/`STALE_ADVICE`) | source-verified |
| Only `price` changes the sale multiplier | `adviceSalePriceMultiplier:526-543` | source-verified |
| Multiplier is capped at 100 bps | `ADVICE_SALE_PRICE_CAP_BPS:68`; `adviceBoundedMultiplier:546-563` | source-verified |
| `sell_spot` applies and echoes the multiplier | `markets-tool-sell-spot.ts:695-712`, `:912` | source-verified |
| Basis/HTA decision helpers have no caller | `adviceBasisLockDecision:672-679`, `adviceHtaDecision:681-690`; grep = no external caller | source-verified |

## Trace

`get_advice` -> pending request -> Night `advanceAdviceNight` -> delivered signal -> `sell_spot(signalRef)` -> `adviceSaleDecision` -> `adviceSalePriceMultiplier` -> engine quote -> sale.

## Notes

- MA-01: five of seven topics have no settlement effect.
