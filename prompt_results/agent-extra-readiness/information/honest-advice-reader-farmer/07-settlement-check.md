# Stage 7 — Settlement check

**Question:** at settlement, is hidden truth ever disclosed indirectly through a notice or alert?

**Source-verified — no truth is published through settlement notices.** The delivered signal stored by `market-advice.ts#advanceAdviceNight` contains only `observation` (the stripped shape), `signalRef`, dates, cost/owner-hours and optional `subjectId`/`standingBand`. `adviceSaleMemo` (line 425-428) writes `value=…±errorBand` into the ledger memo — again band, not truth. `adviceSignalView` (lines 458-486) publishes the same bounded fields.

`src/farmbench/engine/observe-alerts.ts` and `buildObservation` surface pending/delivered advice references and `expiresAt`, but `buildObservation` maps `adviceReads` to `{id, sourceId, topic, expiresAt, …publishedAdviceTerms(sourceId)}` (`observe.ts:2391-2400`) — no `value`, no `truth`. The sale path `sell_spot` consumes a fresh `signalRef` through `adviceSaleDecision` and applies only the bounded `adviceSalePriceMultiplier`; a caller-supplied price value is never accepted.

**One caveat:** the immediate `get_advice` response itself spreads `weather.topicData` (stage 8); that is a tool-response leak, not a settlement/notice leak. The settlement pipeline is clean.

**Verdict:** functional. No finding at this stage.
