# Verification

## What was verified

- Fuel burn is physical: `machineFuelBurnL` (engine/machinery.ts:1458-1489)
  called at machinery-system.ts:414 and inputs.ts:968, with the tank written
  back at machinery-system.ts:528-530.
- Reserve floor is live: `FUEL_TANK_RESERVE_L` (machinery.ts:1298) consumed by
  `fuelBurnAgainstReserve` (1410), `lowFuelReserveObservation` (1375-1391) and
  the activation gate (scheduler/machine-capability.ts:285-300).
- Work gating refuses dry tanks with `FUEL_EMPTY` and `enablingTool: 'refuel'`
  (machine-capability.ts:285-300); a dry mid-pass pauses the order
  (machinery-system.ts:514-520).
- Cost is litres-based, not flat hourly: `postWorkOrderCosts`
  (scheduler/index.ts:1924-2001), called by `runScheduler` (2375-2382).
- Bulk tiers price deliveries (fuel-pricing.ts:15-55) and burn
  (machinery.ts:1276-1287).
- Refuel uses `refuelTank` (machinery-logistics.ts:899, 986) rather than
  re-implementing the clamp.

## What was not verified

- No dispatcher probe, `bun test`, model provider or lat CLI; no fixed-seed run.
- The economic magnitude of reserve management on throughput was not measured.
- 12-F1 was proven by source arithmetic (fractional space vs integer-only
  helper), not by executing a call.

## Queries run

- grep `machineFuelBurnL|refuelTank|FUEL_TANK_RESERVE_L|fuelDeliveryCostCents|runScheduler`
  over `src/farmbench`.
- grep `fuel_expense` and `fuel` over `src/farmbench`.
- grep `function workOrderFuelBurnL|workOrderFuelBurnL`.
- File reads of machinery.ts, machinery-system.ts, fuel-pricing.ts,
  scheduler/index.ts, scheduler/capacity.ts, scheduler/machine-capability.ts,
  machinery-logistics.ts, storage.ts, infrastructure.ts.

## Evidence summary

- `machineFuelBurnL` -> engine/machinery.ts:1458
- `refuelTank` -> engine/machinery.ts:598-628
- `FUEL_TANK_RESERVE_L` -> engine/machinery.ts:1298
- `fuelDeliveryCostCents` -> engine/fuel-pricing.ts:42
- `runScheduler` -> engine/scheduler/index.ts:663
- `postWorkOrderCosts` -> engine/scheduler/index.ts:1924
- `fuelConsumptionPosting` -> engine/machinery.ts:1243

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## Enhancement pass

Re-verified against the current tree:

- 12-F1: `fuelDeliveryCostCents` still rejects non-safe-integer litres
  (`fuel-pricing.ts:46-48`); the yard refuel path still computes a fractional
  `shortfall` from a 2-dp tank and calls it unguarded
  (`machinery-logistics.ts:846-862`, `:897-904`, `:960`, `:984-991`).
- 12-F2: pump purchase still debits `fuel_expense`/credits `cash`
  (`machinery-logistics.ts:876-892`), yard purchase debits
  `fuel_expense`/credits `inventory` (`:1001-1017`), and burn debits
  `fuel`/credits `inventory` (`machinery.ts:1268-1271`,
  `scheduler/index.ts:1964-1986`).
- NEW-01: pump `costCents = fill * price` is unrounded
  (`machinery-logistics.ts:864-865`), while `postLedgerEntry` requires a positive
  safe integer (`ledger.ts:565-568`); `fill` can be fractional because the tank is
  persisted at 2 dp (`machinery.ts:1412`).

Queries/reads used: grep `fuelDeliveryCostCents`, `fuel_expense`,
`fuel_delivery`, `consumeDiesel`, `postLedgerEntry` over `src/farmbench`; reads
of `engine/fuel-pricing.ts`, `engine/machinery.ts`,
`tools/registry/machinery-logistics.ts`, `engine/scheduler/index.ts`,
`engine/machinery-system.ts`, `engine/ledger.ts`.

Could not re-verify: any runtime refuel/burn/ledger observation (no dispatcher
probe authorized; runtime not re-probed). The economic magnitude of reserve
management remains unmeasured.

Evidence-class summary: 12-F1, 12-F2 and NEW-01 are **source-verified**
(source arithmetic for NEW-01); none are runtime-probed. Counts: confirmed 2,
corrected 0, invalidated 0, new 1.
