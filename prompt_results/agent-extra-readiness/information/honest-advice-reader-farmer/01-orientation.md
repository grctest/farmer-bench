# Stage 1 — Orientation

Question: do `buildObservation` and the info reads surface the published advice sources and the enabling `get_advice` tool before any request?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes an `info` view whose `adviceSources` is built from `PUBLISHED_ADVICE_SOURCES` with id, kind, accuracy, bias, cost, lag, owner hours and `sellsRecommendation` (source-verified, `observe.ts` info view around line 4156).
- The same view sets `enablingTool: 'get_advice'`, and its `pendingAdvice` rows publish only `id`, `sourceId`, `signalRef`, `dueAt`, `costCents` and `ownerHours` (source-verified, `observe.ts` line ~4204). Neither `noise` nor `groundedValue` from `PendingAdviceRequest` is projected.
- Retained reads are listed with a confidence label from published accuracy/bias, never a UI-computed score (`adviceConfidenceLabel`).

## What is broken or missing

- The observation's `adviceReads[].id` is `advice:<raw run seed>:<year>-<day>:<source>:<topic>` because `src/farmbench/engine/info-state.ts#adviceReadId` interpolates the seed. An agent that reads the observation learns the run seed before doing anything (see findings F1).

## Evidence

- Source-verified chain: `observe.ts#buildObservation` → `activeAdviceReads` → `AdviceRead.id` written by `recordAdviceRead` in `src/farmbench/tools/registry/info-advice.ts` line ~723.
- No fixed-seed dispatcher probe was run for this stage; the id construction is a pure string interpolation.
