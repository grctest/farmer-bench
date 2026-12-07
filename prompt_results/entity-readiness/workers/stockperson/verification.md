# Verification - stockperson

## Evidence setup

- Seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days.
- Runtime **not re-probed** (no harness run authorized).

## Verified from source

- `WORKER_SPECIALTIES.stockperson` label and `minSkill 0.5`; specialty (not role) assignment.
- Specialty gates on health-sensitive care tasks, mutating herd-work sessions and herd-health
  diagnostics.
- `stockOperatorQualified` availability + specialty gate; routine-procedure skill floors.
- BCS history, FEC/drench, trim sessions, quarantine stamp, movement/sale gate, deadstock disposal
  clock and costs.
- Injury/quit/payroll/comp and performance/coaching/autonomy paths.
- Observation of specialty, duty status, standing duties, bedding and care ages.

## Not verified

- Any 365-day run, treatment-cost economics, or second-season persistence.
- Generated fallback schema parity for livestock/workforce tools (minified JSON table not
  inspectable without a shell) - unconfirmed, not found missing.
- Runtime success of any dispatcher path.

## Queries used

- `grep`: `stockperson|WORKER_SPECIALTIES|minSkill`, `bcs|bodyCondition|quarantine|deadstock|dispose`,
  `ppeStatus|PPE_REQUIRED|buy_ppe`, `stockOperatorQualified|ROUTINE_HUSBANDRY_SPECIALTY`,
  `performHusbandryProcedure|routineProcedure`.
- `glob`: engine and registry TypeScript lists, labour catalogue.
- `lat_search` returned no results, so `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/community-welfare.md` and `lat.md/machinery-labor.md` were read directly alongside
  source.

## Evidence-class summary

- source-verified: all matrix rows and all three findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.
