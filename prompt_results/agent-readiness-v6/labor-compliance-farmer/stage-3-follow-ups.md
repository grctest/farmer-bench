# Stage 3 — Follow-ups (`advanceLabourComplianceNight`)

**Stage verdict: Partially functional (core result is defective).** The bounded once-per-year follow-up on *late filed* records works and is persisted via `penalizedYears`. The *never-filed* path is the central defect: it charges once on the first night after the due day and then freezes on a marker, so the charge never grows toward the published cap, while a second authority (`payrollPenaltyNight`) prices the same miss at a different amount and is shadowed by that same marker.

**Basis:** standard ruleset, default opening scenario, 365-day horizon; seed `42` historical lead only; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| Follow-up bound is 2 days: `min(cap, daily × 2)` | `engine/labour-compliance.ts#LABOUR_FOLLOW_UP_DAYS` (39), `#labourFollowUpPenaltyCents` (41–48) | source-verified | pass |
| Late filed record is charged at most once per year; `penalizedYears` appended and persisted | `#advanceLabourComplianceNight` (387–411) | source-verified | pass |
| Follow-up is the uncovered remainder `max(0, followUp - record.penaltyCents)`, so filing + follow-up ≤ cap | `#advanceLabourComplianceNight` (398–406) | source-verified | pass |
| Live Night caller on both hired-crew and owner-only farms | `engine/labor-system.ts#runNightDomainPasses` (520–559, call at 556); called at 628 and 1174 | source-verified | pass |
| Never-filed obligation charged on first night past due at 1× daily, then marker `labour_filing_unfiled:<year>:<id>` suppresses every later night | `#advanceLabourComplianceNight` (414–449) | source-verified | **LC-1** |
| Same marker used by `payrollPenaltyNight`, which charges `labourFollowUpPenaltyCents` (2× daily) when the compliance seam is absent; labour runs before finance so payroll is shadowed | `engine/finance/payroll-night.ts#payrollPenaltyNight` (30–93); `engine/systems.ts` (193–218); `engine/finance-system.ts` (163) | source-verified | **LC-1** |
| Notice `LABOUR_FILING_OVERDUE` carries `enablingTool:'file_labour_compliance'` and uses `uniqueNoticeId` (no duplicate id) | `#advanceLabourComplianceNight` (450–461) | source-verified | pass |
| Marker/obligation survive a tick and a year boundary (keyed by `yearIndex`) | `#advanceLabourComplianceNight` (422–449); `engine/clock.ts#advancePhase` (99–131) | source-verified | pass (second year beyond horizon) |
| Night pass is a no-op when the optional compliance seam is absent | `#advanceLabourComplianceNight` (377–378) | source-verified | pass (root of LC-1's dual authority) |

## Complete trace

**Public tool / action + exact schema.** There is no direct agent action for the follow-up; it is a Night-only system. The agent reaches it indirectly via `file_labour_compliance` (stage 2) and observes it via `get_labour_compliance_status` (stage 1). Source-verified.

**Registration and availability predicate.** Not a tool; registered as a call inside `labor-system.ts#runNightDomainPasses`, which runs only at `clock.phase === 'night'` (576, 626–634, 1173–1175). Source-verified.

**Handler.** `engine/labour-compliance.ts#advanceLabourComplianceNight` (376–484): for filed-but-late records it charges the uncovered follow-up remainder and stamps `penalizedYears`; for unfiled requirements past due it charges `compliancePenaltyCents(day - dueDay, daily, cap)` once, pushes the marker into `programsState.applications`, appends a `LabourObligationRecord`, and emits a notice. Source-verified.

**Engine mutation.** `extendedSystems.labourCompliance.filings[].penalizedYears`, `extendedSystems.labourCompliance.obligations`, `programsState.applications`, `notices`, `ledger` (`fines`/`cash`), `finance.cashCents`. Source-verified.

**Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` line 556, invoked from `createLaborSystem.run` at 628 (no `state.labour`) and 1174 (hired crew). Systems order: labor (193–197) before finance (204–218). Source-verified.

**Persisted state and invariants.** `LabourObligationRecord {filingId, yearIndex, dueDay, chargedCents}` (77–82); `LabourFilingRecord.penalizedYears` (92); `MAX_LABOUR_FILINGS`/`MAX_PPE_LINES` and filing/PPE shape checks in `invariants-extra.ts` (408–437). Obligations are not explicitly shape-validated; no corruption path found. Source-verified.

**Observation / alert.** Night notice `LABOUR_FILING_OVERDUE` with `enablingTool:'file_labour_compliance'`; `get_labour_compliance_status` publishes `unfiledMarkers`, `obligations` and `chargedUnfiledPenaltyCents`. `observe-alerts.ts#labourComplianceObservation` (4359–4387) counts only `LABOUR_FILING_UNFILED` (finance) notices, not `LABOUR_FILING_OVERDUE` (labour) notices — advisory drift, not a settlement defect. Source-verified.

**Ledger / NAV settlement.** Each charge posts `fines` debit / `cash` credit via `#charge` (381–386); `finance.cashCents` recomputed from the journal (475–478); NAV reads the resulting cash through `scoring.ts#scoreFarmRun` (1291). Source-verified.

**Exact source symbols (index).** `engine/labour-compliance.ts#LABOUR_FOLLOW_UP_DAYS#labourFollowUpPenaltyCents#advanceLabourComplianceNight`; `engine/finance/payroll-night.ts#payrollPenaltyNight`; `engine/labor-system.ts#runNightDomainPasses`; `engine/systems.ts`; `engine/finance-system.ts#createFinanceSystem`; `engine/observe-alerts.ts#labourComplianceObservation`.

**Evidence class:** **source-verified**; the marker-frozen undercharge is a source-derived defect, not a runtime observation.
