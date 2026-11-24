# Stage 3 — Planting execution (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.3 asks for planting work orders that bind machines/operators and settle a stand with seedbed/establishment factors.

## Current state

**Works (source-verified, runtime not re-probed).** `plant_field` binds a runnable machine and `W-owner`, returns an active order and settles a `cropStand`; GDD accrues and stage advances (PW-11). The bind-or-queue and seed-consumption guards are present (`src/farmbench/tools/registry-work-order-planting.ts:727-773` region). Establishment now prices seed-lot quality and completion-time germination (`src/farmbench/engine/crop-completion.ts:519-549`), and the calibrated soil-temp gate is live on the zoned path (`src/farmbench/engine/crop-zones.ts:325`).

**Broken/missing.** PW-03 (High): order-day `predictedSeedQuality` is returned in tool `data` (`registry-work-order-planting.ts:920-938`) but not stored on the effect, so settlement may re-evaluate a cold completion day (`crop-completion.ts:527-549`). Root crops are hard-blocked with `COLD_SEEDBED_ZERO_YIELD` (`:749-762`), but other crops are only warned (`:732-743`). PW-04 (Medium-High): no `intendedPlantingDay` seam, so timing is priced from the completion day (`crop-completion.ts:500-518`).

## Fix

Store predicted seed quality and intended planting day on the effect; consume them at settlement. Exact fixes in `findings-and-fixes.md`.

## Verdict

Planting settles a real stand; the booked-date decision is not carried through to settlement.
