# Stage 5 — Burn accounting

Persona question: do work-order hours map to fuel burn (with terrain/calibration/weight uplift), reserve draw, dry-order pause and ledger cost, and can a machine without `fuelTankL` evade the regime?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | burn helpers in `machinery.ts`; `postWorkOrderCosts` (`scheduler/index.ts:1924`) |
| Reachable | Pass | work orders with machine + hours |
| Executed | Pass (source-verified) | `advanceHerdForTick` is unrelated; machinery system consumes burn (`machinery-system.ts:414-426,936`) |
| Effective | Pass | uplift applied; reserve floor enforced; dry pauses |
| Observable/recoverable | Pass | low-reserve alert; dry-order pause |
| Settled/durable | Pass (source-verified) | balanced `fuel`/`inventory` or `fuel`/`cash` posting |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `start_work_order`/scheduler; no direct burn tool.
- **Registration/availability:** scheduler path.
- **Handler/engine:** `machineFuelBurnL` (`machinery.ts:1458`) = hours × rate plus uplift; `machineWeightFuelUpliftPct` (`:1218`) has live callers (`:2502,2534`, `machinery-system.ts:1016`); `fuelBurnAgainstReserve` (`:1399`) draws only above 5 L and reports `dry`; `postWorkOrderCosts` (`scheduler/index.ts:1924`) prices at `dieselQuoteCentsPerL` (`:1932`) then `deliveredFuelPriceCentsPerL` (`:1953`) and posts a balanced entry (`:1959-1990`).
- **Scheduler/Night caller:** scheduler cost posting; machinery system consumes burn.
- **Persisted state/invariants:** tank never below reserve; dry order paused.
- **Observation/alert:** `lowFuelReserveObservation`; `FUEL_RESERVE_LOW`.
- **Ledger/NAV:** `fuel` expense debit; cash or inventory credit.
- **Source symbols:** `machineFuelBurnL`, `machineWeightFuelUpliftPct`, `fuelBurnAgainstReserve`, `postWorkOrderCosts`.
- **Evidence class:** source-verified.

## Notes

Machines without `fuelTankL` fall to the non-regime branch in `postWorkOrderCosts` (single cash credit) per the function's sync comment (`scheduler/index.ts:1918-1923`); whether that is an evasion or a legacy compatibility path depends on catalog `fuel_capacity_l` being non-null for power units, which was not fully traced.
