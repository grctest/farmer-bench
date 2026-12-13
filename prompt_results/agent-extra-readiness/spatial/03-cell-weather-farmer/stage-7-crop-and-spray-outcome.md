# Stage 7 — Crop and spray outcome

Question: do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have any consumer at all?

## Crop development and yield

- GDD from per-cell temperatures accumulates into `layers.gddAccum` (`grid-tick.ts:846-851`), thermal quality closes into `q_day`, and `q_day` reaches harvest yield through `gridQualityFactorFor` (`src/farmbench/engine/crop-completion-harvest.ts:426-440`, `crop-completion.ts:1412-1425`) and NAV through `zoneCropValues` (`src/farmbench/engine/realism/zone-nav.ts`).
- Per-cell precipitation drives `waterCellTick` and the water quality channel; per-cell hail drives physical quality.

## Spray outcome

- `driftExposure01` **has consumers**: `grid-tick.ts:861` and `:899` pass `driftRetention: 1 - delta.driftExposure01` into `sprayDepositCell`.
- But the consumer is inert in a fresh run: `sprayDepositCell`'s `rateVsLabel` is `layers.sprayDeposit[cellIndex]`, and no live application writes that layer (it is only ever set from its own prior value at `grid-tick.ts:856-863`; restored snapshots can carry a value). With a zero deposit, drift retention changes nothing.
- Zone spray commits never pass wind to `applySprayToZones` (`crop-zone-commit.ts:1424-1433`), so `sprayDriftTransport` is not used there either.

## What is missing

- A live path that turns an applied spray rate into `sprayDeposit`, which is the prerequisite for drift exposure to matter.

## Assessment

Per-cell weather reaches crop quality/yield. Drift exposure is consumed but has no observable effect without a seeded deposit.

Runtime behavior: **not re-probed**.
