# Stage 5 — Energy cost

Power consumption is a real cash cost: `irrigationEnergyCostCents` is computed from well energy physics and a price, posted by irrigation completion to the utilities account and deducted from `finance.cashCents`. The cost side of the persona's ledger is genuine; only the price provenance and power gate are weak.

## What works

- `irrigationEnergyCostCents` (`src/farmbench/engine/water-rights.ts:434-450`) multiplies `irrigationEnergyKwh` by the electricity price (default `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12`, `:57-58`), with validation and safe-integer checks. [[lat.md/land-water#Water rights]]
- `applyIrrigateCompletion` calls it with the well's `energyKwhPerMl` and pump efficiency (`:1022-1031`) and posts a balanced `utilities`/`cash` entry, recomputing `finance.cashCents` (`:1050-1065`). The call chain reaches back through `src/farmbench/engine/crop-completion.ts` irrigation settlement.
- The engine test suite covers the water/electricity cost path (`tests/unit/engine/crop-identity-water-depth.test.ts`).

## What is broken or missing for an AI agent

- **F-02:** the 12c/kWh price is a literal duplicated from the catalog row, which is itself unorderable and unread at runtime.
- **F-03:** no `powerAvailable` check in irrigation means the cost accrues even during a reported grid outage; an agent cannot use outage awareness to avoid pumping costs.
- There is no "power used vs sold" reconciliation: the utilities debit and the export `other_income` credit (F-01/F-06) live in separate tools with no net-metering statement.

## How to fix

1. Source the price from the catalog/calibration registry and publish it in the observation.
2. Gate irrigation on power availability (F-03).
3. Add a net-metering statement that nets electricity debits against export credits for the season.

## Evidence

`src/farmbench/engine/water-rights.ts:57-58,434-450,899-1031,1050-1065`; `src/farmbench/engine/crop-completion.ts`; `src/farmbench/catalog/data/products/utility.json:10`; [[lat.md/land-water#Water rights]] Probe unavailable (EIO), see F-10.
