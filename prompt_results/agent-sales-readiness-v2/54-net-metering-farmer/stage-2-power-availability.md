# Stage 2 - Power availability

- Status: **works** (real gate).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/power-system.ts#powerAvailable` (233), `#generatorUsable`, `#installedAutomationLoadKw`, `#generatorInfrastructureFactor`.

## What works

`powerAvailable` returns true with no power seam, true when the grid is up, and otherwise requires a usable generator whose infrastructure-adjusted kW covers installed automation load. It has many live gate callers:

- `src/farmbench/engine/automation.ts` (asset execution, `:246`, `:565`, `:626`, `:695`, `:759`, `:811`);
- `src/farmbench/engine/automation-assets.ts` (`:285`, `:323`);
- `src/farmbench/engine/diversified-enterprises.ts:1083` (digester build);
- `src/farmbench/engine/herd-work.ts` (vaccine fridge);
- `src/farmbench/engine/farm-security.ts` (powered controls);
- `src/farmbench/engine/scoring.ts:1203` (power-continuity NAV helper);
- `src/farmbench/engine/state/invariants-extra.ts:442` (availability-factor parity).

So it is not a status notice: an outage really pauses automation and powered equipment.

## What is broken

Nothing at this stage.

## Fix

None.
