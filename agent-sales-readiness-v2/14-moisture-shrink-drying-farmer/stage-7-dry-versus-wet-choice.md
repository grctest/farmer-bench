# Stage 7 — Dry-versus-wet choice

Both routes settle real cash: an undried wet lot pays shrink and drying at the elevator, while a dried lot mutates the lot, pays the on-farm drying cost and is charged less (or nothing) at settlement thanks to `dryingFeePaidCents`. What is missing is a published counterfactual proving which route nets more after the drying cost.

## What works

- Wet route: `sell_spot` applies `elevatorScaleShrink` and `elevatorDryingFeeCents` from the lot moisture (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:353,369`) and posts cash through `sellSpotLot` (`:468-489`).
- Dry route: `dryGrainLot` (`src/farmbench/engine/drying.ts:331-370`) charges `estimate.dryingCostCents`, regrades the lot and records `dryingFeePaidCents`; `settle_elevator` credits that record (`src/farmbench/tools/registry/logistics.ts:949-958`), so the elevator fee is charged only once in total.
- `storageCarryVsSpot` (`src/farmbench/engine/elevator.ts:802-830`) publishes a carry-versus-sell decision including shrink and damage, giving the agent a state-derived comparison helper.
- `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` with positive target cash flow (asserted at `tests/unit/runner/p0-driver-evidence.test.ts:63-70`), so wet/dry grain value is not cosmetic at the mechanic level. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-07:** the committed scenario nets `profitCents: -6309` and no dry-versus-wet counterfactual publishes a positive NAV delta; an agent cannot tell whether paying to dry is worthwhile on seed 1.
- **`sell_spot` gap:** the on-farm drying credit is applied only in `settle_elevator`, so the dry route's cash advantage disappears if the agent uses `sell_spot` (F-04 in stage 4).
- `storageCarryVsSpot` has no registered read tool; it is exported but not directly callable from the public surface.

## How to fix

- Publish a dried-vs-wet counterfactual in the reference artifact that nets the drying fee against the avoided elevator charge and the better grade.
- Apply `dryingFeePaidCents` in `sell_spot` too, and expose `storageCarryVsSpot` through a `get_storage_decision` read tool.

## Evidence

Source-verified: `markets-tool-sell-spot.ts:353,369,468-489`; `drying.ts:331-370`; `logistics.ts:949-958`; `elevator.ts:802-830`; `docs/reference/scripted-year-baseline.json`; `tests/unit/runner/p0-driver-evidence.test.ts:63-70`. Runtime probe unavailable (EIO), see folder README.
