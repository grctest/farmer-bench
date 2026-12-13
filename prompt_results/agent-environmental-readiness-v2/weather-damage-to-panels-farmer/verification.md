# Verification

Method, evidence classes and what was deliberately not run for this audit.

## Method

- Read-only inspection of `/workspace/farmer-bench` (`src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, dispatcher probe, test suite, check chain or model provider (batch rules). Fixed setup if runtime were used: seed 1, current ruleset, standard opening, 365 days. Not executed - **not re-probed**.

## Evidence per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| WD-01 | source-verified | yes - `events.ts:1183-1204`; `infrastructure-assets.ts:1308-1396`; `diversified-enterprises.ts:752-765` |
| WD-02 | source-verified | yes - `infrastructure-assets.ts:112-119`; `events.ts:991-1003,1055-1063,1181-1204` |
| WD-03 | source-verified | yes - `calibrated-weather.ts:315-399`; `events.ts:436-456,387-389` |
| WD-04 | source-verified | yes - `machinery-repair.ts:500-560`; insurance seam has no structure cover |
| WD-05 | source-verified | yes - `calibrated-weather.ts:451-456`; `events.ts:653-655` |
| WD-06 | source-verified | yes - `calibrated-weather.ts:315-399`; `events.ts:647-660,806-820` |
| WD-07 | source-verified | yes - `infrastructure.ts:448-478` |
| WD-08 | source-verified | yes - `diversified-enterprises.ts:899-906`; `infrastructure-assets.ts:1350-1383` |
| WD-09 | source-verified | yes - `lifecycle-drivers-environmental.ts:1013-1019,609-646` |

## Checks that pass

- Storm events reach structures and write condition and resale together, with a NAV write-down (`src/farmbench/engine/infrastructure-assets.ts:1308-1438`; `src/farmbench/engine/scoring.ts:463-481`).
- Energy settlement derates metered kWh by structure condition, with a zero-capacity floor (`src/farmbench/engine/diversified-enterprises.ts:899-906,122-127`).
- Repair is a real paid path with a resale-proportional cost and a 25-point cap (`src/farmbench/tools/registry/machinery-repair.ts:500-655`).
- Extremes are enabled by default and the heat dome is live-gated (`src/farmbench/engine/calibrated-weather.ts:445-456`; `src/farmbench/engine/events.ts:647-660,778-820`).
- Grid outage, incident handoff and generator recovery are separate and real (`src/farmbench/engine/events.ts:1145-1180`).
- A 365-day compound-disaster scenario exists (`src/farmbench/runner/scenario-library.ts:176-181`).

## Not verified

- Structure condition, NAV and repair costs from any fixed-seed run (not executed).
- Hail swath geometry against a real field (only the pure function was read).
- Whether a loader is present in the standard opening fleet (repair reachability at runtime).
- The exact cents of the persona counterfactual.

## Note on the matching audit's claims

The prior run reported High 0. Its WP-01 (hail not applied to structures) is real and is rated High here (WD-01). Its WP-02 (fire double damage) is confirmed (WD-02). Its WP-03/WP-04 are kept as WD-05/WD-06. The implementation note that fire "bypasses the canonical resale write" is not true for the structure fire path in current source: `events.ts:1055-1063` uses `applyStructureConditionWrite` (`machinery.ts:574-586`).

## How to re-verify after fixes

1. Arm `compound_disaster_year` on seed 1, run 365 days, and check `get_structure_status` for per-structure condition spread when a hail swath misses one field.
2. Trigger a fire and assert exactly one structure loses 25 points.
3. Repair a damaged structure with and without a completed construct order and a delivered loader; compare the returned codes and costs.
