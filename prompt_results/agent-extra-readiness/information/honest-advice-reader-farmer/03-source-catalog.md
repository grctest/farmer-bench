# Stage 3 — Source catalog

All eight catalogued sources are redacted before the tool layer; hidden truth is never stored on the read. **Works.** [source-verified] [runtime-probed]

- `PUBLISHED_ADVICE_SOURCES` has 8 entries, accuracy 0.55–0.9, bias 0.01–0.2, costs 0–50,000 cents, lags 0–3 days — `src/farmbench/engine/info-network.ts:53-134`. Runtime probe printed `SOURCES 8`. [runtime-probed]
- `adviceObservation(...)` returns only `sourceId, kind, value, errorBand, accuracy, bias, conflictOfInterest` — `info-network.ts:290-354`; `get_advice` stores `value` and `errorBand` on `AdviceRead`, never `truth` or `noise` (`info-advice.ts:499-511`).
- Delivered signals also store the sanitized `observation` only (`src/farmbench/engine/market-advice.ts:340-358`); `makePendingAdviceRequest` keeps `noise` internally but never publishes it (`:287-315`). [source-verified]

Verdict: catalog redaction is complete on the advice path; see stage 7 for the `topicData` side channel.
