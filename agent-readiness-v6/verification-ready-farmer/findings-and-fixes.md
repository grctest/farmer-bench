# Findings and fixes — verification-ready farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v3/v4 IDs were used only as leads; several v4 items are visibly closed in current source and are not re-listed as open.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| V-04 | High | 7 | not verifiable | No audit persona A/B; seed 1 negative. |
| V-01 | Medium | 2/5 | still-open | No generic completion auto-log. |
| V-02 | Medium | 4 | still-open | Calibration check inert without stamp. |
| V-03 | Medium | 4 | still-open | Reseed order proposed-only. |
| V-05 | Medium | 1 | still-open | No interactive chain-window deadline. |
| V-06 | Medium | 3 | still-open | Evidence claims are caller labels. |
| V-07 | Medium | 6 | still-open | Conduct counters hidden from agent. |
| V-08 | Low | 7 | still-open | Packet is certification-only. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| V-04 | High | 7 | No audit-active versus idle counterfactual; seed 1 reference negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Publish a fixed-seed audit-readiness counterfactual through `runLensCounterfactual`; keep floor calibration external. | Clean-audit run has higher NAV than idle under fixed seed. | Missing records post the priced re-filing debit. | — |
| V-01 | Medium | 2/5 | Generic work-order completion does not auto-log; `commands.ts` intentionally unwired. | `src/farmbench/engine/commands.ts` (`:1`), `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` | In `completeWorkOrder`, for recordable operations, call `appendOperationsLogEntry` with `filedByAgent:false`. | A completed spray/harvest appears in `get_records_status` unprompted. | A purely manual action still requires `file_log_entry`. | — |
| V-02 | Medium | 4 | `calibration_check` is inert when `machine.calibrationDays` is absent. | `src/farmbench/tools/registry/scheduler.ts` (`:626-632`) | Seed calibration state via a tool or document the check as instrument-only and refuse when no stamp exists. | Overdue calibration posts a priced finding. | A freshly calibrated machine passes. | — |
| V-03 | Medium | 4 | Stand-count reseed order is proposed-only with `seedUnits: 0`. | `src/farmbench/tools/registry/scheduler.ts` (`:752`) | Bind machine/operator via `maybeActivateCropWorkOrder` or post a published reseed cost. | Reseed order activates and consumes seed. | No machine leaves the order queued with `enablingTool`. | — |
| V-05 | Medium | 1 | Chain-window/compliance-filing deadlines missing from interactive observation. | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | Push `chain_window` and `compliance_filing` deadlines with action enabling tools. | Agent sees a duty deadline before Night. | Closed window produces a non-destructive rejection. | — |
| V-06 | Medium | 3 | `evidenceTool`/`note` are caller claims; duplicate manual/production rows can coexist. | `src/farmbench/engine/chain-audit.ts#recordChainAudit` (`:95`) | Validate `evidenceTool` against the duty's published tool set and dedupe by duty+day. | Only a real matching tool satisfies a duty. | A fabricated evidence label is rejected. | — |
| V-07 | Medium | 6 | Performance report omits conduct counters. | `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` (`:292`) | Return `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount`, `incidentCount` and spread them into the tool payload. | Agent sees why a conduct tier dropped. | A clean worker returns zero counters. | — |
| V-08 | Low | 7 | `compile_audit_packet` reads certification records only. | `src/farmbench/tools/registry/labor.ts` (`:1288`, `:1297`) | Pass chain/verification outcomes into `compileInspectionPacket` or rename to `compile_certification_packet`. | Packet lists chain rows and verification findings. | Absent verification state yields an empty section. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: public `record_chain_audit`/`get_chain_audit`, `get_lifecycle_duties` with cost/minute readouts, always-passed `loggedActions` and priced `missing_record`, `verificationProfile` plus `verificationRankabilityConsequence` in conduct/rankability, `cleanAuditCreditCents` and `stewardshipSignals` in scoring, and `operationsLogAlerts` in observation.
