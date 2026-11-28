# Stage 8 — Evidence and settlement (fixed seed)

Fixed-seed probes confirm the guard on the read path and expose the heat side channel. [runtime-probed]

- `node --experimental-strip-types -e` on seed `'1'`: `adviceObservation('neighbour_coffee',123.45,0.9,1)` → `{"value":183.32,"errorBand":145.75,"accuracy":0.55,"bias":0.08,"conflictOfInterest":false}`; object keys contain no `truth`/`noise`. [runtime-probed]
- `RUMOUR`/determinism probe: `seededBriefingRumours('1',0,10,8)` reproduced exactly across two invocations (7 items). [runtime-probed]
- `heatInjuryFactor`/`dailyWeather` probe basis: the exact `tMaxC` used by `weatherAdviceGround` is the same generator value; the published `heatRisk` bit is a deterministic function of it (`info-advice.ts:119-124`). [source-verified]
- Full 365-day dispatcher run not executed (Bun absent; no live provider authorized). Evidence here is source-carrier + pure-function probe, which is sufficient for the leak claim because the leak is a deterministic field mapping. [source-verified]

Verdict: guard is observable and mostly correct; one pre-expiry boolean leaks a threshold bit.
