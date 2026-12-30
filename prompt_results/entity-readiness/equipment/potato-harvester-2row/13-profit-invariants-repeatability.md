# 13. Profit, invariants and repeatability

## Scope

A source-derived reconciliation of the 365-day life of this harvester, confirmation that state survives a season boundary, and the repeatability of the guard paths. No fixed-seed 365-day run was executed (`runtime-probed` is not claimed); the arithmetic below is `source-verified` from published constants.

## Source-derived economics (single 40-acre potato field, reference seed 1)

| Line | Basis (source) | Cents |
|---|---|---|
| New purchase | `purchase_price_cents` = 6,800,000 | 6,800,000 |
| Lease alternative | `lease_cents_per_month` 153,000 × 12 (`MACHINE_LEASE_MONTHS`) | 1,836,000 |
| 150 hp tractor (needed pair) | `row_crop_tractor_150` `purchase_price_cents` = 7,000,000 (shared across the farm) | 7,000,000 |
| Harvest hours (40 ac at 2 ac/h) | `acres_per_hour` = 2 → 20 h | — |
| Diesel (tractor, 14 L/h × 20 h) | `fuel_l_per_hour` 14; 120¢ + 15¢ = 135¢/L (no 500 L bulk) | 37,800 |
| Wear in one dry in-season pass | `min(5, 20 × 0.5 × 0.1)` = 1 condition point (`applyMachineWear`) | — |
| Custom-hire alternative (40 ac) | `combine_harvest` rate 3,500¢/ac (single published rate) | 140,000 |
| Gross potato crop value (reference) | 400 cwt/ac (stand cap 550) × 40 ac × 1,200¢/cwt | 19,200,000 |

Source-derived conclusion: at 40 acres the engine's own custom-hire arithmetic (140,000¢) is an order of magnitude below ownership (6,800,000¢ + fuel), so small acreage favours hiring — consistent with the prompt's expectation. This is arithmetic on published constants, **not** a runtime profitability result.

## Invariant and persistence checks

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| `assertStateInvariants` after every invoke | `src/farmbench/runner/dispatcher.ts` line 1660 | source-verified | Pass |
| `assertStateInvariants` at tick close | `src/farmbench/engine/tick.ts` line 122 | source-verified | Pass |
| `assertSummaryInvariants` every phase | `tick.ts` line 99 | source-verified | Pass |
| Condition/hours/service survive a year boundary | `MachineState` persisted in `state.machinery`; `machineHoursUntilService` reads engineHours/lastServiceEngineHours; `machineLaidUpForYear` is year-scoped | source-verified | Pass (to verify at runtime) |
| Odometer runs every phase / every ruleset | `applyMachineOdometer` (`machinery-system.ts` 2518) called unconditionally (line 723) | source-verified | Pass |
| Stone/bruise memory survives | `inventory[].bruisePct`, `storageQuality`, `field.fieldHistory`, `harvestSummaries` | source-verified | Pass |
| Second cycle repeatable (idempotent ids) | `allocateWorkOrderId`, `nextMachineId`, once-keyed ledger | source-verified | Pass |
| Guard paths fail safely on repeat | once-keyed ledger `ALREADY_SETTLED`; duplicate-equipment / duplicate-machine guards | source-verified | Pass |
| No double NAV on sale | `scoreFarmRun` sums remaining machines; sold machine removed | source-verified | Pass |
| No mint from caller prices | `ignoredArgs` echo price keys; `spotQuoteForLot` engine quote | source-verified | Pass |

## Technical support vs economic viability

- **Technical support**: partially functional. The full loop can be traced source end to end (catalog → buy/lease → configure 150 hp → order → dispatch → harvest settlement → store → sale/auction → NAV), with the gaps in findings HARV-01..HARV-08.
- **Economic viability**: **not verified**. No fixed-seed 365-day run, no dispatcher probe, and no live model session were executed. The source-derived arithmetic above shows the custom-hire alternative is cheaper at a 40-acre scale, and the used-buy NAV widening (HARV-04) makes used ownership even less attractive on day 1; neither is a measured run result.

## Verdict

**Not verifiable** for profitability/repeatability (no runtime probe). Source-level invariants and persistence look sound, with one open economic defect (HARV-04) and the preflight gap (HARV-02).
