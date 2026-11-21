# Stage 3 — Transplants

**Intended behavior (design).** `lat.md/crops.md#Nurseries and greenhouses` states that nurseries/greenhouses raise transplants into bounded, dated batches and that `useTransplantBatch` consumes a ready batch and banks a capped establishment bonus already read by normal planting settlement. `lat.md/tool-catalog.md#Crop and animal expansion` registers `raise_transplants` and `plant_transplants`.

## What works now

- **`raise_transplants` — exposed, reachable, functional.** Registered at order 153 in [`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`], `phase: 'M/A/E'`. [`src/farmbench/engine/transplants.ts#raiseTransplants`] gates on a real nursery/greenhouse structure (`:109-114`), validates cells (1–20,000) and the 12-batch cap, charges `cells × costPerCellCents` to the `seed` ledger account, and mints a dated batch. Probe on a greenhouse field: `OK {"batchId":"TRANS-0-1","costCents":15000}` and the batch `{cropId:'potato', cells:1000, readyYearIndex:0, readyDay:38}` (day 3 + 35 `daysToReady`).
- **`plant_transplants` — exposed, reachable, functional.** Order 154; it builds a normal planting work order for the batch's crop/cells and then consumes the batch through `useTransplantBatch` (`:632-657`). This means the transplant path goes through the same `applyCropWorkOrderCompletion` settlement as ordinary planting rather than minting a shadow stand.
- **Batch readiness is enforced.** `useTransplantBatch` rejects before `readyDay` with `TRANSPLANT_NOT_READY` ([`transplants.ts:180-185`]) and requires an unoccupied field (`:189-191`).
- **Establishment bonus is real and now consumed/cleared (G12, PARTIAL — fixed half).** `useTransplantBatch` banks a capped-per-crop `establishmentBonusPct` on the field (`:192-201`, max 0.05 by invariant). [`src/farmbench/engine/crop-completion.ts:499-503`] reads `field.transplantBonusPct` as `priorBonusPct` when computing the establishment bonus, and `:642-644` destructures it out of the field so it is cleared when the bonus is applied. This resolves the v2 "bonus never cleared" finding.

## What is broken or missing now

- **No transplant use-by window (G12, PARTIAL — open half).** `TransplantBatchState` ([`src/farmbench/engine/state/field-state.ts` / `transplants.ts:49-56`]) has only `readyYearIndex`/`readyDay`; `useTransplantBatch` checks only a lower bound (`:180-185`). A batch raised on day 1 remains usable on day 365, and there is no near-expiry alert.
- **Frost gate can still block transplanting under cover (G9).** `plant_transplants` delegates to `createPlantingWorkOrder`, which evaluates `frostPlantingGate` from the open-field forecast with no protected buffer (Stage 4). A covered potato batch can still return `FROST_RISK` without an explicit override.
- **Potential double seed charge when matching seed inventory exists (advisory).** `plant_transplants` passes `seedUnits: batch.cells` into `createPlantingWorkOrder` (`crop-animal-expansion.ts:632-640`), which consumes matching seed inventory when present (`registry-work-order-planting.ts:327-353`) in addition to the cell cost already paid at `raiseTransplants`. If the agent also holds seed for that crop, the transplant can be paid for twice; with no seed inventory the normal provisional seed cost applies. Not reproduced as a blocker in the seed-1 probe.

## Exact fixes

1. **G12:** add `windowDays` to each `TRANSPLANT_CROPS` profile and a `readyThroughDay` to `TransplantBatchState` in [`src/farmbench/engine/transplants.ts`]; reject `TRANSPLANT_EXPIRED` past it in `useTransplantBatch` and emit a near-expiry alert through `transplantAlerts` (see Stage 1 fix).
2. **G9:** thread `frostBufferC(field)` into the planting frost gate as described in Stage 4, so `plant_transplants` on a protected field is not forced to override.
3. **Advisory:** pass a explicit "seed already paid" flag from `plant_transplants` so `createPlantingWorkOrder` skips seed-inventory consumption for transplant batches.
