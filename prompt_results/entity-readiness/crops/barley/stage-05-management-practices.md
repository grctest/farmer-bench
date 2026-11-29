# Stage 5 — Management practices — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Seedbed/downforce and calibration | engine/crop-interventions.ts#plantingSeedbedFactor,#downForceEstablishmentFactor | source-verified | Effective | Out-of-band downforce multiplies establishment. |
| Spray coverage, drift and REI | engine/crop-interventions.ts#sprayCoverageEfficacy,#applySprayDriftComplaints,#reiEntryOutcome | source-verified | Effective | REI override requires logged id. |
| Straw residue persisted | engine/crop-completion-harvest.ts:1260-1297 | source-verified | Effective | Residue and straw lot written to field state. |
| Blocked work recoverable | scheduler/index.ts work-order states; observe.ts#buildObservation (activated alerts) | source-verified | Observable | Proposed orders name `activate_work_order`. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Machine/operator capability gates bind or queue work — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Each completion writes field, soil and ledger state keyed by order id — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-BAR-04 (High): straw byproduct revenue posts at harvest.
