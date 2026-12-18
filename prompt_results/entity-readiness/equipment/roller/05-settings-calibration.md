# Stage 5 — Settings, calibration: best and worst

**Stage verdict: Fully functional (no fake roller calibration)**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). The roller has no planter/sprayer/combine calibration surface; only tyre-pressure calibration and the `wheel_ballast_package` factory option are modelled where applicable.

## Requirement
`CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` must not silently apply a fake roller overdue; `applyCalibrationConsequences` changes real state only for a genuinely out-of-tolerance configured implement; stale settings disclosed via observation.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| No roller calibration kind | Pass | `calibration.ts#CALIBRATION_KINDS` (39-55) | Exactly `['planter','sprayer','combine','tyres']`; no `roller`/`roll`. `CALIBRATION_INTERVAL_DAYS` = planter 365, sprayer 180, combine 365, tyres 365 — none keyed to the roller. |
| No fake overdue stamped at purchase | Pass | `machinery.ts registry:1238-1248` `kitCalibrationDays`/`deliveredCalibrationDays` keyed by `equipment.capabilities` | Roller capabilities `['roll']` → no calibration kind → `calibrationDays` not stamped. |
| Consequences live caller | Pass | `machinery-system.ts:665` calls `applyCalibrationConsequences`, defined at 1215 | Changes state (e.g. sprayer over-apply, planter seed error, tyre fuel uplift) only when a valid kind is overdue; `calibrate` tool requires a catalog-applicable kind. |
| Tyre/ballast where exposed | Pass | `calibration.ts#tyreFuelUpliftPct` (352-354), `machinery-configure.ts` factory options incl. `wheel_ballast_package` | Tyre pressure is a publication (`SOFT_TYRE_FUEL_UPLIFT_PCT` 8%) consumed in fuel/draft uplift; ballast is a priced/stamped weight option, not a fake roller calibration. |
| Stale setting disclosed | Pass | `observe-alerts.ts` `CALIBRATION_STATUS` notice (machinery-system.ts:709-726), `get_machinery_status` `combineSettings`/calibration status | Observation publishes calibration status; overdue consequences carry notices, not silent yield loss only. |

## Complete trace
- **Public tool/action + schema:** `calibrate` tool (machinery-logistics.ts `calibrateToolEntry`) requires a catalog-applicable `kind`; roller has none so no valid roller calibration call exists.
- **Registration / availability predicate:** calibration kinds are a closed const union; `applyCalibrationConsequences` runs on real ticks in the machinery system.
- **Handler:** `applyCalibrationConsequences` gates on persisted `calibrationDays` and `CALIBRATION_INTERVAL_DAYS`, writes only for configured implements with a valid kind.
- **Engine mutation:** condition/NAV/fuel-uplift state for genuine overdue kinds; none for the roller.
- **Scheduler/Night caller:** `machinery-system.ts:665` every phase.
- **Persisted state / invariants:** `state.extendedSystems.calibration`, `machine.calibrationDays`; invariants at effect/tick boundaries.
- **Observation / alert:** `CALIBRATION_STATUS` notice; `get_machinery_status` calibration fields; enabling tools disclosed.
- **Ledger / NAV settlement:** a genuine calibration consequence can alter resale/uplift through shared seams; none for the roller.
- **Exact source symbols:** `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#tyreFuelUpliftPct`; `engine/machinery-system.ts#applyCalibrationConsequences`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`.

## Resolved since prior audit
- **ROLL-NO-CALIBRATION (historical):** resolved — current `CALIBRATION_KINDS` has no roller kind, and purchase stamping is capability-keyed, so no fake roller overdue is created. Confirmed from current source.

## Findings
None at this stage.

Back to the [pack index](README.md).
