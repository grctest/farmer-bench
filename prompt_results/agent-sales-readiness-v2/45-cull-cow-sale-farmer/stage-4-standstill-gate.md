# Stage 4 — Standstill gate

The persona expects a standstill gate to block an ineligible cull. It does block real sales, but the "unified" gate is called with incomplete context and is invisible in `get_observation` before the mutation.

## What works

- `sellLivestock` checks `arrivalStandstill` directly (`src/farmbench/tools/livestock/registry-livestock.ts:1346-1360`; definition at `src/farmbench/engine/livestock-husbandry.ts:942`), returning `arrival.code` with `daysRemaining` and `reason` and unchanged state. [[lat.md/compliance-trade#Food safety]]
- Quarantine (`registry-livestock.ts:1361-1367`) and withdrawal via `checkLivestockSaleAllowed` (`:1368-1386`) also block with specific codes/data.
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1287`) is called at `registry-livestock.ts:1389` and enforces quarantine, withdrawal, deadstock and (when given `gateContext`) standstill; it also rejects scoped dead individuals (`:1394-1440`).
- The alternative `cull_livestock` outlet calls the unified `livestockSaleGate` (`src/farmbench/tools/registry/animal-care.ts:659-684`), which forwards gate codes and data. [[lat.md/livestock-systems#Disease and health]]

## What is broken or missing for an AI agent

- `sellLivestock` calls `saleGateForHerd` with `(herd, treatments, ticks, animalIds)` but no `gateContext.movements/clockOrdinal` (`registry-livestock.ts:1389`), so its standstill branch (`livestock-cohorts.ts` gate context block) is dead on this path; a separate standalone check (`:1346`) must agree with it. Two owners for one gate can drift.
- `HerdObservation` has no standstill/withdrawal field; only `get_herd_status`/`standstill_status` publish them, so `get_observation` cannot warn the agent before it attempts the sale.
- Gate rejections carry `daysRemaining`/`reason` but no `enablingTool` or `retryAfterDays`, so the agent must infer that waiting (via `advance_one_day`/`end_day`) is the recovery action.

## How to fix

- Pass full `gateContext` from `sellLivestock` and delete the duplicated standalone check; add `standstill`/`withdrawal` views to `HerdObservation` and an `enablingTool`/`retryAfterDays` on each rejection.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock.ts:1346-1440`; `src/farmbench/engine/livestock-cohorts.ts:1287`; `src/farmbench/engine/livestock-husbandry.ts:942`; `src/farmbench/tools/registry/animal-care.ts:659-684`. [[lat.md/livestock-systems#Disease and health]]
- Probe availability: `--seed 1` blocked by EIO; gate blocking is source-verified (v1 observed `STANDSTILL_BLOCK` on a bought herd under a different mount state).
