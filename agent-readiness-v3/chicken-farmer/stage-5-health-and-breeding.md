# Stage 5 — Health and breeding

## Intended behavior

`lat.md/livestock-systems#Disease and health`: vaccination prevents disease, `recordTreatment` and `checkLivestockSaleAllowed` enforce withdrawal, and `withdrawalTicksRemaining` gates sale on the longest outstanding course. `lat.md/compliance-trade#Food safety` adds residue tests and lot traceability. `lat.md/livestock-systems#Herd-work days` and `lat.md/machinery-labor#Shop, parts and preventive maintenance` expose herd-work and shop seams.

## What works now

- `manage_livestock({action:'treat', product:'antibiotic', doseMlPerHead:5, route:'oral', durationDays:5})` on seed 1 returned `OK`, `treatmentId: TRT-H-001-0`, `withdrawalTicks: 48`, `doseAssessment: 'on_label'`. The treatment record appears on the herd with `startedTick` and `withdrawalTicks` (`treatLivestock` at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:874-...`, action table at `:1392`).
- **A treated bird cannot be sold early.** Seed-1 probes: `send_to_processing({species:'layer', headCount:5})` → `WITHDRAWAL_BLOCKED`, `withdrawalTicksRemaining: 48`; `process_livestock({headCount:5, product:'spent-hens'})` → `WITHDRAWAL_BLOCKED`, `withdrawalTicksRemaining: 47`. Gates are `checkLivestockSaleAllowed` (`src/farmbench/engine/livestock-health.ts:88`), `withdrawalTicksRemaining` (`:62`), `saleGateForHerd`, and their callers at `src/farmbench/tools/registry/markets.ts:1426-1437` and `src/farmbench/tools/registry/animal-care.ts:826-850` (CF-4 fixed).
- `husbandry_task({task:'vaccinate', pathogen:'respiratory'})` works and routes through `vaccinateHerd` with a vaccine cold-chain efficacy reading (`src/farmbench/tools/registry/animal-care.ts:253-275`).
- Sale-side residue testing is wired: `residueTestRequired`, `residueTestOutcome`, `matchingWithdrawalActive` and `herdWithdrawalActive` (`src/farmbench/engine/food-safety.ts:41,46`) are called by `sellLivestockProduct` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:263-337`, with a failed test producing `RESIDUE_REJECTED` and a violation record.
- `manage_herd_work status` and `manage_shop status` are reachable; `manage_shop` tracks parts, jobs and bay hours (`src/farmbench/tools/registry/shop.ts#shopToolEntries`).

## What is broken or missing now

- No new health/withdrawal defect was reproduced. The v1 withdrawal bypass and the v2 "processor ignores withdrawal" finding are closed in both processing paths.
- Egg withdrawal is handled at production rather than sale: the sales handler notes "Egg/milk withdrawal already blocks production" (`registry-livestock-sales.ts:263-265`), while a treated-herd egg lot can still be sold subject to a residue test. This is consistent with `lat.md/compliance-trade#Food safety` (a seeded buyer test may catch residue) and is not an early-sale bypass of a treated *bird*.
- Breeding actions (breeding windows, sync protocols, embryo transfer) are out of scope for a poultry-only strategy; layers and broilers have no breeding enterprise path.

## Exact fixes

- None required for the core loop. Preserve the regression tests that assert treat → `WITHDRAWAL_BLOCKED` → advance → `OK` for both `send_to_processing` and `process_livestock`.
- Optional advisory: make the egg-withdrawal rule explicit in `lat.md/compliance-trade#Food safety` so agents know the gate is at collection, not at `sell_product`.
