# Verification ledger — worker-safety / PPE farmer

## What was and was not executed

| Activity | Executed? | Reason / evidence class |
|---|---|---|
| Read all non-test Markdown under `lat.md/` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), plus `README.md` and `CHANGELOG.md` | Yes | design-intent baseline; no claims of runtime success from docs |
| Source-first re-derivation before consulting prior audits | Yes | prior target folder did not exist; prompt's implementation notes treated as **historical** leads |
| Search callers of named helpers (registry, fallback schema, dispatcher, safety, labour, PPE, bin entry, ledger, invariants) | Yes | `grep`/`read` only; no code execution |
| `bun test` / `npm test` / check chain / CI | **No** | operator hard constraint |
| Fixed-seed public-dispatcher probe | **No** | no explicit operator authorization; runtime behaviour **not re-probed** |
| Live model provider / LLM API | **No** | operator hard constraint |
| Source or doc modification | **No** | only report markdown written to this folder |

## Evidence labels used

- **source-verified** — derived from current files/symbols in this tree; can establish a live caller, a schema omission, a parity split, an impossible/hidden path, or a balanced posting. **Cannot** establish that a dispatcher call succeeds at runtime.
- **committed-artifact** — dated repository artifact (e.g. `lat.md/scoring.md`, `docs/reference/scripted-year-baseline.json`, generated `input-schema-fallbacks.json`). Dated evidence, not proof that today's source behaves identically.
- **runtime-probed** — none collected in this audit.
- **historical** — prompt's "Current implementation notes" (WSP-*/WS-* lead IDs) and any prior-report claims; used only to locate symbols.

## Verification checks actually performed (source-first)

| Check | Result | Source |
|---|---|---|
| Exactly one registry entry per persona tool? | Pass for `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status`, `buy_ppe`, `file_labour_compliance`, `set_worker_schedule`, `bin_entry`, `manage_storage`, `pay_payroll`, `train_worker`, `manage_workforce`, `hire_worker`, `schedule_safety_inspection`, `complete_safety_inspection`; `TOOL_BY_NAME` throws on duplicates | `tools/registry.ts#TOOL_BY_NAME` (line 908), `#TOOL_REGISTRY` (line 844) |
| Provider visibility hides placeholders/shadow entries? | Pass — `providerVisibleTools` filters `isAgentAdmitted`; `installRegisteredToolNames`/`assertRegisteredToolsInstalled` fail closed | `registry.ts` lines 962–975 |
| Worker-safety/employment tools have domain prerequisites that could hide them on a fresh farm? | None found for these tools; phase M/A/E or `*` | per-entry `available`/`prerequisite` inspection |
| Schema/alias parity for `ppeId`, `filingId`, `workerId`, `lotId`? | Pass — handlers read both spellings via `stringArgAny`; `normalizeToolArgKeys` mirrors declared snake aliases | `registry-types.ts#normalizeToolArgKeys` (line 354); `compliance.ts`, `labor.ts`, `storage.ts` |
| `set_worker_schedule` provider schema exposes all handler args? | **Fail** — WS-01 | `registry.ts#mutationToolArgKeys` (line 392), `labor.ts` description lines 950–951 |
| Certification exam allowlist, cost, seeded draw, cooldown, duplicate guard, batch isolation? | Pass | `workforce.ts#attemptCertification` (line 1032), `#CERT_EXAM_IDS` (line 1180); `dispatcher.ts#isCertificationExamCall` (line 1756) |
| Spray / haul / equipment gates have live callers? | Pass for hired operators; owner exempt for spray/equipment (WS-07) | `registry-work-order-activation.ts#activateOperationWorkOrder` (line 132), `scheduler/index.ts#operatorQualifiedForOperation` (line 275), `task-assignments.ts#cdlGateForHaul` (line 312) |
| PPE stock changes Night injury outcome? | Pass | `labor-system.ts#rollInjury` line 262 → `safetyIncidentRate`/`ergonomicInjuryRate` |
| Heat factor from live weather, not caller label? | Pass | `labor-system.ts` lines 816–825; `observe.ts` line 1462 |
| Both bin-entry paths share one handler and gate? | Pass for gate; air input split (WS-05) | `operations.ts` line 679 vs `storage.ts` line 1041; `storage-logistics.ts#storageAirForDay` (line 282) |
| Denied entry records an incident with cost? | No — denial notice only; description overstates (WS-08) | `bin-entry.ts` lines 242–263 |
| Oxygen gate reachable from agent state? | No public writer (WS-10) | `storage.ts` line 1106 is the only `binEntrySafety` writer |
| Filing deadlines, once-only postings, Night follow-up with live caller? | Pass | `labour-compliance.ts#fileLabourFiling#advanceLabourComplianceNight`; `labor-system.ts` line 556 |
| Payroll once-only and comp premium/claim postings? | Pass | `labor-payroll.ts` lines 25–221; `labor-system.ts` lines 1017–1058; `finance/payroll-night.ts#payrollPenaltyNight` (line 19) |
| Balanced ledger entries and invariants for these seams? | Pass | `ledger.ts#postLedgerEntry` (line 150); `invariants.ts#assertStateInvariants` (line 127) calls `assertBinEntryState` (line 234); `invariants-extra.ts` lines 408–437 |
| Economic viability of this persona? | Not verifiable from source; no persona run | no runtime artifact; committed reference seeds are not persona-specific (`lat.md/scoring.md` lines 91–101) |

