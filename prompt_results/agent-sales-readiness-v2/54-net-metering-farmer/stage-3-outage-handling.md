# Stage 3: Outage handling — The net-metering farmer

**Stage verdict: works.** Reporting an outage persists a real gate with economic consequences; nightly generator fuel burn is a separate cost path.

## Intent from the design docs
`lat.md/land-water.md#Farm utilities` describes outages and standby generation. The prompt asks whether `reportGridOutage` and `advancePowerNight` mutate state economically.

## What the current source actually does
- **runtime-probed:** `report_grid_outage {days:3}` -> OK; the next export attempt is refused with `reason:"grid_down"` and `enablingTool:"get_power_status"`, proving the outage is persisted state, not a notice.
- **source-verified:** `src/farmbench/engine/power-system.ts#reportGridOutage` (`:167`) writes the outage record; `#advancePowerNight` (`:232`) burns generator fuel and posts the fuel cost; `#generatorNightFuelLitres` and `#lowGeneratorReserveAlert` supply the quantities.
- **source-verified:** the outage tool is exposed at `src/farmbench/tools/registry/operations.ts:969`; the nightly driver calls `advancePowerNight` from the simulation clock (owner exposure gated).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54.ts`
- Seed: `1`
- Observed ledger delta: cash 0 on report; subsequent export blocked (no phantom credit)
- Source symbols inspected: `src/farmbench/engine/power-system.ts#reportGridOutage`, `#advancePowerNight`, `src/farmbench/tools/registry/operations.ts#report_grid_outage`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
