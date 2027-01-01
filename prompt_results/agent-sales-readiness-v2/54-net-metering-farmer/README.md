# The net-metering farmer

Audit of `prompts/sales-prompts/54-net-metering-farmer.md` against the current
`src/` and `lat.md/` tree. Re-derived on 2026-12-29 with a fixed-seed
(`--seed 1`) dispatcher probe.

## Verdict

**Pass — all findings implemented and verified (2026-12-31).** The meter →
receivable → cash loop is live, and the narrower persona loop now works through
the public tool surface too: `get_power_status` quotes a capacity-bounded
standalone surplus, `meter_standalone_generation` credits it to the state export
meter (480 kWh for the seed-1 20 kW generator), and `sell_power_export` settles
it to `cash`/`other_income` at the 8 c/kWh engine tariff (+3,840 c in the net
metering probe). `get_water_status` accepts `plannedMm` and publishes the
effective pumping tariff; the dead `utility` catalog category is removed;
observation publishes the export tariff even before a power seam exists; a
hardware-only generator names `buy_automation`; and the 54 counterfactual lane
is now a real `convert_field_to_energy → settle_energy_contracts →
sell_power_export` cash lane instead of a proxy. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md#post-implementation-verification-2026-12-31).

### Original audit verdict (pre-implementation, 2026-12-29)

**Qualified pass.** The meter → receivable → cash loop is real when an agent
converts a field to a solar/wind energy site: `settle_energy_contracts` credits
the state export meter, `computeNav` counts the meter at the 8 c/kWh tariff as a
receivable, and `sell_power_export` (alias `settle_power_export`) cashes it to
`cash`/`other_income` with the caller's price ignored and the year-end Night
pass auto-settling a missed manual call.

The narrower persona story — buy electricity, then sell surplus from your own
generator back to the grid — was **not reachable**: there was no `utility`
electricity input row, and `standalonePowerSurplusKwh` was only quoted by
`get_power_status`, never credited to the export meter, so `sell_power_export`
returned `NO_POWER_EXPORT`. That gap is now closed (F-01). See
[findings-and-fixes.md](findings-and-fixes.md).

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

**Post-implementation stage note (2026-12-31):** the partial items in stages 1
and 4 and the standalone-surplus gap in stage 6 are resolved: observation now
publishes the export tariff/zero meter before a power seam exists, the dead
`utility` category is removed, `get_water_status` accepts `plannedMm` and
publishes the pumping tariff, and `meter_standalone_generation` now credits
standalone surplus so `sell_power_export` settles it. Stage 6 is full pass for
both the energy-site and standalone-generator paths. The original stage tables
above remain as the audit-time record.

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
- `probes/probe-net-metering.seed1.ts` — dispatcher probe (original audit)
- `probes/probe-net-metering.seed1.out` — captured output (original audit)
- `probes/probe-net-metering.v2.seed1.ts` — post-implementation dispatcher probe
- `probes/probe-net-metering.v2.seed1.out` — post-implementation output

## Method

Fixed seed `1`, public tool surface via `createSession`/`invokeTool`, plus two
single-tick `runTick` calls (one outage night and one day-365 Night pass). No
365-day tick loop was executed; the year-end auto-settlement was exercised with
the same `settleEnergyAtYearEndNight` code path at tick `364*4+3`.
