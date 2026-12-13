# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

- **Prior NEW-01 (tmr_mixer/milking_parlor calibration stamps unconsumed,
  Medium): RESOLVED.** `tmrCalibrationDebitPct` (`calibration.ts:354-357`) is
  stamped on the mixed lot at `inputs.ts:969` and consumed at feed time
  (`tools/livestock/registry-livestock.ts:976-977`); `milking_parlor` overdue is
  read at `registry-livestock.ts:1468-1477`, raising SCC by 120 (`:1673`),
  cutting component/net multipliers by 10% (`:1756-1762`) and emitting a notice
  (`:1964`). The calibrate handler also resets `linerHours` (`machinery-logistics.ts:286`).
- **Prior F1 (dairy bootstrap/milking chains not verified, Low scope note):**
  partially resolved. `dairyBootstrapPath`, `dairyTankTick`, tank dump and outlet
  gating are now traced in gates 1-9; a fixed-seed probe was not authorized.
- **Prior NEW-02 (bulk-tank capacity has two authorities, Low): STILL OPEN**
  as F1. The public action is now `manage_dairy action=bind_tank`
  (`animal-care.ts:1932`), not `attach_tank`.

## Critical

None.

## High

None.

## Medium

None found this pass.

## Low

### F1 - Bulk-tank capacity has two authorities (prior NEW-02)

- **Evidence:** source-verified.
- **Location:** `bind_tank` reports `capacityL: BULK_TANK_CAPACITY_L`
  (`tools/registry/animal-care.ts:1986`, constant at
  `engine/dairy-operations.ts:531` = 2000); collection gates on the bound
  machine's `milkCapacityL` (`tools/livestock/registry-livestock.ts:1566-1582`,
  seeded from the catalog at `tools/registry/machinery.ts:1215`, row
  `equipment.json` bulk tank `milk_capacity_l` 2000); the herd observation falls
  back to the constant (`engine/livestock-tick.ts:1660`).
- **Why it matters:** two numbers claim to be the cap. They agree today, but a
  catalog edit or an upgraded tank makes the advertised figure disagree with
  the enforced one; a machine capacity above the constant silently raises the
  gate.
- **Exact fix:** choose one owner. Either gate collection on
  `BULK_TANK_CAPACITY_L`, or report `machine.milkCapacityL ?? BULK_TANK_CAPACITY_L`
  from `bind_tank` and the observation and document the machine field as the cap.
- **Positive regression:** bind the catalog tank -> both readouts 2,000 L;
  collect at 2,001 L occupancy -> `TANK_FULL`.
- **Negative regression:** a tank whose `milkCapacityL` differs from the
  constant cannot both advertise 2,000 L and enforce the other figure.

### F2 - TMR mixing requires no bound tractor, operator or power unit

- **Evidence:** source-verified.
- **Location:** `mix_tmr` handler (`tools/registry/inputs.ts:780-1010`)
  selects a `tmr_mixer` machine by `equipmentId` and works it directly; the
  catalog row is `mount: "tractor"`, `required_power_hp: 75`,
  `fuel_capacity_l: null` (`equipment.json`, tmr_mixer row), and the handler
  falls back to `TMR_DEFAULT_TANK_CAPACITY_L` (`inputs.ts:988`) because the
  implement publishes no tank.
- **Why it matters:** the mixer's tractor mount, 75 hp requirement and operator
  are not enforced anywhere on this action, and an implement gets a notional
  fuel tank. The mixing hours still wear the implement and burn notional fuel.
- **Exact fix:** require a bound tractor (and operator/owner hours) in
  `mix_tmr` through the same capability verdict, or publish the mixer as
  self-powered with its own tank.
- **Positive regression:** binding a 75 hp tractor + operator -> mix succeeds.
- **Negative regression:** no tractor (or a 40 hp unit) -> `IMPLEMENT_INCOMPATIBLE`
  with `configure_machine`, no wear posted.

### F3 - Liner hours accumulate and reset but drive no consequence

- **Evidence:** source-verified.
- **Location:** accumulated at `registry-livestock.ts:1865-1866`, shown at
  `tools/registry/machinery.ts:816`, reset at `machinery-logistics.ts:286`;
  no reader feeds milk quality. The actual quality consequence is the 180-day
  `calibrationDays['milking_parlor']` clock (`registry-livestock.ts:1468-1477`).
- **Why it matters:** the tool text implies liner wear matters, but only the
  calibration date does; liner hours are display state.
- **Exact fix:** derive the parlor quality debit from `linerHours` (e.g. a
  bounded factor above a liner-hour threshold) or drop the counter and its
  claim.
- **Positive regression:** liner hours above threshold lower components.
- **Negative regression:** a fresh liner set has no debit.

### F4 - Dairy collect picks the first delivered parlor, ignoring the herd binding

- **Evidence:** source-verified.
- **Location:** `registry-livestock.ts:1281-1287` finds the first delivered
  `milking_parlor`; `herd.milkingParlorMachineId` is written after milking
  (`:1888`) and read by the Night tick for parlor condition
  (`livestock-tick.ts:1566-1572`).
- **Why it matters:** with two parlors the herd can be bound to A (condition read
  at Night) while collect works B, so repair/condition truth and milking work
  disagree.
- **Exact fix:** prefer `herd.milkingParlorMachineId` when it resolves to a
  delivered parlor, else the first; or refuse collect when the bound parlor is
  not the selected one.
- **Positive regression:** bound parlor A is the one used and worn.
- **Negative regression:** unbinding/rebinding moves both reads together.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | Low | prior NEW-02, still open |
| F2 | Low | new |
| F3 | Low | new |
| F4 | Low | new |
