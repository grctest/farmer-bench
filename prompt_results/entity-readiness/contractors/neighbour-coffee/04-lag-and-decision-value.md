# Stage 4 - Lag and decision value

Verdict: **Partially functional**.

## Claim under test

Advice read on day D is only usable from day D+1, and an agent acting on stale advice gets a
different, observable outcome from one who waits for the lag.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Immediate read is explicitly provisional | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 743: `decisionUsable: false` | source-verified |
| Market-topic request is staged, not delivered | 647-664 `makePendingAdviceRequest`; `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` 317-355 (`dueAt = current + lagDays`) | source-verified |
| Lag is the source lag after covered reductions | `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` (194-208); handler 538-543 | source-verified |
| Night delivers due requests | `src/farmbench/engine/market-advice.ts#advanceAdviceNight` (358-485); called from `src/farmbench/engine/finance-system.ts` line 197 | source-verified |
| Delivered signal is the only sale input | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` 157 (`adviceSaleDecision`), 697 (`adviceSalePriceMultiplier`); `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (488-511) | source-verified |
| Stale signal is rejected | `adviceSignalFresh` (217-228) with `infoNotExpired`; `STALE_ADVICE` at 507-509 | source-verified |
| Storm/heat signal gates work orders | `src/farmbench/tools/registry-work-orders.ts` 584-660 | source-verified |
| Price effect is capped | `ADVICE_SALE_PRICE_CAP_BPS` = 100 (`market-advice.ts` 68); bounded multiplier 538-560 | source-verified |

## Findings

### NC-05 (Medium) - weather topics from `neighbour_coffee` never receive the published 1-day lag or a decision-usable signal, yet they charge 0.25 owner-hours

For a weather topic (`weather`, `heat`, `cold`, `storm`, `frost`) the handler builds the immediate
observation (512-514, 597-602) but stages a pending request only for `paid_weather_service`
(`weatherPending`, 665-679) or for market topics (`pending`, 647-664). A `neighbour_coffee`
weather read therefore returns `decisionUsable: false` with no `dueAt`, no `signalRef` and no
delivered signal ever; the computed `lagDays` is never used. The harvest frost gate also only
reads `paid_weather_service` reads (`registry-work-orders.ts` 676-697). The published
`lagDays: 1` is thus silently not applied for these topics while the owner-hour charge is.

Fix: either stage weather-topic requests for every source (with the source's lag and accuracy),
or reject weather topics for sources whose profile does not cover them and refund/omit the
owner-hour charge. Owner: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`.

Positive regression: a `neighbour_coffee` frost read on day D returns a `signalRef` with
`dueAt = D+1` and the delivered signal is rejected before `dueAt`. Negative regression: a market
topic read still stages exactly one request and a duplicate same-day read returns
`DUPLICATE_ADVICE_REQUEST`.

## Notes

For market topics the lag/decision split is correct and observable: the provisional read is
flagged non-decision-usable and the sale gate only resolves persisted delivered signals.
