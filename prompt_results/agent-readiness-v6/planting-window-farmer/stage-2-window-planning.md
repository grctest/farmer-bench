# Stage 2 — Window planning

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Per-crop slopes, calibrated soil-temp gates, frost-tender overrides and final dates distinguish warnings, hard gates and override consequences (override now rejected). | src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor / #calibratedPlantingSoilTempGate / #finalPlantingCoverage | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — Planning reads of GDD, soil temp, frost and remaining window.
- **Registration and availability predicate** — No direct tool; planning uses orientation reads.
- **Handler** — `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `finalPlantingCoverage` are live in planting completion.
- **Engine mutation / Night caller** — Planning is advisory; no Night mutation.
- **Persisted state and invariants** — Date units: March run day converted via `janDayOfYearFromRunDay`.
- **Observation/alert** — Past-final warning published unconditionally.
- **Ledger/NAV settlement** — No posting.
- **Exact source symbol / evidence class** — engine/timing-curves.ts#calibratedPlantingSoilTempGate, tools/registry-work-order-planting.ts — source-verified

## Stage verdict

Fully functional; override path now rejected (V28-01 fixed).

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
