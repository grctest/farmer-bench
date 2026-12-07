# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that paid fidelity/timeliness landed?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Fidelity observable | Yes (`observationFidelity`, band) | `info-advice.ts:771`, `info-network.ts:451-460`
| Timeliness observable | Yes (`dueAt`, `provisionalLabelDay`) | `info-advice.ts:749-753`
| Cost observable | Yes (`costCents`, `subscriptionWaiver`) | `info-advice.ts:734-736`
| Decision observable | Yes (`signalRef`, `capBps`) | `info-advice.ts:745,754-758`
| Mechanic cosmetic | No | stages 3-7 |
| Runtime A/B re-probed | **No** | dispatcher probe not authorized

## Trace

- Tool/schema: `subscribe`, `get_advice`, `get_weather_forecast`, `get_subscriptions`.
- Handler: full chain as traced.
- Scheduler/Night caller: `advanceAdviceNight`.
- Persisted state/invariants: `subscriptionRecords` bounded by `MAX_SUBSCRIPTIONS`.
- Observation/alert: all four effects echoed.
- Ledger/NAV: prepaid cost and waived fees.
- Source symbol: `src/farmbench/engine/info-subscriptions.ts#advisedLagDays`.
- Evidence class: source-verified; runtime not re-probed.

Verdict: Fully functional by source trace; the fixed-seed A/B would confirm it but was not run.
