# Stage 5 - Energy cost of pumping

Persona move: "irrigating a field should cost electricity - does the engine actually debit cash, and is it tied to power state?"

Docs consulted: `lat.md/land-water.md#Water rights`, `lat.md/land-water.md#Irrigation timing`, `lat.md/finance.md#Ledger`, `lat.md/crop-operations.md#Operation handlers`.

## What works

- `irrigationEnergyKwh` converts applied depth x acres into litres (`LITRES_PER_ACRE_MM = 4,046.8564224`) and divides by pump efficiency (clamped 0.05..1) at the well's `energyKwhPerMl` (default 1.8) - `src/farmbench/engine/water-rights.ts` (`:873-889`).
- `irrigationEnergyCostCents` prices the kWh at the supplied electricity rate (default 12 c/kWh) in whole safe-integer cents - `water-rights.ts` (`:892-908`).
- The irrigation completion path computes the real kWh and cost from the order's acres, the field's well and the water right's persisted `energyCostCentsPerKwh` (`water-rights.ts`, `:1913-1932`), records them on the persisted `IrrigationEventState` (`:1938-1947`), and posts a balanced `utilities` debit / `cash` credit through `postLedgerEntry` (`:2073-2080`). This is a real cost, not advisory.
- The water status tool projects the same cost before ordering - `src/farmbench/tools/registry/water.ts` (`:261-272`), using the same `irrigationEnergyCostCents`.
- Caller-supplied electricity price keys are echoed as ignored (`registry/water.ts`, `:363-365`), so the caller cannot set the tariff.

## What is broken or missing

1. **Cost-only, no power coupling.** The debit posts even when `powerAvailable(state)` is false (no grid and no generator). `water-rights.ts` has no power import at all; the pump gate is only failed well/pump assets (`field-work-irrigation-gates.ts`, `:41-46`; `infrastructure-assets.ts#pumpDependentOrdersGate`, `:2674-2707`). The agent pays for electricity it physically could not have received.
2. **No netting or meter.** Pumped kWh are not written to the power export meter or any consumption meter; `IrrigationEventState` is a water-side record only. There is no surplus calculation against farm load, so a farm that generates power cannot offset pumping.
3. **Three tariffs.** The right carries 12 or 11 c/kWh from `water.json` (`:11`, `:22`), the power seam uses 8 (`power-system.ts`, `:57-60`), and `utility.json` says 12 (`:9`). The same kWh has three prices depending on the path (F54-M3).
4. **The cost is not levelized by power source.** A solar-powered pump and a grid pump pay the same tariff; the `energyKwh` formula has no source term beyond the well's efficiency.

## Fix

- Read power state at irrigation settlement: refuse (or post a `POWER_UNAVAILABLE` notice) when `!powerAvailable(state)`, and offer `refuel_generator`/`buy_automation` as enabling tools.
- Route the tariff through one authority - preferably `catalogPowerPrices` fed by `utility.json` - so irrigation, power export and energy-contract revenue agree.
- If net metering is intended, record pumping kWh on the farm meter so on-farm consumption nets against generation before export; today the export share is a fixed 50% of generation.

## Evidence summary

- Works: `water-rights.ts#irrigationEnergyCostCents` -> `settleIrrigationOrder` (`:1913-1932`) -> `postLedgerEntry` `utilities`/`cash` (`:2073-2080`); `registry/water.ts` status quote (`:261-272`).
- Gap: no `powerAvailable` read; no meter/netting; three tariffs.
