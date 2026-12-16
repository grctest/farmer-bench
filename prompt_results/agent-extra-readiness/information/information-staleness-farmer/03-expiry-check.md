# Stage 3 — Expiry check

Question: does `infoNotExpired` gate whether a record is still usable, and is it consulted live?

## What works

- `src/farmbench/engine/info-state.ts#infoNotExpired` is inclusive on the expiry day (source-verified, lines 328–337).
- Live consumers: `activeAdviceReads` and `staleRead` (advice), `activeSensors` (`info-sensors.ts`), `activeSubscriptions` (`info-subscriptions.ts`), `imageryFresh` (`imagery.ts` line 95), and consultation reply expiry (`consultation.ts` lines 478–498). `applyImageryPrescription` refuses an expired order with `PRECONDITION_FAILED` and `enablingTool: 'order_imagery'` (`imagery.ts` lines 274–284) before writing any zone factor.
- A stale advice read referenced by id returns `STALE_ADVICE` before any charge (`info-advice.ts` lines 291–302).

## What is broken or missing

- Nothing at this stage; expiry is checked before use on every traced path.

## Evidence

- Source-verified: call sites listed above.
