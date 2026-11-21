# Stage 3 — Transplants: raising, dating, and planting a ready batch

**Agent goal:** raise a high-value transplant batch in the nursery/greenhouse, wait for readiness, and plant it into a field with a capped establishment bonus consumed by normal settlement.

Intent: `lat.md/crops.md#Nurseries and greenhouses`, `lat.md/tool-catalog.md#Crop and animal expansion`.

## Intended behavior

`lat.md/crops.md#Nurseries and greenhouses` says nurseries/greenhouses raise transplants into "bounded, dated batches"; `useTransplantBatch` consumes a ready batch and banks a capped establishment bonus that normal planting settlement already reads. The tools are `raise_transplants` and `plant_transplants` (`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`).

## What works now

- **Profiles, costs and caps are real.** `TRANSPLANT_CROPS` publishes pumpkin (28 d, 12 ¢/cell, +2%), dry bean (21 d, 8 ¢, +1.5%), potato (35 d, 15 ¢, +2.5%), sugar beet (28 d, 10 ¢, +2%); `MAX_TRANSPLANT_BATCHES = 12`, `MAX_TRANSPLANT_CELLS = 20_000` (`src/farmbench/engine/transplants.ts:14-65`). Probe: `raise_transplants {fieldId:'F-001', cropId:'potato', cells:4000}` under a greenhouse → `OK {batchId:'TRANS-0-1', costCents:60000}`; a dry_bean batch cost 8000 ¢.
- **Nursery gating is tighter than in v1.** `raiseTransplants` now requires the field's protected structure to be specifically `nursery` or `greenhouse`, not just any structure (`src/farmbench/engine/transplants.ts:109-114`). The v1 sub-finding that a cold frame qualified is resolved; this is now FIXED.
- **Readiness is date-based and enforced.** `readyAbsolute = absoluteDay(...) + daysToReady` (`src/farmbench/engine/transplants.ts:129-140`); a probe-batch reported `readyDay: 38` (potato) and `readyDay: 27` (dry bean). `useTransplantBatch` rejects before that day with `TRANSPLANT_NOT_READY` (`:180-185`), and removes the consumed batch from state (`:208-213`).
- **The establishment bonus is banked and consumed by ordinary planting settlement.** `useTransplantBatch` writes `field.transplantBonusPct = Math.max(existing, profile.establishmentBonusPct)` (`src/farmbench/engine/transplants.ts:194-201`). At planting completion, `src/farmbench/engine/crop-completion.ts:460` reads it into `establishmentBonusPct({... priorBonusPct ...})` and applies it to yield potential. The 5% cap is invariant-checked (`src/farmbench/engine/state/invariants-foundation.ts:94-95`). This is a genuine cross-system link, not a notice.
- **`plant_transplants` uses the normal work-order path**, inheriting machine/operator and label gates rather than minting a stand directly (`src/farmbench/tools/registry/crop-animal-expansion.ts:463-508`). The v1 quality-clamp crash no longer defeats it: a stand planted under a greenhouse survived six nightly ticks in the seed-1 probe (see [stage 4](stage-4-planting-and-tending.md)).

## What is broken or missing now

1. **No expiry / use-by window (G12, still open).** `useTransplantBatch` checks only "not before ready" (`src/farmbench/engine/transplants.ts:180-185`); there is no upper bound, so a batch stays usable forever. `TransplantBatchState` carries `readyYearIndex`/`readyDay` but no `readyThroughDay` (`:49-56`). **Fix:** add `readyThroughDay` (ready + a profile `windowDays` band) to the batch and reject `TRANSPLANT_EXPIRED` past it; add an alert when a ready batch nears expiry.

2. **`transplantBonusPct` is never cleared (G12, still open).** It is written at `src/farmbench/engine/transplants.ts:197` and read at `src/farmbench/engine/crop-completion.ts:460`, but nothing resets it after harvest/termination. Replanting the same field re-applies the bonus without buying new transplants; only the shared 5% cap limits abuse. **Fix:** clear `field.transplantBonusPct` when the bonus is consumed at planting completion (or at harvest) so each purchase is consumed once.

3. **No greenhouse-transplant profit lever / discovery (G11/G15, still open).** Neither `get_observation` opportunities nor the text prompt's first-200 tool slice names `raise_transplants`/`plant_transplants` (they rank 351/353 at seed 1). An agent relying on the text protocol will not discover the cycle. **Fix:** add a `raise_transplants` lever to `visibleProfitOpportunities` and include expansion tools in the curated prompt list ([stage 1](stage-1-orientation.md), G15).

## Intent vs reality

`lat.md/crops.md#Nurseries and greenhouses` says batches are "bounded, dated" and the "capped establishment bonus ... normal planting settlement already reads." The bound, the cap and the settlement read are real; the "dated" half is only a ready-on date, with no use-by. The cycle works end-to-end now that the protected-yield quality clamp prevents the nightly crash.

**Next:** [stage 4 — planting and tending](stage-4-planting-and-tending.md).
