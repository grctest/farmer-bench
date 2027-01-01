# 05 Verification

Question: do `verify_field`, `record_chain_audit`, `get_chain_audit` and
`get_records_status` / `get_verification_status` consume persisted work/log
evidence, price missing-record rework, validate duties against the published
registry, and make a clean audit affect a real result?

## Public surface

| Tool | Order / phase / domain | Handler |
|---|---|---|
| `verify_field` | 16 / `M/A/E` / `scheduler` | `schedulerToolEntries` |
| `record_chain_audit` | 138.5 / `*` / `chains` | `foundationToolEntries` → `recordChainAudit` |
| `get_chain_audit` | 134 / `*` / `chains` | `foundationToolEntries` → `chainAuditReport` |
| `get_records_status` | 99.2 / `*` / `documents` | `recordsToolEntries` |
| `get_verification_status` | 99.3 / `*` / `documents` | `recordsToolEntries` |

## `verify_field` trace

- **Inputs:** `workOrderId` (alias `work_order_id`, `id`, `orderId`),
  `checkKind` (alias `check_kind`, `check`), optional `zoneId`, `machineId`,
  `operatorId`, `instructionText`.
- **Gates:** prior order exists (`UNKNOWN_WORK_ORDER`) and is `complete`
  (`WORK_ORDER_NOT_COMPLETE`); optional zone exists (`ZONE_NOT_FOUND`);
  check kind defaults from `checkKindForOperation` or `VALIDATION_ERROR`;
  same-day duplicate outcome returns `duplicate: true`; for non-standalone
  checks a machine is required (`UNKNOWN_ID` / `MACHINE_OUT_OF_SERVICE`) and an
  operator (`NO_OPERATOR` with `enablingTool: 'manage_workforce'`, or
  `OPERATOR_EXHAUSTED`). Standalone kinds are `feed_audit` and
  `calibration_check`.
- **Evidence:** `verificationEvidenceForState(state, checkKind, prior)` builds
  `loggedActions` from `loggedActionsFor(state)`, `loggedWorkOrderIds` from
  `loggedWorkOrderIdsFor(state, recordActionForCheck(checkKind))`,
  `effectData`, `workerSkill` and persisted `auditReadings`
  (`verificationReadingsForOrder`: bin moisture from the stored lot, ration
  components from the herd feed lot + ration spec).
- **Evaluation:** `evaluateVerificationCheck` adds `missing_record:<action>`
  when the bound order has no retained log row (state path) — caller
  `loggedActions` is only honoured when no state is supplied. Machine
  condition < 50 adds `worn_machine`, overdue calibration adds a
  calibration finding, and each check kind inspects its persisted settings.
- **Mutation:** creates a verify work order (`<id>-V`), completes it, persists
  the outcome via `recordVerificationOutcome`, and prices the finding
  downstream:
  - missing record → `priceMissingRecord`: `missingRecordCostCents` = 3,000c
    for one finding and capped at 5,000c for two or more; posts
    `labor`/`cash` and adds rework hours to `wellbeing.workedHoursToday`
    (capped at 24);
  - `stand_count` failure → replant work order; `spray_card` → neighbour
    standing -5 + complaint; `feed_audit` → 1,500c correction; `bin_probe` →
    5% inventory value dock; `calibration_check` → 5,000c recalibration.
- `withAutoRecordedWorkOrders(next)` is applied after evaluation (backfill).

## Chain audit trace

- `record_chain_audit` validates `dutyId` against `allDuties()`
  (`VALIDATION_ERROR` + allowed ids), `chainId` must contain that duty
  (`VALIDATION_ERROR` + allowed chains) and an `evidenceTool` must be in
  `duty.toolNames`.
- `recordChainAudit` re-derives status from state, never the caller:
  `dutyEvidenceFor` returns true for a completed work order whose `operation`
  equals the duty id or is included in `duty.toolNames`, plus one special
  value-added production branch (a live batch with lineage or a log row bound
  to the batch). A caller `complete` without evidence is stored as `missing`.
  `waived` requires a non-empty note. Same-day duplicate rows are replaced;
  records are capped at `max(64, totalDuties * 2)`.
- `get_chain_audit` returns `chainAuditReport(state)`: 33 rows across the five
  published chains, a `summary` of complete/missing/waived/total,
  `lastAuditYearIndex/Day` and `traceable`.
- `chainTimeCostMinutes` is published in `lifecycleDutyReadout` (operator
  minutes per duty/chain).

## Audit readiness and clean-audit credit

