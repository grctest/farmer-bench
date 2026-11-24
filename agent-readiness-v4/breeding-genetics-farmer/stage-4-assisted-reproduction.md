# Stage 4 — Assisted reproduction (v4)

## Intended behavior

`prompts/47` §3.4 requires sync booking and cost, timed-AI conception resolution, and embryo transfer with donor/recipient accounting.

## Current state

**Works (F-F/F-G preserved, BG-09 FIXED).** `schedule_sync_protocol` and `transfer_embryo` are registered, paid and mutate state; `advanceReproductionNight` runs Nightly (`src/farmbench/engine/labor-system.ts:544`) and pending-AI alerts reach observation. Timed AI now has a favorable factor: `HEAT_DETECTION.synchronized = 1.05 > observed = 1` (`src/farmbench/engine/livestock-ration.ts:391-393`), so ovsynch conception (0.714) exceeds plain AI (0.68). Ledger cap 400 aligns with the invariant bound and trims safely.

**Broken/missing.** BG-07 still-open: `transferEmbryo` (`src/farmbench/engine/advanced-reproduction.ts:275-345`) validates only species/recipient state, charges the fee and writes the recipient breeding record — no donor embryo accounting, no superovulation, no sire/dam EPD link. BG-09 residual: `semenSku:'standard'`/`heatDetection:'synchronized'` are hardcoded (`:212-213`), no `sireId`/`semenSku` in schema. BG-11 still-open: `breedable()` excludes `feedlot` (`:99-104`).

## Fix

Add donor embryo inventory/caps and copy donor EPDs/`sireId` into offspring; expose `sireId`/`semenSku`; add `feedlot -> 'cow'` to `breedable()`.

## Verdict

Protocols and timed AI are real and now economically favorable; embryo transfer remains donor-blind.
