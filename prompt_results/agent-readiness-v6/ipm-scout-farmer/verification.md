# Verification

## Scope and constraints honored

- Read the prompt `prompts/scenario-prompts/40-ipm-scout-farmer.md` in full and executed it as a source-verified audit of the current working tree.
- Read all non-test Markdown files directly under `lat.md/` needed for the focused trace (with full reads of `precision-agronomy.md`, `compliance-trade.md`, `crops.md`, `weather.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md`, `provenance-integrity.md`) plus root `README.md` and the relevant `CHANGELOG.md` entries. `lat.md/tests/**` and `lat.md/.cache/**`, `plans/` and `deferred/` were not used.
- **No tests, test harnesses, full check chain or CI commands were run.** No live model provider/LLM API was invoked. No subagents were spawned.
- **No fixed-seed dispatcher probe was run**: the operator did not authorize one. Runtime behavior was **not re-probed**; all claims are derived from current source, current docs, and source-derived arithmetic. No `runtime-probed` evidence class appears in this report.
- No source, test, catalog, config or `lat.md/` file was modified. Only the seven report markdown files in `prompt_results/agent-readiness-v6/ipm-scout-farmer/` were written.

## Evidence classes used

| Class | Meaning in this report |
| --- | --- |
| `source-verified` | Derived by direct read of a current source symbol; includes pure source-derived arithmetic. Cannot prove a dispatcher path succeeds. |
| `committed-artifact` | A dated checked-in JSON artifact; evidence of what was committed at that date, not proof of today's behavior. |
| `historical` | A prior report's finding ID or claim, used only as a lead and re-derived before inclusion. |
| `runtime-probed` | Would require an executed dispatcher/model run. **None used.** |

## Persona and horizon recorded

| Item | Value | Evidence class |
| --- | --- | --- |
| Seed | `1` (committed base seed; no run executed) | source-verified |
| Ruleset | `realism_v1` | source-verified |
| Opening | `standard`, `F-001` 40 acres, zones `Z-01`/`Z-02`, 10,000,000¢ cash, no crop-protection product in opening inventory | source-verified |
| Horizon | 365 days / 1,460 ticks | source-verified |

## How each material claim was checked

### Registry, schema and dispatcher (section 4, first bullet)

- `TOOL_REGISTRY` construction, duplicate-name guard, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`: read `src/farmbench/tools/registry.ts` lines ~844–1180. `TOOL_BY_NAME` throws on duplicates; `isAgentAdmitted` is the single admission authority; alias entries reuse canonical handlers. **source-verified.**
- Per-tool fallback keys: read `src/farmbench/tools/input-schema-fallbacks.ts` (which imports `input-schema-fallbacks.json`) and inspected the JSON rows for `scout_field`, `scout_field_visit`, `spray_field`, `release_beneficials`, `get_scouting_history`, `get_field_status`, `get_observation`, `start_work_order`, `activate_work_order`. All handler-read keys and snake_case aliases needed by the persona are present. `resume_work_order` has no JSON fallback row but declares its own schema in `registry/scheduler.ts`; it is also reached via the alias `resume_spray`. **source-verified.**
- Validation and normalization: read `runner/tool-validation.ts#validateToolArgs` and `tools/registry-types.ts#normalizeToolArgKeys`; snake_case is mirrored to camelCase without deleting either. **source-verified.**
- Idempotency, round budgets, failure-key locking, invariant assertion and HARNESS_ERROR classification: read `runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `idempotencyKey`, and the commit path calling `assertStateInvariants`. No batch-level rollback exists (`session-snapshot.ts#restoreSessionMutable` is unused), which matches the current docs. **source-verified.**
- **Not checked:** whether a live model can discover and invoke every tool through a real provider loop; requires a runtime probe. **Runtime not probed.**

### Scouting (stage 2)

- `scouting.ts#createScoutingRecord`, `appendScoutingRecord`, `scoutingObservation`, `ERROR_PROFILES`, costs/hours, `SCOUTING_HISTORY_LIMIT = 12`: read in full. **source-verified.**
- `field-work.ts#scout_field` and `info-economy.ts#scout_field_visit`, `#get_scouting_history`, `info-records.ts#toScoutingObservationState`/`appendFieldScoutingObservation`: read in full. The duplicate-id collision (IPM-05) and field-level persisted zone-scoped pressure (IPM-02) follow directly from the minting and append code plus `assertFieldSensingState`. **source-verified.**
- **Not checked:** realized noise draws for any seed; requires a run. **Runtime not probed.**

### Thresholds (stage 3)

