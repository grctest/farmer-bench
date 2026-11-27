# Stage 6 — Payroll and compliance (flower seasonal-labor)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `pay_payroll`, `file_labour_compliance`, `set_workers_comp`; verify `payrollDepositCents`, `payrollPenaltyCents`, `workersCompFarmCostCents`, `advanceLabourComplianceNight`, and deadline alerts for filings and PPE.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries:15` (`pay_payroll`, `set_workers_comp`); `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`file_labour_compliance`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `period`/`worker_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Period validation. |
| Handler | `src/farmbench/engine/labour-management.ts#payrollDepositCents:91` | source-verified | Payroll settlement. |
| Engine mutation | `src/farmbench/engine/labour-management.ts#payrollPenaltyCents:776`, `#workersCompFarmCostCents:831`; `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight:342`, `#ppeHazardFactor:168` | source-verified | Penalty/comp/night compliance live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Compliance night pass runs. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Bounded payroll/compliance records. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717`, `#crewPayRampProjection:2194` | source-verified | Filing/PPE deadline alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Payroll/comp cash posts. |

## Positive path

Payroll and compliance are real: `payrollDepositCents:91` posts payroll, `payrollPenaltyCents:776` charges late/incorrect filing penalties, `workersCompFarmCostCents:831` charges comp, `advanceLabourComplianceNight:342` advances compliance through the shared night pass (`runNightDomainPasses:678`), and `domainObservationAlerts:1717` publishes filing/PPE deadlines.

## Negative / guard path

Payroll charges are generic and not tied to cut counts (Stage 7): there is no per-stem wage basis, so a crew's payroll cannot be attributed to flower cuts. The compliance machinery is sound but the persona's per-cut cost question remains unanswered.

## Findings

- **FL-02 (Critical):** no per-stem/per-bunch labor rate tying payroll to cuts — see [findings-and-fixes.md](findings-and-fixes.md).
