# Stage 3 — Source catalog

**Question:** is every catalogued source's hidden truth withheld before it reaches the tool layer?

**Source-verified — yes at the catalog layer.** `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (lines 53-134) holds eight sources; each record contains only `id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours` and `sellsRecommendation`. There is no `truth`, `value`, `realized` or noise field, so a caller cannot request a hidden value by naming it. `adviceSource` (line 137) resolves by id and throws on unknown ids.

The tool publishes a projection of these records (`info-advice.ts:313-329`) that adds only `conflictOfInterest` and `coveredBySubscription` (derived from subscription state, not hidden truth). `informationNetworkSnapshot` (`registry/info-economy.ts:129-168`) likewise publishes `catalogue.adviceSources` from the same table.

Hidden truth is introduced only inside the invoke handler, where `adviceObservation` is called with `truth` derived from engine state (`marketPrice`, `adviceTopicTruth`, `dailyWeather`/`forecastWeatherWithConfidence`, or cumulative crop quality — `info-advice.ts:409-423`). That `truth` is never assigned to a published field in the observation shape.

**Verdict:** functional at the catalog layer; the only known leak is downstream in `topicData` (stage 8). No finding at this stage.
