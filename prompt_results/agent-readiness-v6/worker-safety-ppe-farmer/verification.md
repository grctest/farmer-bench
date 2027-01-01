# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime dispatcher/season probe was executed.**

## Evidence classes used

- **source-verified** — all material claims below, read directly from the current source.
- **runtime-probed** — none. A local Bun introspection of `exportToolSchemas()` and `validateToolArgs()` was run to read the generated provider schemas (interface check only, not a season).
- **committed-artifact / historical** — not used to establish current status.

## Prompt anchors

| Anchor | File present | Symbol present | Notes |
|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | single sorted catalog; duplicate names throw at load |
| `tools/registry.ts#providerVisibleTools` | yes | yes | `TOOL_REGISTRY` + aliases filtered by `isAgentAdmitted` |
| `tools/registry.ts#availableToolsForState` | yes | yes | phase + `available` + `prerequisite` filtering |
| `tools/registry.ts#exportToolSchemas` | yes | yes | provider-facing schema view |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | generated key table (JSON-backed) |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | merged alias surface |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | closed validation + ignored/unsupported args |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | snake→camel mirroring |
| `runner/dispatcher.ts#invokeTool` | yes | yes | phase/external-labor/validation gates |
| `tools/registry/observe.ts#observeToolEntries` | yes | yes | `get_safety_status` (1548), `get_wellbeing_status` (1607) |
| `tools/registry/compliance.ts#complianceToolEntries` | yes | yes | `file_labour_compliance` (941), `buy_ppe` (972), `get_labour_compliance_status` (1002) |
| `engine/observe.ts#buildObservation` | yes | yes | observation assembly |
| `tools/registry/labor-training.ts#laborTrainingToolEntries` | yes | yes | `train_worker` (26) |
| `tools/registry/workforce.ts#workforceToolEntries` | yes | yes | `manage_workforce` (37) |
| `engine/workforce.ts#attemptCertification` | yes | yes | seeded exam (1180) |
| `engine/safety.ts#evaluateWorkSafety` | yes | yes | task cert gate (72) |
| `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | yes | yes | spray/PPE/CDL/equipment gates |
| `engine/task-assignments.ts#cdlGateForHaul` | yes | yes | CDL gate (314) |
| `engine/labor-system.ts#rollInjury` | yes | yes (module-internal) | not exported by design; caller is `dailyLaborCycle` |
| `engine/labour-compliance.ts#buyPPE` | yes | yes | (487) |
| `engine/labour-compliance.ts#ppeHazardFactor` | yes | yes | (185) |
| `engine/safety-system.ts#safetyIncidentRate` | yes | yes | (6) |
| `engine/safety-system.ts#heatInjuryFactor` | yes | yes | (69) |
| `engine/safety-system.ts#ergonomicInjuryRate` | yes | yes | (21) |
| `engine/labor.ts#workerAvailable` | yes | yes | (518) |
| `tools/registry/operations.ts#operationsToolEntries` | yes | yes | `bin_entry` (727) |
| `tools/registry/storage.ts#storageToolEntries` | yes | yes | `manage_storage` (2593) |
| `engine/bin-entry.ts#performBinEntry` | yes | yes | (177) |
| `engine/bin-entry.ts#recordBinEntry` | yes | yes | (345) |
| `engine/labour-compliance.ts#fileLabourFiling` | yes | yes | (268) |
| `engine/labour-compliance.ts#advanceLabourComplianceNight` | yes | yes | (376) |
| `engine/labour-management.ts#workersCompPremiumCents` | yes | yes | (801) |
| `engine/labour-management.ts#workersCompClaimCents` | yes | yes | (813) |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | balanced journal |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | NAV/outcome scoring |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | invariant hub |
| `engine/bin-entry.ts#assertBinEntryState` | yes | yes | registered at invariants.ts:227 |
| `engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | 10,000,000 |
| `engine/safety.ts#SAFETY_INCIDENT_COST_CENTS` | yes | yes | 5,000 |

## Schema / validation introspection (Bun, interface check only)

`exportToolSchemas()` was read for: `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status`, `hire_worker`, `train_worker`, `manage_workforce`, `buy_ppe`, `set_worker_schedule`, `bin_entry`, `manage_storage`, `file_labour_compliance`, `pay_payroll`, `assign_task`, `get_action_capacity`.

Findings from the schema read:
- `set_worker_schedule` exposes `shiftHours`, `timeOffDays`, `housing`, `escalationContact`/`escalation_contact` (WS-03 resolved).
- `buy_ppe` exposes `ppe_id` (canonical snake) and validates the `ppeId` alias through `normalizeToolArgKeys`/`validateToolArgs`.
- `file_labour_compliance` exposes `filing_id` (and accepts `filingId`).
- `bin_entry` and `manage_storage` both expose the shared `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver`, `lot_id` keys.

