# Stage 3 — Transplants

## Intent and design references

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.3 requires nursery/greenhouse raising, ready/expiry dating, `plant_transplants`, and a capped establishment bonus consumed by normal planting. Design references are `lat.md/crops#Nurseries and greenhouses`, `lat.md/tool-catalog#Crop and animal expansion`, and `lat.md/scheduler#Work orders`.

## Public route and prerequisites

- `raise_transplants` and `plant_transplants` are registered in `src/farmbench/tools/registry/crop-animal-expansion.ts:606-688`, both `phase: 'M/A/E'`.
- `raiseTransplants` requires a `nursery` or `greenhouse`, validates 1–20,000 cells, enforces 12 retained batches and posts `seed`/`cash` (`src/farmbench/engine/transplants.ts:103-178`).
- `useTransplantBatch` requires the batch's own field, readiness, expiry and an unoccupied field; it removes the batch and banks `transplantBonusPct` (`transplants.ts:180-228`).
- Normal planting settlement reads the bonus and clears it (`src/farmbench/engine/crop-completion.ts:566-570`, `:712-729`).

The dated expiry and capped bonus-consumption halves of prior G12 are fixed.

## Full-field scale mismatch

`plant_transplants` calls `createPlantingWorkOrder` with only `fieldId`, `cropId` and `seedUnits: batch.cells` (`crop-animal-expansion.ts:650-668`). Standard planting defaults to the whole field and rejects any other acreage (`src/farmbench/tools/registry-work-order-planting.ts:387-393`). Population is `min(1, seedUnits / (crop seed rate × field.acres))` (`registry-work-order-planting.ts:447-452`).

The canonical opening field is 40 acres (`src/farmbench/engine/scenario.ts:431-446`). Therefore:

| Transplant crop | Catalog rate for 40 ac | Max batch cells | Best possible population factor |
|---|---:|---:|---:|
| Pumpkin | 60 lb | 20,000 | 1.0 |
| Potato | 88,000 lb | 20,000 | 0.2273 |
| Dry bean | 4,200,000 seeds | 20,000 | 0.00476 |
| Sugar beet | 2,200,000 seeds | 20,000 | 0.00909 |

Sources: `TRANSPLANT_CROPS` (`transplants.ts:14-47`), crop seed-rate catalog rows, and `MAX_TRANSPLANT_CELLS` (`transplants.ts:69-71`). The table is source-derived arithmetic, not a yield forecast.

A 0.5-acre nursery or 1-acre greenhouse does not create a 0.5/1-acre plantable field. The structure footprint is ignored, so three of four advertised transplant crops are structurally incapable of a normal full-field establishment.

## Queueing and payment defects

1. **Queued transplant loses its bonus.** `plant_transplants` returns immediately unless `createPlantingWorkOrder` returns `OK` (`crop-animal-expansion.ts:669`). A `QUEUED` order persists without consuming the batch. The existing pending order then blocks a new planting attempt with `FIELD_CROP_WORK_PENDING` (`registry-work-order-planting.ts:377-385`). The agent must infer that it should cancel and retry; otherwise the order completes without the transplant bonus.
2. **Seed is charged twice.** Raising already debits `seed` for cells (`transplants.ts:131-159`). The normal planting path then consumes matching seed inventory or posts the provisional seed expense (`registry-work-order-planting.ts:481-526`, `:865-941`). No “seed already paid” flag is passed.
3. **Batch IDs collide.** IDs use `TRANS-${yearIndex}-${batches.length + 1}` (`transplants.ts:142-144`), while consumption removes an entry (`:223`). After a consumption, a new batch can reuse the ID of a retained batch. `assertExpansionState` checks count and basic fields but not uniqueness (`src/farmbench/engine/state/invariants-extra.ts:137-150`).
4. **Expired batches are retained indefinitely.** They remain in the 12-batch cap and continue producing expiry alerts (`transplants.ts:230-257`).
5. **Bonus is not crop/order-bound.** The field stores only a percentage (`transplants.ts:204-213`); cancellation, termination or a different later crop can inherit it until some planting completes.

## Capacity and work-order interaction

Planting auto-binds a serviceable machine/operator or queues through `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1447-1527`). This is preferable to charging an unrun proposal, but `plant_transplants` does not bind the batch to the resulting order. Scheduler capacity is otherwise real: crew and fleet derive from state (`src/farmbench/engine/scheduler/capacity.ts:79-109`).

## Observations and invariants

`manage_greenhouse status` exposes transplant alerts (`greenhouse.ts:140-145`), and `Observation.transplants` reports batch/ready counts (`src/farmbench/engine/observe-views.ts:2047-2059`). It does not expose batch IDs, crop, remaining cells or use-by date. The invariant does not validate `readyThroughDay` or unique IDs.

## 365-day feasibility

Pumpkin is the only transplant crop whose cell count can fill the canonical field, but pumpkin has no harvest implement (V5-G01). Potato is the only plausible high-gross protected/direct crop, but its best transplant population factor is 0.2273 before other establishment losses. Dry bean and sugar beet are effectively unreachable through the transplant path on the opening field. A nursery-potato year can instead use normal seed and a purchased specialist harvester, but that bypasses the requested transplant loop.

## Exact fixes

- **V5-G06:** add protected-bed/zone acreage to planting and harvest, or split protected area into its own field. Scale target seed/cells to planted acres and enforce `coveredAcres`.
- **V5-G14:** attach `batchId` to the work-order effect, consume the batch and bank the bonus transactionally when the order is accepted/activated, and skip ordinary seed charging. A queued order must retain the bonus through eventual completion or cancellation.
- **V5-G15:** use a monotonic sequence ID independent of retained-array length; enforce uniqueness and full date validation in `assertExpansionState`; prune expired batches; store crop/batch/expiry with the bonus and clear it on cancel/terminate/year rollover.
- **V5-G16:** include batch id, crop, cells, ready/expiry dates and linked order in status/observation output.

## Stage verdict

**Not fully functional.** Raising and expiry checks work, but the public transplant path cannot service the canonical field for three advertised crops and has queue, double-payment and identity defects.
