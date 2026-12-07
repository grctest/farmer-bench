# Verification record — chicken farmer

## What was verified

- `manage_poultry` is a single provider-visible registry entry with all six actions and both snake_case/camelCase required alternatives in the exported schema (`src/farmbench/tools/registry/poultry.ts:23-151`).
- `advanceHatcheryNight` and `advanceLayerProgramNight` have live Night callers in `src/farmbench/engine/labor-system.ts:503-504`.
- `layerProductionFactor` is consumed by the herd tick (`src/farmbench/engine/livestock-tick-helpers.ts:344-347`, `:542-550`).
- The seeded-batch zero-lay defect (CHK-A) is derivable from `registerPoultryCycle` stamping placement at registration and `layerAgeFactor` returning 0 below 126 days.
- `set_eggs` overcharge (CHK-B) is derivable from the planning loop cap versus the `totalEggs`-based charge.
- Layer/broiler processing maps to `spent-hens`/`meat-chicken` (`src/farmbench/engine/animal-enterprises.ts:149-150`).

## What was NOT verified

- No dispatcher probe, no model provider, no `bun test`, no check chain, no `lat` CLI (not installed). Runtime is **not re-probed**.
- The full availability predicate table (`availableToolsForState`) for every poultry action.
- End-to-end sale settlement and NAV across all outlets.
- Persona economics: no fixed-seed layer/broiler-only margin exists (CHK-01 historical).

## rg / grep queries used

- `layerProductionFactor|poultryCycle|advanceLayerProgramNight|advanceHatcheryNight` (src/farmbench)
- `layerCycle` (src/farmbench)
- `dozen|EGGS_PER|eggs.*12|spent-hens|meat-chicken` (src/farmbench, *.ts)
- glob for `**/{agent-readiness,remediation-state,code-quality-improvements,navigation}.md`

## Evidence summary

| Class | Use |
|---|---|
| source-verified | registry/schema, Night callers, production multiplier, seeding bug, overcharge |
| committed-artifact | `lat.md/livestock.md`, `lat.md/livestock-systems.md` design statements |
| runtime-probed | none |
| historical | CHK-01 open economic item |

## Fixed setup

Seed 42, current ruleset (`realism_v1`, `individual`), opening scenario "standard diversified farm", horizon 365 days.
