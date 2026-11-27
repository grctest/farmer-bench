# Stage 1: Orientation — stone load, rock risk and machine condition

**Auditor question.** Does buildObservation expose stone load, rock-risk zones and machine condition before fieldwork?

## Design claim

The agent must see a stony field and a grounded or worn machine before committing to a harvest order.

## Source-verified evidence

`engine/observe-views.ts:1692-1702` emits `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick` and `stoneBruiseRiskAfterPickPct` from `engine/soil-grading.ts#stoneBruiseRiskPct`/`stoneCeilingByCrop`. Machine condition and `grounded` are emitted at `observe-views.ts:1530-1538` from `machine.condition` and `machine.outOfService`; `engine/observe-alerts.ts:1134-1141` raises a condition-service alert. `engine/state/land-state.ts:82` declares `RockTrapState`, but a `src/`-wide grep finds no observation field for it.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. No field-level stone readout was exercised by the crop-only seed-1 driver; this stage is source-verified.

## Verdict

**PARTIAL — stone load, bruise risk and machine condition are observable; rock-trap engagement is not.**

## Fix

Expose `rockTrap.engaged` and last-damage cost on the machine slice with `enablingTool` for the configuring tool.

