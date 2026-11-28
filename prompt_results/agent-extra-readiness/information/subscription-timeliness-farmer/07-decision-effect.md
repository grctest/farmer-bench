# Stage 7 — Decision effect

Fresher/tighter signals can move a real sale decision within a published cap. **Works.** [source-verified]

- Delivered price signal is consumed by `adviceSaleDecision(state, signalRef, ...)` from `get_advice` (`info-advice.ts:268-284`) and by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:129-145`), with movement bounded by `ADVICE_SALE_PRICE_CAP_BPS` (documented at `info-advice.ts:239`).
- The subscription reduces `lagDays`, which shortens `dueAt` for the pending signal (`market-advice.ts:298`), so the decision-usable signal arrives earlier; fidelity tightens its value/band.
- Verdict: a real decision input changes in timeliness and precision; not cosmetic.
