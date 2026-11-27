# Stage 3 — Expiry check

**Question:** does `infoNotExpired` gate whether a record is still usable, and is it consulted live?

**Source-verified — yes, and inclusive.** `src/farmbench/engine/info-state.ts#infoNotExpired` (lines 285-293) returns `current.yearIndex*365 + current.day <= expiresYearIndex*365 + expiresDay`, so an item expiring today is still current.

**Live consumers (before use):**

- `activeAdviceReads` (`info-state.ts:240-253`) filters advice reads for `buildObservation.infoView` and the source-less `get_advice` read;
- `staleRead` (`info-advice.ts:181-198`) returns an expired retained read so `get_advice` can reject it with `STALE_ADVICE` and `enablingTool: 'get_advice'`;
- `adviceSignalFresh` in `market-advice.ts` gates `adviceSaleDecision` (line 419), so a stale signal cannot move a sale;
- `activeSensors` (`info-sensors.ts:145-158`) and `activeSubscriptions` (`info-subscriptions.ts:123-136`) drop expired hardware/feeds before any fidelity calculation;
- `imageryFresh`/`applyImageryPrescription` (`imagery.ts:88`, 253-270) refuse a stale reading with `PRECONDITION_FAILED`;
- `letterFresh` (`letters.ts:124-129`) and `consultation` freshness checks (`consultation.ts`, `unionRepLabourAdvice`) gate routing and labour advice.

**Verdict:** functional and centralized. No finding.
