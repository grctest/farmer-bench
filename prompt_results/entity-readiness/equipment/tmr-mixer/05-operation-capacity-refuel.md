# 05 — Operation, capacity, buffers and refuel

## Scope

Verify the 5 L/h draw, diesel quoting (catalog base, 15 c/L delivery, 2%/5% bulk tiers, 5 L reserve), batch capacity, per-component feed buffers, attach/switch and travel charges, and the refuel path.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted | Evidence |
|---|---|---|---|---|
| Mixing hours | `mix_tmr` | `mixingHours = max(0.25, round(totalKg / 2000 * 100) / 100)`; 2,000 kg/h provisional throughput | `tmrMix.mixingHours` | source-verified |
| Fuel burn | `machineFuelBurnL` (`machinery.ts:1627`) | `hours × 5 L/h × (1 + terrainUplift)` (rate read from catalog `fuel_l_per_hour`, fallback 5) | `tmrMix.fuelBurnL` | source-verified |
| Diesel quote | `dieselQuoteCentsPerL` (`machinery.ts:1499`) | Catalog diesel base (fallback 120 c/L), supply-shock multiplier, macro coupling | `fuelCents` in ledger data | source-verified |
| Delivered price | `deliveredFuelPriceCentsPerL` (`machinery.ts:1453`) | `(base + 15 c/L) × (1 - bulkRate)`; tiers 500 L→2%, 1000 L→5%, no stacking | Ledger posting | source-verified |
| Reserve floor | `fuelBurnAgainstReserve` (`machinery.ts:1568`), `FUEL_TANK_RESERVE_L` 5 | `dry: requested > usable + 1e-9` → `FUEL_RESERVE_LOW` before mutation | `FUEL_RESERVE_LOW_ALERT_CODE` notice when low | source-verified |
| Fuel posting | `fuelConsumptionPosting` (`machinery.ts:1420`) | Debit `fuel`, credit `inventory` | No diesel lot is removed from `state.inventory` (TMR-F07) | source-verified |
| Wagon tank capacity | `TMR_DEFAULT_TANK_CAPACITY_L` 100 (`inputs.ts:127`) | `selected.fuelTankL ?? 100`; persisted as `fuelTankL` only; `fuelCapacityL` not written | `get_machinery_status.fuelTankL` shows the tank, `fuelCapacityL: null` | source-verified |
| Refuel | `refuel` (`machinery-logistics.ts:771`) | **Refuses** when `machine.fuelCapacityL === undefined` and catalog `fuel_capacity_l === null` → `POWER_UNIT_REQUIRED` | Nothing written | source-verified |
| Feed buffers | `state.inventory` lots | Component kg must exist in the named lot; consumed atomically; a missing/short lot aborts before fuel/wear | Source lots debited, `TMR-...` lot created | source-verified |
| `storageCapacityAvailable` | `storage-logistics.ts:925` | Not used by `mix_tmr`; feed is not a storage-structure buffer | — | source-verified |
| Batch capacity | none | `totalKg` is unbounded; no catalog `payload_tons`/`acres_per_hour`; 20,000 kg = 10 h and 50 L | — | source-verified |
| Attach/switch/travel | `ATTACH_SWITCH_HOURS` 0.5, `SWITCH_TRAVEL_KMH` 8 | Not charged in `mix_tmr` (stationary yard mix); `checkMachineConfigure` computes them only for work-order binds | — | source-verified |

## Trace

`mix_tmr` computes burn, checks `fuelBurnAgainstReserve`, applies `applyMachineWear`, posts the fuel and wear entries via `postLedgerEntry`, and stores `fuelTankL = tankAfterL` on the machine. The low-reserve branch adds a `FUEL_RESERVE_LOW` notice and still performs the mix when `dry` is false.

## The refuel dead-end (TMR-F01, High)

1. The wagon is bought with `fuel_capacity_l: null`, so `catalogFuelStamp` stamps no `fuelCapacityL` and no `fuelTankL`.
2. The first `mix_tmr` defaults the tank to `TMR_DEFAULT_TANK_CAPACITY_L = 100` and persists `fuelTankL`, but **not** `fuelCapacityL`.
3. When the usable fuel is exhausted, `mix_tmr` returns `FUEL_RESERVE_LOW` with `enablingTool: 'refuel'`.
4. `refuel` sees `machine.fuelCapacityL === undefined` and catalog `fuel_capacity_l === null` and returns `POWER_UNIT_REQUIRED` ("this implement has no on-board fuel tank; refuel its tractor power unit"). The `tmr_mixer` is `mount: tractor` in the catalog, but `mix_tmr` never binds or burns a tractor's tank.
5. There is no other writer of `fuelTankL` for the wagon. The only remaining recovery is selling the wagon and buying another (the duplicate-equipment guard forbids a second wagon).

The loop therefore stops permanently after the initial ~100 L (≈5 full 7,500 kg batches, or more tiny batches).

## Gate verdicts

- **Exposed:** pass — `mix_tmr`, `refuel`, `get_machinery_status`.
- **Reachable:** pass at first; the refuel continuation is **blocked**.
- **Executed:** pass — fuel/wear are debited and persisted per mix.
- **Effective:** **partial** — the burn and price are real, but the fuel cannot be replenished and the physical diesel lot is not decremented.
- **Observable:** pass — low-reserve notice, `usableFuelL`, `fuelTankL`.
- **Settled:** **partial** — `fuel`/`inventory` posting without a diesel lot draw (TMR-F07).
- **Repeatable:** **fail** beyond ~100 L.

## Findings

- TMR-F01 (High): refuel cannot refill the wagon's virtual tank.
- TMR-F09 (Medium): no catalog tank capacity; handler-only 100 L fallback.
- TMR-F07 (Medium): fuel posting does not consume a diesel lot.
- TMR-F06 (Medium): no batch capacity; unbounded kg per call.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional** (fuel loop dead-ends).
