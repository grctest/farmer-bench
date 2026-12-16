# Stage 5 — Truth guard

Question: is the engine's hidden `truth` field absent from every published advice payload?

## What works

- `src/farmbench/engine/info-network.ts#adviceObservation` returns `AdviceObservation` with no `truth` field, and `adviceSource` rows carry no truth (source-verified).
- `advisorAdvice` and `standingRating` return only published scalars and bands.
- Pending advice requests persist `groundedValue` internally, but `src/farmbench/engine/observe.ts`'s `pendingAdvice` projection publishes only `id`, `sourceId`, `signalRef`, `dueAt`, `costCents` and `ownerHours` (source-verified, line ~4204).

## What is broken or missing

- No standing path leaks truth. The separate cross-topic noise reconstruction and the run-seed-bearing advice ids are covered in the honest-advice audit, not here.

## Evidence

- Source-verified: `info-network.ts#AdviceObservation`; `observe.ts` pending projection.
