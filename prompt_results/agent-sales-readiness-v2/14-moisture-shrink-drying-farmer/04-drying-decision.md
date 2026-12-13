# Stage 4 - Drying decision: `estimateDrying` and `grainGradeAfterDrying`

## What the loop needs

An agent should be able to estimate a dry batch before paying for it, run it, and see the lot regrade and reprice. The decision must be reachable from a tool, and the estimate must be the same math the paid action uses.

## Source trace

- **Estimate:** `src/farmbench/engine/drying.ts#estimateDrying` computes dry-matter-preserving output bushels `q*(100-M)/(100-T)`, points removed, hours, fuel gallons and cost. Callers:
  - `src/farmbench/tools/registry/storage.ts:2202` inside `estimateStorage`, reached by `manage_storage` when `action` is `estimate` (default) - `storage.ts` tool entry at line 2340 dispatches `estimateStorage` at line 2395.
  - `src/farmbench/engine/drying.ts:805` inside `dryGrainLot`, so the estimate and the paid action share one formula.
- **Paid action:** `manage_storage` action `dry_batch`/`dry` -> `dryBatch` (`storage.ts:2377`) -> `planDryerBatch` and `dryGrainLot`. It posts the drying fee to `storage` and cash, burns dryer fuel (a second cash debit), and mutates the lot (`storage.ts` lines ~1300-1450 full batch, ~1500-1660 partial batch).
- **Regrade:** `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` is called by `dryGrainLot` (`drying.ts:856`), by the storage tool after the batch (`storage.ts:1312`, `1587`), by automation (`automation-effects.ts:503`, `559`) and by aeration (`drying.ts:2212`). A `high moisture` lot dried into the safe band reaches `US No. 1`; 15% -> `US No. 2`; 18% -> `US No. 3`.
- **Dryer availability:** `resolveDryer` (`storage.ts:563`) falls back to `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` (500) and 10 available hours when no dryer asset is persisted, and `dryerIsServiced` (line 578) only blocks a persisted, broken dryer. So the dry route is reachable on an opener.

## What works

- Estimate and action are one formula (`dryGrainLot` calls `estimateDrying`), so the quote cannot drift from the charge.
- Drying really regrades and reprices the lot, charges cash, and conserves dry matter (quantity falls to the output bushels).
- A capacity-limited call dries only the accepted slice and leaves the overflow wet with a blended moisture record (`storage.ts` partial path), which is honest.

## What is broken or missing

- There is no single decision view comparing "dry at home" with "sell wet now". `estimateStorage` publishes the drying estimate and capacity, while the wet alternative lives in the sale tools' buyer ranking (`rankHaulDestinations`). The agent must join two tools and, per Stage 3, the observed moisture discount is not the cash formula.
- `dryingTempC` and `exposureHours` are accepted by the schema but echoed as ignored (`ignoredDryerArgs`, `storage.ts:1217-1223`); the real air temperature comes from persisted dryer state (`effectiveDryingAirTempC`). That is correct anti-mint behaviour but should be stated in the tool description.

## Fix

Add a `compare` action to `manage_storage` (or a field on the estimate response) that returns `dryNetCents` (dried value at the current quote minus fee and fuel) versus `wetNetCents` (the Stage 5 shrink/fee settlement at the same quote), both from the shared helpers. Document the ignored args in `manage_storage`'s description.
