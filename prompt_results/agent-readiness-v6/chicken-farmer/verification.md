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

## Enhancement pass

Re-verified against current `src/farmbench` (read/grep only; no bash, no test run, no
dispatcher, no model provider, no lat CLI):

- CHK-A **confirmed**: seeded laying batch still placed at registration
  (`poultry.ts:147-165`); `layerAgeFactor` still 0 below 126 days (`:486-504`),
  consumed by `layerProductionFactor` (`:507-535`) and the tick
  (`livestock-tick-helpers.ts:542-550`).
- CHK-B **confirmed**: planning loop capped by `MAX_POULTRY_BATCHES`
  (`poultry.ts:219-228`) but charge uses `totalEggs` (`:229`).
- CHK-C **confirmed**: status calls `layerLayMultiplier(batch)` without a clock
  (`registry/poultry.ts:249`) while the tick passes `clock`
  (`livestock-tick-helpers.ts:344-347`); `layerAgeFactor` returns 1 without a
  clock (`poultry.ts:490-496`).
- CHK-D **confirmed**: the four names exist only under `latest_plans/archive/`,
  not `lat.md/` (glob).
- NEW-01 **added**: actionable poultry batch alerts (placement, hatch, molt,
  shell, light) omit `enablingTool` although the alert type supports it and two
  other poultry alerts set it (`poultry.ts:723-815`, `observe-views.ts:3414`).
- Molt lifecycle re-checked: `moltDay` is cleared after `MOLT_RECOVERY_DAYS`
  (`poultry.ts:667-683`), so the temporary 0.15 multiplier is not permanent.

Grep/read queries used: `moltDay`; `poultryAlerts`; `advanceHatcheryNight`;
`layerLayMultiplier|layerAgeFactor|layerProductionFactor`;
`setIncubatorEggs|MAX_POULTRY_BATCHES`; glob for
`**/{agent-readiness,remediation-state,code-quality-improvements,navigation}.md`
and `latest_plans/archive/*.md`; direct reads of `poultry.ts` (register, set_eggs,
hatchery, layer program, alerts), `registry/poultry.ts` status slice and
`livestock-tick-helpers.ts` production slice.

Evidence classes: every enhancement-pass claim is **source-verified**; no runtime
evidence was produced. Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new.