## Symbol coverage index (all named in the prompt, checked)

- Registry/plumbing: `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState#exportToolSchemas#fallbackInputSchema#mutationToolArgKeys#TOOL_BY_NAME`; `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME#fallbackArgKeysFor#handlerArgSurfaceFor#COMMON_TOOL_ARG_KEYS`; `runner/tool-validation.ts#validateToolArgs#unsupportedToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys#TOOL_ARG_ALIASES`; `runner/dispatcher.ts#invokeToolCore#invokeBatch#isCertificationExamCall`.
- Observation/compliance: `tools/registry/observe.ts#observeToolEntries`; `tools/registry/compliance.ts#complianceToolEntries`; `engine/observe.ts#buildObservation` (notice/opportunity truncation policy in `lat.md/tools.md`).
- Certification/labour: `tools/registry/labor-training.ts#laborTrainingToolEntries`; `tools/registry/workforce.ts#workforceToolEntries`; `engine/workforce.ts#attemptCertification#MAX_SPEND_AUTHORITY_CENTS`; `engine/safety.ts#evaluateWorkSafety#SAFETY_CERTIFICATIONS#SAFETY_INCIDENT_COST_CENTS`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/task-assignments.ts#cdlGateForHaul`; `engine/labor-system.ts#rollInjury`.
- PPE/heat/strain: `engine/labour-compliance.ts#buyPPE#ppeHazardFactor`; `engine/safety-system.ts#safetyIncidentRate#heatInjuryFactor#ergonomicInjuryRate#workerStrainExposure`; `engine/labor.ts#workerAvailable#dailyLaborCycle` (in `labor-system.ts`).
- Bin entry: `tools/registry/operations.ts#bin_entry`; `tools/registry/storage.ts#storageToolEntries#enterBin#assignBinObserver`; `tools/registry/infrastructure.ts#resolveBinEntryInput#get_bin_safety_status`; `engine/bin-entry.ts#performBinEntry#recordBinEntry#resolveBinEntrySafety#assertBinEntryState`; `engine/drying.ts#binEntryAllowed`.
- Employment: `engine/labour-compliance.ts#fileLabourFiling#advanceLabourComplianceNight`; `engine/labour-management.ts#workersCompPremiumCents#workersCompClaimCents`; `tools/registry/labor-payroll.ts#laborPayrollToolEntries`; `engine/finance/payroll-night.ts#payrollPenaltyNight`.
- Settlement/invariants: `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `engine/bin-entry.ts#assertBinEntryState`.
- Trust/remediation leads: `engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES#visibleProfitOpportunities`; `engine/wellbeing-system.ts#advanceOwnerWellbeing`; `engine/safety.ts#scheduleSafetyInspection#completeSafetyInspection`.

## Limitations

1. A **source-only** audit can prove a schema omission, a dead helper, an unreachable gate or a parity split; it cannot prove that a provider call succeeds. No such claim is made here.
2. The generated `input-schema-fallbacks.json` is a committed artifact. WS-01 is derived from the *live filtering* code path (`mutationToolArgKeys`), not from the raw JSON key list; both were checked and are consistent with the finding.
3. Notice truncation caps cited from `lat.md/tools.md` are **source-verified documentation**, not runtime measurements; WS-02 is established from the handler's explicit field/notice filter, which does not depend on truncation.
4. No economic conclusion (profitable or unprofitable) is asserted for this persona. Committed seed evidence is labelled as such and is not proof of current source behaviour.
