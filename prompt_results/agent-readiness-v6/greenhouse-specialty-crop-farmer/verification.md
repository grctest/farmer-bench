# Verification - greenhouse specialty crop farmer

## Checked this session (source-verified)

- `src/farmbench/engine/greenhouse-climate.ts` - `enableGreenhouseClimate` (103), `setGreenhouseClimate` (159), `greenhouseDiseaseFactor` (207), `greenhouseDiseaseFactorForDay` (226), energy guard at 305, fault residual at 347-373, `advanceGreenhouseNight` (378), `scoutGreenhouse` (515, charged at 545), service cost guard at 612.
- `src/farmbench/engine/labor-system.ts:544` - Night caller.
- `src/farmbench/engine/automation.ts:846` - protected-structure Night caller.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No fixed-seed protected-cultivation run.
- Transplants, beneficials and postharvest stages were traced from lat.md owners plus registry symbols rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
