# Stage 3 — Transplants (v4)

## Intended behavior

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.3 require `raise_transplants`/`useTransplantBatch`/`plant_transplants`, batch dating, an expiry window and an establishment bonus consumed by normal planting settlement.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/transplants.ts` defines `TRANSPLANT_CROPS` with `windowDays` (`:19,27,35,43`), `TransplantBatchState.readyThroughDay` (`:61`), computes the expiry from the readiness absolute day (`:139-150`) and rejects expired batches with `TRANSPLANT_EXPIRED` (`:195-196`) — **G12 FIXED**. The establishment bonus is consumed and cleared by `src/farmbench/engine/crop-completion.ts:499-503,642-644` (G12 fixed half since v3). `plant_transplants` is registered and promoted into the text prompt's visible slice (G15).

**Broken/missing.** No transplant mechanic remains open in current source. The batches now have a use-by window, so the v3 "no expiry" defect is closed.

## Fix

None; preserve the `TRANSPLANT_EXPIRED` and bonus-consumption regressions.

## Verdict

Transplants are fully dated, capped and consumed by planting settlement.