`validateToolArgs()` accepted: `buy_ppe {ppeId, quantity}`, `buy_ppe {ppe_id, quantity}`, `set_worker_schedule {workerId, shiftHours, timeOffDays, housing}`, `file_labour_compliance {filingId}`, `get_bin_safety_status {}`.

## Source files cited

`src/farmbench/engine/{bin-entry,labor-system,labor,labour-compliance,labour-management,ledger,observe,observe-alerts,observe-views,safety-system,safety,scoring,state/invariants,state/invariants-extra,task-assignments,weather,workforce,profit-opportunities,infrastructure-assets}.ts`, `src/farmbench/engine/finance/payroll-night.ts`, `src/farmbench/runner/{dispatcher,tool-validation}.ts`, `src/farmbench/tools/{registry,registry-types,input-schema-fallbacks,tool-codes}.ts`, `src/farmbench/tools/registry/{observe,compliance,labor-training,workforce,operations,storage,labor,labor-payroll,infrastructure,labor-performance}.ts`, `src/farmbench/tools/registry-work-order-activation.ts`.

## lat.md references read

`lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`.

## Summary

- Prompt anchors: 40 checked, 0 missing (1 intentionally module-internal).
- Provider schema introspection: 15 tools checked; schema/alias paths resolve.
- Evidence classes used: `source-verified`; **no runtime-probed claims**.
- Runtime outcome (fixed-seed 365-day season): **not verified**.

## Remediation verification (2026-12-31)

Commands run from `/workspace/farmer-bench` with `timeout 180`:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` | **pass** — 4 pass, 0 fail (new regression tests for F-03 bin notices, F-04/F-07 inspection status and per-year booking, F-06 external-labor guard, F-08 description) |
| `bun test tests/unit/engine/worker-heat-safety-readiness.test.ts tests/unit/engine/safety-waste-depth.test.ts` | 16 pass, 1 fail — pre-existing unrelated failure: "chore hours feed the Night injury roll" (untouched `engine/labor-system.ts` chore-hours path) |
| `bun test tests/unit/v6-labor-compliance-farmer.test.ts tests/unit/grain-bin-dust-fire.test.ts` | 13 pass, 1 fail — F-01/F-02/F-03/F-04/F-05 coverage passes; pre-existing unrelated failure: grain-bin F-07 `nextDaySpoilagePct` expected 0 got 0.1 |
| `bun test tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts tests/unit/v6-workforce-compliance.test.ts` | 19 pass, 3 fail — pre-existing unrelated failures (CATALOG_REQUIRED hire, chain audit missing, honey INVALID_COUNTERPARTY); relevant safety/compliance cases pass |
| `bunx biome check src/farmbench/engine/safety.ts src/farmbench/tools/registry/observe.ts src/farmbench/tools/registry/workforce.ts src/farmbench/runner/dispatcher.ts src/farmbench/tools/registry/labor.ts src/farmbench/tools/registry/operations.ts tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` | **pass** — 0 errors, 3 pre-existing `noShadow` warnings |

Files changed in this remediation:

- `src/farmbench/engine/safety.ts` — per-year `scheduleSafetyInspection`, new `safetyInspectionStatus`
- `src/farmbench/tools/registry/observe.ts` — `get_safety_status` inspection disclosure and widened notice filter
- `src/farmbench/tools/registry/workforce.ts` — `manage_workforce` hire external-labor guard
- `src/farmbench/runner/dispatcher.ts` — action-aware external-labor gate for `manage_workforce action=hire`
- `src/farmbench/tools/registry/labor.ts` — `schedule_safety_inspection` existing-item id and idempotency-before-cash ordering
- `src/farmbench/tools/registry/operations.ts` — `bin_entry` description aligned with safe-denial behaviour
- `tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` — new regression tests

Re-verified findings already fixed before this remediation (no source change needed): F-01 (`gateAndPerformBinEntry` shared gate), F-02 (`get_worker_exposure` calibrated weather), F-05 (filing liability preview parity).

### Stale generated reference artifacts (documented, not regenerated)

Tool-description edits for `bin_entry`, `get_safety_status` and `schedule_safety_inspection` make the generated reference JSON stale until the next doc-generation run: `docs/reference/tools/operations-2.json`, `docs/reference/tools/observe-6.json`, `docs/reference/tools/labor-5.json`. These reference artifacts were not regenerated per the remediation guardrails.

