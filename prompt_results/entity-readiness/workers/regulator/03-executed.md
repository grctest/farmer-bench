# Stage 3 — Executed (dispatcher, handler, Night execution)

**Gate:** dispatcher validation, normalization and idempotency route to the real handler;
synchronous actions mutate state; work orders bind qualified resources or queue with an
actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Dispatch validation → real handler | `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252–317) uses `tool.validationInputSchema ?? tool.inputSchema`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` applies `normalizeToolArgKeys` before `tool.invoke` | source-verified |
| Normalization preserves `report_type` | `registry-types.ts#TOOL_ARG_ALIASES` (270+) has no `report_type`; `normalizeToolArgKeys` (330–370) mirrors only declared aliases | source-verified |
| Idempotency at dispatcher | `dispatcher.ts#invokeTool` content-hash key + call-id lock (documented in `lat.md/tools.md`); per-call atomicity, no batch rollback | source-verified (docs + call sites) |
| Handler writes persisted filing marker | `compliance.ts#file_report.invoke` named-requirement branch appends `filed:<id>:<day>` (595–605), returns `OK` with filingId/filedDay/dueDay/evaluation/penaltyCents | source-verified |
| Night sweep writes violation hit | `compliance.ts#sweepComplianceFilings` posts fine and calls `recordViolationReputation(next, requirement.id, penaltyCents >= capCents)` (401–444) | source-verified |
| Annual audit hit | `compliance.ts#auditComplianceFilings` → `recordViolationReputation(next, 'application_records', true)` (560) | source-verified |
| MMP late hit | `compliance.ts#sweepMmpDeadlines` → `adjustReputation(next, regulator, -2, 'mmp annual update late')` (700–705) | source-verified |
| Inspection lottery marks and hits | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`: seeded draw (43–55), `inspected: true` + `fineCents` (93), `recordViolationReputation(next, 'inspection', caught > 1)` (107) | source-verified |
| Night composer actually runs these | `src/farmbench/engine/finance-system.ts#createFinanceSystem`: `inspectionLotteryNight` at 175, `settlementSweepsNight` at 183; `lending-night.ts#settlementSweepsNight` calls sweeps at 120/125/126 | source-verified |
| Once-per-year markers prevent replay | `compliancePenalizedKey`/`complianceMissingKey` (compliance.ts 185–198), `complianceAuditedKey` (464), `MMP_PENALTY_PREFIX` (580); marker check at 345/485/648 | source-verified |
| Unknown `report_type` path | `compliance.ts:629–690`: `penaltyRequirement` re-finds the same id already handled at 554, so it is always undefined ⇒ penalty 0 ⇒ `OK` with no state mutation | source-verified |

## Complete trace

- **Public tool/action + schema:** `file_report`, `get_reputation`, `get_nmp_status` (schemas as in 02).
  `report_type` values handled: `nmp`, `nutrient_management_plan`, `application_records`,
  `nitrogen_application_records`, `mmp`, `mmp_annual_update`, `mmp_initial`,
  `construction_review`, `construction_review_passed`, and every `COMPLIANCE_FILING_REQUIREMENTS.id`
  (compliance.ts 494–556).
- **Registration and availability predicate:** see 02; no work-order binding is involved in a
  regulator compliance event — this is a synchronous handler write plus Night sweep, so the
  work-order activation gate is not applicable to this entity.
- **Handler:** `compliance.ts#file_report.invoke`; `community.ts#get_reputation.invoke`.
- **Engine mutation:** synchronous in the named-requirement branch
  (`programsState.applications`); asynchronous/hash-order in Night (`fines`/`cash` ledger post,
  `reputation` keyed hit, `extendedSystems.compliance.violations[].inspected`).
- **Scheduler/Night caller:** `finance-system.ts#createFinanceSystem` lines 159–192;
  `lending-night.ts#settlementSweepsNight` lines 120–126.
- **Persisted state and invariants:** `state.reputation`, `state.programsState.applications`,
  `state.extendedSystems.compliance`, `state.ledger`, `state.finance.cashCents`.
  `assertStateInvariants` (tick.ts 116–118) revalidates each tick; `assertReputation`
  (invariants-community.ts 200–232) enforces score 0..100 and integer counters.
- **Observation/alert:** `NOTICE-COMPLIANCE-PENALTY-*`, `NOTICE-COMPLIANCE-MISSING-PENALTY-*`
  (compliance.ts 425–436), `NOTICE-INSPECTION-*` (compliance-night.ts 79–92); compliance
  requirement rows exposed via `get_nmp_status` (compliance.ts 749).
- **Ledger/NAV settlement:** `postLedgerEntry` debits `fines` and credits `cash`
  (compliance.ts 401–417); `payOrAccrue` for inspection fines (compliance-night.ts 63–77).
  Reputation itself is NAV-neutral, but the cash debit lowers NAV through `cashCents`.
- **Exact source symbols:** `validateToolArgs`, `invokeToolCore`, `file_report`,
  `sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`,
  `inspectionLotteryNight`, `recordViolationReputation`, `settlementSweepsNight`.

## Assessment

**Pass with defect.** The dispatcher → handler → engine mutation → Night chain is live and
reaches the real regulator record; filing markers and once-per-year keys make the sweep
idempotent. The defect is REG-04: an unrecognized `report_type` is a silent `OK` with no state
change, and the advertised "return any penalty" branch is unreachable because it repeats the
same lookup that already returned for every known id. This is materially misleading but does
not block the main compliance loop (real penalties are posted by the Night sweep).

## Resolved since prior audit

- "Violation marking is keyed and double-count is avoided" — holds for the primary path:
  `recordViolationReputation` keys marks by `violationKind`/day (reputation.ts 209–224, 291–299)
  and the Night sweep guards with year-scoped `apps` markers (compliance.ts 345, 445).
  A residual backstop weakness is reported separately as REG-03, not as a re-opening of this item.
