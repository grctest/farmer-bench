# Stage 7 — Settlement check

Delayed signals are sanitized, but the heat topic publishes an exact threshold of hidden truth. **Mixed — top finding.** [source-verified]

- Clean path: `advanceAdviceNight` resolves each due request with `adviceObservation(sourceId, grounded.truth, request.noise, request.fidelity)` and stores only that observation on the delivered signal (`src/farmbench/engine/market-advice.ts:332-358`). `get_advice signalRef` reads the delivered signal through `adviceSaleDecision` (`info-advice.ts:268-284`).
- Leak: `weatherAdviceGround` sets `truth` for `topic='heat'` to the **exact** `dailyWeather(seed, day).tMaxC` and returns `topicData: { heatRisk: hot >= ADVICE_HEAT_TRIGGER_C }` with `ADVICE_HEAT_TRIGGER_C = 32` (`info-advice.ts:85-86,119-124`). That `topicData` is spread into the `get_advice` result at `:624`, bypassing the `AdviceObservation` sanitizer. An agent can binary-search the threshold bit across days to bracket the concealed maximum.
- Related side channel: `subjectId`/`standingBand` from `grounded` are also spread outside the observation shape (`:618-623`); they are state-derived bands rather than perturbed truth, but violate the "only AdviceObservation reaches the tool layer" contract.
- Design intent: `lat.md/information-programs.md#Advice and rumours` says published advice "omits the engine's hidden `truth` field". [committed-artifact]

Verdict: delayed settlement is clean; the immediate heat read is leaky.
