# Stage 1 — Orientation

## Stage verdict

Partially functional. All four status tools are registered and read persisted safety/labour/wellbeing/bin state, but `get_safety_status` exposes only incident count, certifications and notices (source-verified; runtime not re-probed).

## Scope

Verify `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status` and `get_bin_safety_status`: required certifications, worker coverage, incidents, PPE stock, fatigue/injury capability blocks, filing deadlines and entry hazards.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_safety_status`/`get_wellbeing_status` in `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `get_labour_compliance_status` in `complianceToolEntries`; `get_bin_safety_status` in `infrastructure.ts`. | source-verified |
| Provider schema / fallback / aliases | Fallback keys for status reads. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Observe/compliance/infrastructure invokes. | source-verified |
| Engine mutation | Read-only; `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/safety.ts`. | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | `state.safety`, labour filings, wellbeing, bin state; `assertStateInvariants`, `assertBinEntryState`. | source-verified |
| Observation | `get_safety_status` at `observe.ts:1152-1185` (`hazards: state.safety?.incidents ?? 0` at :1162); named safety deadlines in `observe-alerts.ts:539`. | source-verified |
| Ledger / NAV / scoring | None for reads. | source-verified |

## Positive path

The agent reads the four status tools to see certifications, incident count, filing deadlines and bin hazards.

## Negative / guard path

Unknown field/asset ids return specific codes without mutation. The caveat is diagnostic depth (WSP-6).

## Citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries` (:1152-1185); `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`; `src/farmbench/tools/registry/infrastructure.ts`; `src/farmbench/engine/observe-alerts.ts:539`.

## Stage findings

- **WSP-6 — Low — still-open:** `hazards` is an incident count; see findings-and-fixes.md.
