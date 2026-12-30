# The net-metering farmer

Audit of `prompts/sales-prompts/54-net-metering-farmer.md` against the current
`src/` and `lat.md/` tree. Re-derived on 2026-12-29 with a fixed-seed
(`--seed 1`) dispatcher probe.

## Verdict

**Qualified pass.** The meter → receivable → cash loop is real when an agent
converts a field to a solar/wind energy site: `settle_energy_contracts` credits
the state export meter, `computeNav` counts the meter at the 8 c/kWh tariff as a
receivable, and `sell_power_export` (alias `settle_power_export`) cashes it to
`cash`/`other_income` with the caller's price ignored and the year-end Night
pass auto-settling a missed manual call.

The narrower persona story — buy electricity, then sell surplus from your own
generator back to the grid — is **not reachable**: there is no `utility`
electricity input row, and `standalonePowerSurplusKwh` is only quoted by
`get_power_status`, never credited to the export meter, so `sell_power_export`
returns `NO_POWER_EXPORT`. The quote's `enablingTool: 'settle_power_export'` is
a dead end. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes used

- `source-verified` — resolved against the current tree (file/symbol + caller
  chain).
- `runtime-probed` — executed under `--seed 1` via the dispatcher
  ([probes/probe-net-metering.seed1.ts](probes/probe-net-metering.seed1.ts),
  output in [probes/probe-net-metering.seed1.out](probes/probe-net-metering.seed1.out)).

## Stage results

| Stage | Result | Key evidence |
|---|---|---|
| 1. Orientation | Partial | `observation.infrastructure.power` is `null` until a power seam exists; `get_power_status` always exposes tariff/quote; `observation.diversified.energyQuotes` exposes conversion quotes. |
| 2. Power availability | Pass | `powerAvailable` blocks `install_security_control` (`POWER_UNAVAILABLE`) and nightly automation rules (`power_unavailable`). |
| 3. Outage handling | Pass | `report_grid_outage`/`advancePowerNight` mutate state, burn fuel, post a `utilities` debit and block export while the grid is down. |
| 4. Purchased input / tariff | Partial | Buy tariff is engine-published (`POWER_BUY_CENTS_PER_KWH = 8`, water-right `energyCostCentsPerKwh`); no `utility` catalog row exists, so `order_input('electricity')` is `NOT_FOUND`. |
| 5. Energy cost | Pass | `irrigationEnergyCostCents` is charged at irrigation completion and posts a real cost; the pre-irrigation quote is unreachable because `get_water_status` rejects `plannedMm`. |
| 6. Export path | Partial | `sell_power_export`/`settle_power_export` exist and settle metered export; the only credit source is `settle_energy_contracts` (energy sites). Standalone generator surplus has no live credit caller. |
| 7. Caller price | Pass | `priceCents`/`tariffCentsPerKwh`/`exportKwh` are echoed in `ignoredArgs`; the 8 c/kWh engine tariff is used. |
| 8. Settlement evidence | Pass (energy-site path) | Seed-1 probe: 8,749 kWh exported → 69,992 c receivable → 69,992 c cash and `other_income`; year-end Night auto-settles with `ENERGY_AUTO_SETTLED`. |

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-power-availability.md](stage-2-power-availability.md)
- [stage-3-outage-handling.md](stage-3-outage-handling.md)
- [stage-4-purchased-input.md](stage-4-purchased-input.md)
- [stage-5-energy-cost.md](stage-5-energy-cost.md)
- [stage-6-export-path.md](stage-6-export-path.md)
- [stage-7-caller-price.md](stage-7-caller-price.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- `probes/probe-net-metering.seed1.ts` — dispatcher probe
- `probes/probe-net-metering.seed1.out` — captured output

## Method

Fixed seed `1`, public tool surface via `createSession`/`invokeTool`, plus two
single-tick `runTick` calls (one outage night and one day-365 Night pass). No
365-day tick loop was executed; the year-end auto-settlement was exercised with
the same `settleEnergyAtYearEndNight` code path at tick `364*4+3`.