- `pests.ts` profiles and helpers (`PEST_PROFILES`, `profileForCropState`, `pestCropValueCentsPerAcre`, `pestObservationAlerts`, `diseaseInfectionPressure`, `pestDegreeDayPressure`, `pestAdvisoryPressure`, `pestTreatmentDecision`, `economicThresholdPressure`, `pestLossBand`, `projectResistanceTrajectory`, `PEST_SCOUTING_WINDOW_DAYS`): read directly. **source-verified.**
- `field-work-advisory.ts#pestEpidemiologyAdvice` (whole file) and `crop-zones.ts#cropWeatherStress` infection-pressure block: read directly. **source-verified.**
- Catalog crop values (`yield_ceiling × base_price`) read from `src/farmbench/catalog/data/crops/*.json`; the threshold arithmetic in IPM-03/IPM-06 is computed from those values and the published constants. **source-verified arithmetic.** No runtime verification of realized pressure or alert frequency was attempted.
- Caller search for `projectResistanceTrajectory`, `pestAdvisoryPressure`, `pestObservationAlerts`, `diseaseInfectionPressure`, `pestDegreeDayPressure` across `src/` confirmed which helpers are live. **source-verified.**

### Treatment (stage 4)

- `field-work.ts#spray_field` booking handler, `registry-work-orders.ts#createSprayWorkOrder` and `#createOperationWorkOrder`, `work-order-label-checks.ts` (full file), `registry-work-order-activation.ts#activateOperationWorkOrder`, `crop-operations.ts#applySprayWorkOrderCore/#applySprayWorkOrder`, `crop-interventions.ts#sprayCoverageEfficacy`, `application-constraints.ts#resistanceFactorAfterSpray/#hasRecentScouting/#scoutingEfficacyFactor`: read directly. The single caller of `sprayThresholdBlock` (`field-work.ts:418`) establishes IPM-01. **source-verified.**
- Caller search confirmed no `sprayThresholdBlock` in activation/resume. **source-verified.**
- **Not checked:** actual resource binding, certification state or label verdicts for a seeded run. **Runtime not probed.**

### Alternatives and trajectory (stages 5–6)

- `beneficials.ts` (full file), `field-work.ts#release_beneficials`, `scheduler.ts#start_work_order`, `crop-operations.ts#applyFieldOperationCompletion` weed branch and `#weedResistanceForOrder`, `agronomy.ts#fieldMoaResistance/#fieldPestQuality/#pestPressureComponents`: read directly. **source-verified.**
- `projectResistanceTrajectory` and `resistanceStampAfterPass` callers searched across `src/`. **source-verified.**

### Profit (stage 7)

- `crop-completion-harvest.ts` pest settlement block, `markets.ts#sellSpotLot`, `ledger.ts` chart/balancing, `scoring.ts` NAV bucketing, `state/invariants*.ts` scouting/beneficial checks: read directly. **source-verified.**
- `docs/reference/scripted-year-baseline.json` parsed to confirm dated attempts (`profitable: false`, 0 harvested lots, negative profit). **committed-artifact**, explicitly not used as proof of current behavior.
- **Not checked:** realized revenue, grade, cash or NAV for any persona run. **Runtime not probed.**

## Resolved since prior audit

- **M-40-3 — resolved**: `field-work-resistance.ts#sprayThresholdBlock` now computes `scoutingApplicable` from `pestProfileForCrop(...)`, so crops without a pest profile skip the scout-before-spray requirement while other gates remain.
- **H-40-1 — does not reproduce**: `pests.ts#pestDegreeDayPressure` has live callers in `field-work-advisory.ts`, `observe-views.ts` and `observe-alerts.ts`; its advisory-only role is documented design. The defect is the daily-DD input to the gate decision (IPM-03), not a missing caller.
- **IPM-01 / IPM-02 — still open**: re-verified from current source and retained at Medium with updated evidence; both are now in `findings-and-fixes.md`.
- Prior precision-agronomy **PAF-06** (un-noised persisted scout pressure) is still present in `scout_field` and is carried here as IPM-07 rather than silently dropped.

## What this audit cannot establish

- That any fixed-seed dispatcher path succeeds, that the persona reaches terminal state without harness faults, or that a 365-day run's invariants/snapshots survive every phase/year boundary. These require an authorized runtime probe and are explicitly **not re-probed**.
- That threshold discipline is profitable or beats calendar spraying/no treatment. No committed persona lane or counterfactual exists; the dated generic baseline is unprofitable with zero harvested lots but is not comparable evidence. **Economic result: not demonstrated.**
- Any claim about a live model provider, token budget, or observed tool-selection behavior. No provider was invoked.

## Archive status

No run archive, snapshot, manifest or seal was created or read as part of a new execution. The only committed artifact consulted is `docs/reference/scripted-year-baseline.json` (dated 2025-11-30, 50,017 bytes), used solely as dated economic context. No hashes or golden artifacts were regenerated because no source/catalog/config changed.
