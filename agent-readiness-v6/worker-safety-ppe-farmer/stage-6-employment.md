# Stage 6 — Employment

## Stage verdict

Partially functional. Filing, payroll and workers-comp postings are wired with deadlines and premiums, but the safety-inspection schedule/complete engine helpers have no public tool caller (source-verified; runtime not re-probed).

## Scope

Verify `file_labour_compliance`, `pay_payroll` and `get_labour_compliance_status`: filing IDs/deadlines, lateness and follow-up penalties, payroll deadlines, workers-comp premiums/claims, coverage and once-only postings.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `file_labour_compliance` in `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`; `pay_payroll` in `labor-payroll.ts`; no tool for safety inspections. | source-verified |
| Provider schema / fallback / aliases | `filingId`, `deadlineDay` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `complianceToolEntries` filing invoke; payroll invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `#advanceLabourComplianceNight`; `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, `#workersCompClaimCents`; `src/farmbench/engine/safety.ts#scheduleSafetyInspection` (:225), `#completeSafetyInspection` (:260) — no tool caller. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` applies late filing/payroll penalties; safety-inspection helpers unwired. | source-verified |
| Persisted state / invariants | Filing markers, claims, inspection state; `assertStateInvariants`. | source-verified |
| Observation | Labour-filing deadline in `observe-alerts.ts`, safety-inspection deadline at :539. | source-verified |
| Ledger / NAV / scoring | Premiums/penalties/claims via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

The agent files compliance documents and payroll on time; workers-comp premiums and claims post once.

## Negative / guard path

Late filing and payroll penalties apply via Night; a safety-inspection deadline is visible but cannot be scheduled/completed through the public surface (WSP-2).

## Citations

`src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `#advanceLabourComplianceNight`; `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, `#workersCompClaimCents`; `src/farmbench/engine/safety.ts#scheduleSafetyInspection` (:225), `#completeSafetyInspection` (:260); `src/farmbench/engine/observe-alerts.ts:539`.

## Stage findings

- **WSP-2 — Medium — still-open:** inspection helpers have no public tool; see findings-and-fixes.md.
