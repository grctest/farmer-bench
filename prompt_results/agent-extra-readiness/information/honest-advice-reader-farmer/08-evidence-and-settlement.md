# Stage 8 — Evidence and settlement

**Question:** over a fixed-seed 365-day year, does any path reveal hidden truth?

**Source-verified finding — yes, one.** For weather topics the concealed `truth` argument is echoed verbatim in the tool response:

- `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround` (lines 119-125) sets `truth: hot` where `hot = dailyWeather(seed, day).tMaxC`, and includes `topicData: { heatIndex: hot, heatRisk: hot >= 32 }`.
- The invoke handler assigns `truth = weather.truth` (line 409-423), passes that same `truth` into `adviceObservation` (line 482), and then spreads `weather.topicData` into the returned `data` at **line 624**.

So a `get_advice` call with `{ source: 'paid_weather_service', topic: 'heat' }` returns `heatIndex` equal to the exact hidden truth the observation was supposed to conceal. The agent does not need `value ± errorBand`; it can read truth directly. For `topic=storm`, `topicData` publishes `workWindowCode` and the enabling tool (state-derived, not the numeric truth); for `topic=frost`, it publishes gate booleans derived from `minTempC` plus `cropId` — also lower-fidelity than the heat case.

`src/farmbench/engine/market-advice.ts#advanceAdviceNight` does not publish `topicData`, so the delivered-signal path stays clean.

**Runtime status:** not probed (`bun` unavailable). This is a source-verified leak in a single, reachable handler branch.

**Verdict:** the band-withholding mechanic works, but the honest-advice guarantee fails for one advertised topic. **Fix:** remove raw `heatIndex` from `weatherAdviceGround.topicData` (or publish a bucketed band, e.g. `heatBand: Math.floor(hot/2)*2`), keeping only the boolean `heatRisk`; do not echo the `truth` variable anywhere in tool output.
