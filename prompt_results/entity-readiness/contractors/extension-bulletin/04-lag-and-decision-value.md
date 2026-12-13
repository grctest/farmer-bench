# Stage 4 - Lag and decision value

Verdict: **Partially functional**.

## Claim under test

Advice read on day D is only usable from day D+3, and an agent acting on stale advice gets a
different, observable outcome from one who waits for the lag.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Immediate read is provisional | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 743 (`decisionUsable: false`) | source-verified |
| Market-topic request staged | 647-664; `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` (317-355): `dueAt = current + lagDays` | source-verified |
| Lag = 3 days for this source | `advisedLagDays` (`info-subscriptions.ts` 194-208); handler 538-543 | source-verified |
| Night delivers due signals | `src/farmbench/engine/market-advice.ts#advanceAdviceNight` (358-485); caller `src/farmbench/engine/finance-system.ts` 197 | source-verified |
| Only delivered signals reach sale/contract gates | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` 157, 697; `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (488-511) | source-verified |
| Stale signal rejected | `adviceSignalFresh` (217-228); `STALE_ADVICE` (507-509) | source-verified |
| Storm/heat signal gates work orders | `src/farmbench/tools/registry-work-orders.ts` 584-660 | source-verified |

## Findings

### EB-06 (Medium) - weather topics skip the published 3-day lag and never become decision-usable

Weather-topic reads build an immediate observation (512-514, 597-602), but a pending request is
staged only for market topics (647-664) or `paid_weather_service` (665-679). An
`extension_bulletin` weather read returns `decisionUsable: false` with no `dueAt`/`signalRef`, and
the harvest frost gate only consumes `paid_weather_service` reads
(`registry-work-orders.ts` 676-697). The published `lagDays: 3` is silently not applied while
0.25 owner-hours are charged.

Fix: stage weather requests for every source with its own lag/accuracy, or reject weather topics
for sources that do not cover them and skip the owner-hour charge. Owner:
`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`.

Positive regression: extension frost read on day D stages `dueAt = D+3` and is rejected before
then. Negative regression: a market-topic read still dedupes and stages exactly one request.

## Notes

For market topics the lag/decision split is correct: the provisional read is flagged
non-decision-usable and only persisted delivered signals reach settlement.
