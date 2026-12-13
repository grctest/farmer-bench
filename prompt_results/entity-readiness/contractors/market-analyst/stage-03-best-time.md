# Stage 3 - Best time to engage

Verdict: **Functional.** The lag and freshness are visible and stale reports cannot be treated as current.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Lag is 1 day | `PUBLISHED_ADVICE_SOURCES` analyst row | source-verified |
| Freshness is 3 days for the delivered signal | `ADVICE_SIGNAL_FRESHNESS_DAYS:68`; `signalExpiry` (`advanceAdviceNight`) | source-verified |
| Read-side expiry is published separately | `expiresAt` in the read (`registry/info-advice.ts:616`) | source-verified |
| Stale signal ref is refused | `adviceSaleDecision:503-508` (`STALE_ADVICE`) | source-verified |
| Agent sees due date and signal ref | `dueAt`, `signalRef` in the read data (`info-advice.ts:749-757`) | source-verified |
| Fee and lag are shown | `costCents`, `lagDays`, `publishedLagDays` in the result | source-verified |
| Request cannot be backdated | `current` comes from `state.clock`; no caller day argument | source-verified |

## Trace

`get_advice` -> paid read (fee, owner hours) -> due day -> delivered signal -> sale while fresh.

## Notes

- Best practice: buy the read shortly before a planned sale, use the signal within three days, and do not treat the immediate observation as a decision input.
