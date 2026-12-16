# Stage 5 — Reading delivery

Question: does the subscribed reading actually change value, or only the reported metadata?

## What works

- The fidelity multiplier enters `adviceObservation`'s noise term (`noise * spread * |truth|`), so the immediate `value` changes, and `PendingAdviceRequest.fidelity` is captured at request time and reused when `advanceAdviceNight` builds the delivered observation (source-verified, `market-advice.ts` lines 372–418).
- Scouting records persist the combined `noiseMultiplier` and the resulting observed values (`createScoutingRecord`), so the subscription changes a persisted reading, not a label.

## What is broken or missing

- Only `paid_weather_service` stages a weather signal: `src/farmbench/tools/registry/info-advice.ts` builds `weatherPending` under `source.id === 'paid_weather_service'` (lines ~666–680). A weather-topic read from any other source (e.g. `herd_veterinarian`, 25,000 cents) persists only the immediate provisional read with `decisionUsable: false`, so the paid read can never become a decision-usable signal (F1).
- Weather-topic reads also republish the forecast point that is used as the truth input (see the honest-advice audit F2).

## Evidence

- Source-verified: `info-advice.ts` lines 648–680 and 744; `market-advice.ts` lines 372–418.
