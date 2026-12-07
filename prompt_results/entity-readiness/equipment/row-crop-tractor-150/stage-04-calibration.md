# Stage 04 — Settings and calibration

## Stage question

Can the agent calibrate the tractor's tyres and the paired planter inside their intervals, does an overdue paired planter change a persisted crop outcome, and does `configure_machine` record the chosen implement?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `calibrate_equipment` with `tyres`, `planter` kinds |
| Reachable | Pass | source-verified | Tractor → tyres; planter implement → planter |
| Executed | Pass | source-verified | Stamp written; worker hours accrued |
| Effective | Pass | source-verified | Overdue planter lowers population factor and seed quality |
| Observable & recoverable | Pass | source-verified | `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` |
| Settled & durable | Pass | source-verified | Stamp persisted |
| Repeatable & economical | Pass | source-verified | 365-day intervals re-arm |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Kinds / intervals | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`), `#CALIBRATION_INTERVAL_DAYS` (`:84-99`) | source-verified | planter 365, tyres 365 |
| Applicable kinds | `src/farmbench/tools/registry/machinery-logistics.ts:92-105` | source-verified | tractor `['tyres']`, planter `['planter']` |
| Stamp reset | `machinery-logistics.ts:271-303` | source-verified | Confirmed |
| Overdue planter outcome | `src/farmbench/engine/crop-completion.ts:909-941` | source-verified | `(1 - seedErrorPct)` on population factor; emergence penalty on seed quality |
| Seed error helper | `calibration.ts#planterSeedErrorPct` (`:335-338`) | source-verified | 12% uncalibrated |
| Emergence penalty | `calibration.ts#unevenEmergencePenaltyPct` (`:205-211`) | source-verified | Confirmed |
| Overlap waste | `calibration.ts#overlapWastePct` (`:359-362`) | source-verified | Used by sprayer/RTK path |
| Notice | `src/farmbench/engine/machinery-system.ts:1264-1277` | source-verified | `PLANTER_UNCALIBRATED` |
| Configure records implement | `src/farmbench/tools/registry/machinery-configure.ts:514-560` | source-verified | Catalog id stamped |

## Full trace

- Tool: `calibrate_equipment`, `configure_machine`.
- Handler: applicability, lay-up/freeze gate, worker hours, stamp.
- Engine: `applyCalibrationConsequences` posts the notice; `crop-completion` consumes the stamp at harvest/stand settlement.
- Scheduler / Night: calibration consequences run in the Night pass.
- Observation: status `calibrationDays`; notices.
- Ledger / NAV: labour pay only.
- Invariants: stamp map persisted.

## Source-verified specifics and gaps

- Unlike the sprayer waste, the planter consequence is not just a notice: the overdue stamp changes population factor and seed quality in `crop-completion.ts`.
- The 150 hp tractor itself only has a `tyres` routine; ballast and tyre pressure are configure settings.
- No runtime probe.