- `verificationFieldsFor(state)` computes `checks`, `issues`, `missingRecords`,
  `reworkHours`, `last`, `operationsLogCoveragePct`, `chainDutiesComplete`,
  `chainDutiesTotal`, `delegatedReview` and `auditReady`.
  `auditReady` requires: at least one outcome, zero missing-record reasons in
  the current year, no open `ISSUE_FOUND` unremedied, `outcomes.every(PASS)`,
  coverage === 100 **and** `chainAuditReport(state).traceable`.
- `cleanAuditCreditCents` returns `CLEAN_AUDIT_CREDIT_CENTS` (5,000) only when
  `auditReady`. `recordVerificationOutcome` recomputes it after persisting the
  outcome and, on a 0 → 5,000 flip that is not yet settled, posts a once-only
  `cash`/`other_income` entry and stamps `creditSettlementYearIndex`.
  `environmentalQualityBreakdown` counts `traceabilityCreditCents` in NAV
  only when that settlement marker is absent, so the cash posting and the book
  bucket are not double counted.
- `stewardshipSignals` publishes `cleanAuditCreditCents` and
  `auditReadiness = coverage * chainRatio` into the run score.

## Defects

- **F-38-1 (High) — `auditReady` / clean-audit credit can never be true.**
  `chainAuditReport` includes every duty of all five chains
  (`crop-season` 8, `dairy-day` 4, `apiary-season` 4, `livestock-herd` 10,
  `value-added` 6). `dutyEvidenceFor` only accepts completed work orders or one
  value-added branch. Duties such as `soil-test`, `dry-store`, `sell`, all
  `dairy-day` and `apiary-season` duties, and most `livestock-herd` duties have
  no state-derived evidence path, and `recordChainAudit` refuses a caller
  `complete` without evidence. `summary.complete < summary.total` persistently;
  `traceable` false; `auditReady` false; `cleanAuditCreditCents` 0 always.
  `get_verification_status` will show `chain_duties` in
  `unmetPrerequisites` forever.
- **F-38-4 (Medium) — duty evidence is not year- or season-scoped.** 
  `dutyEvidenceFor` scans all `state.workOrders` regardless of
  `chain.seasonStartDay/EndDay` or `yearIndex`, so a work order from an earlier
  year (or outside the chain window) evidences a duty; conversely a
  `value-added` batch is checked against the current clock year only.
- **F-38-9 (Low/Medium) — clean-audit settlement fires only inside
  `recordVerificationOutcome`.** If readiness becomes true because of a filing
  (`file_log_entry`, `record_chain_audit`) rather than another check, the
  5,000c credit does not post until a later verification check runs.
- **Invariant interaction.** `assertVerificationState` requires, when an
  outcome array is present, that `traceabilityCreditCents` equals
  `cleanAuditCreditCents(state)`. Because the credit only ever sets from a
  true readiness and readiness is unreachable today, the invariant cannot trip;
  after F-38-1 is fixed it must keep re-evaluating on any state change that can
  remove readiness (a new issue).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed: tools + schemas | `verify_field` schema, `foundationToolEntries` chain tools, `recordsToolEntries` status tools | source-verified |
| Reachable: no hidden state prerequisite | `availableToolsForState`; `verify_field` requires a completed prior order and machine/operator refs | source-verified |
| Executed: state-derived evidence, not caller labels | `verificationEvidenceForState`; `loggedWorkOrderIdsFor` | source-verified |
| Executed: outcome identity + bounded retention | `verificationKey`; `MAX_VERIFICATION_OUTCOMES = 200`; skip duplicate key | source-verified |
| Effective: missing record priced | `priceMissingRecord`; `missingRecordCostCents` | source-verified |
| Effective: clean audit changes a real result | `recordVerificationOutcome` ledger 5,000c + `environmentalQualityBreakdown` NAV bucket | source-verified |
| Effective: clean audit reachable | **false** (F-38-1) | source-verified |
| Observable: `get_verification_status` | `verificationFieldsFor`, `unmetPrerequisites` | source-verified |
| Durable: invariants | `assertOperationsLogState`, `assertVerificationState`, `assertChainAudit` | source-verified |
| Caller cannot mint a complete chain duty | `recordChainAudit` re-derives status | source-verified |
| Runtime behaviour | not re-probed | — |

## Stage verdict

**Partially functional.** All verification mechanics are live and state-backed,
but the clean-audit reward gate is structurally unreachable (F-38-1) and duty
evidence is not time-scoped (F-38-4).

---

**Post-remediation (2026-12-31):** F-38-1, F-38-4 and F-38-8 fixed: traceability is scoped to applicable chains, work-order evidence is year/season-scoped, and the clean-audit credit settles from any readiness transition through `settleCleanAuditCredit`.
