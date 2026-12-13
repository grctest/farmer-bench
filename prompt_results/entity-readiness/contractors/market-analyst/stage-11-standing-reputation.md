# Stage 11 - Standing and reputation

Verdict: **Functional, standing-neutral.** Buying advice never moves a band; the buyer-reputation topic only reports one.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Signals declare no standing effect | `PriceSignal.standingEffect: 'none'` (`market-advice.ts:105`, `:410`) |
| Buyer-reputation topic reads persisted standing | `reputationReport` + `reputationBand` (`:294-305`) |
| No standing write in the advice path | no `record*Reputation` caller |
| Tool data declares `standingEffect: 'none'` | `registry/info-advice.ts` result |
| A claimed effect would need a live caller | none exists | source-verified |

## Trace

Topic read -> grounded truth -> observation -> signal; no reputation mutation.

## Notes

- MA-04 records this explicitly. The guidance is honest but currently unconsumed (MA-01).
