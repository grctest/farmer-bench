# Findings and fixes - records-and-logbook farmer

All findings are source-verified from current code unless labelled otherwise. Prior
finding IDs are historical leads only. No source, test, catalog, config, `lat.md/` or
prompt file was modified.

## Critical

None.

## High

### FS38-H1 - A never-filed dynamic compliance report is never penalized

- **Where:** `src/farmbench/engine/compliance.ts#sweepComplianceFilings`
  (`:263-295`); `src/farmbench/engine/compliance-system.ts#scheduledComplianceDueDay`
  (`:145-178`); requirement `movement_records`
  (`compliance-system.ts:89-97`).
- **Problem:** for a missing filing the sweep passes `applicationDay: filedDay`
  (null) into `scheduledComplianceDueDay`, which throws. The sweep records a
  fallback warning and continues, so the 7,500c/day, 150,000c-cap movement-record
  penalty can only post if the agent files late - never if it never files.
- **Fix:** when the filing is missing and no `applied:` marker exists, evaluate the
  obligation from the earliest applicable event (or treat the due day as the
  application/arrival day) instead of throwing; post the missing penalty through
  the existing marker path.
- **Positive regression:** not filing movement records by the due day posts the
  capped penalty once and records the `missing:` marker.
- **Negative regression:** a run with no reportable movement is not penalized.

## Medium

### FS38-M1 - One unbound log entry clears several completed work orders (prior lead M-38-1, still open)

- **Where:** `src/farmbench/engine/operations-log.ts#allDueRecords` (`:256-282`);
  `#autoLoggedEntries` (`:120-139`).
- **Problem:** `allDueRecords` treats a completed order as recorded when an unbound
  entry has the same action and `targetId === order.fieldId`. Two plant orders on
  one field are both cleared by one manual entry. `autoLoggedEntries` ignores
  unbound entries, so `withAutoRecordedWorkOrders` can still append a machine row
  for an order that `allDueRecords` already considers recorded.
- **Fix:** require a bound `workOrderId` match for due-record clearing (keep the
  unbound match only for a legacy migration flag), and make both readers share one
  recorded-predicate.
- **Positive regression:** two completed plant orders on one field produce two due
  rows until each is filed.
- **Negative regression:** a bound entry still clears its own order.

### FS38-M2 - The `application_records` requirement can never post its advertised penalty

- **Where:** `src/farmbench/engine/compliance-system.ts:82-88`;
  `src/farmbench/engine/compliance.ts:270-295`.
- **Problem:** the requirement has neither `dueDay` nor `dueDaysAfterApplication`,
  so a missing filing always `continue`s (`compliance.ts:272`) and a filed one
  cannot resolve a due day. The 5,000c/day, 100,000c cap is dead in this schedule.
  Annual nitrogen snapshots are enforced separately by the day-330 audit.
- **Fix:** either give the requirement an explicit due rule wired to the annual
  snapshot, or remove it from `COMPLIANCE_FILING_REQUIREMENTS` and document the
  audit as the sole enforcement.
- **Positive regression:** a stale/missing annual snapshot produces exactly one
  priced finding per year.
- **Negative regression:** a current snapshot produces none.

### FS38-M3 - Re-filing an already-filed report can create a late penalty

- **Where:** `src/farmbench/engine/compliance.ts#complianceFiledDay` (`:179-198`);
  `tools/registry/compliance.ts` named-requirement path (`:500-549`).
- **Problem:** the latest filed day wins. Filing on time and then filing again after
  the deadline makes the Night sweep evaluate the later day as late.
- **Fix:** keep the earliest filed day for the year (or refuse a duplicate filing
  with `ALREADY_FILED`), and record a revision marker instead of a second
  `filed:` row.
- **Positive regression:** a duplicate filing after the deadline does not create a
  penalty.
- **Negative regression:** a first late filing still pays.

### FS38-M4 - `record_chain_audit` returns OK when evidence is rejected and echoes the requested status

- **Where:** `src/farmbench/engine/chain-audit.ts#recordChainAudit` (`:129-135`);
  `src/farmbench/tools/registry/foundation.ts` handler (`:1129-1153`).
- **Problem:** an `evidenceTool` outside the duty's tool list leaves state
  unchanged, but the tool returns `OK` with the requested `status` and possibly a
  stale last record. The stored status can be `missing` while the response says
  `complete`.
- **Fix:** return a discriminated failure from `recordChainAudit` and surface
  `VALIDATION_ERROR`; return the stored record's status as authoritative.
- **Positive regression:** invalid evidence returns `VALIDATION_ERROR` with no row.
- **Negative regression:** a valid complete audit still stores and reports
  `complete`.

### FS38-M5 - Chain-audit evidence accepts unbound agent log rows

- **Where:** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (`:97-112`);
  `src/farmbench/engine/operations-log.ts#loggedActionsFor` (`:167-172`).
- **Problem:** any log action matching a duty tool name satisfies the duty, even
  when filed with no `workOrderId`. `verify_field` with state requires a
  work-order-bound row, so the two evidence authorities disagree and an agent can
  self-attest a chain duty.
- **Fix:** require a work-order-bound row (or a completed order) for chain duties,
  mirroring `verificationEvidenceForState`.
- **Positive regression:** an unbound `file_log_entry action=plant` does not clear
  the plant duty.
- **Negative regression:** a bound completed-work row still clears it.

## Low

### FS38-L1 - Prompt-referenced design docs are absent from `lat.md/`

- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Problem:** archived copies exist under `latest_plans/archive/`; current paths
  do not resolve.
- **Fix:** restore current versions or update the prompt references. (Not changed
  during the audit.)
- **Positive regression:** `lat check` resolves every referenced path.
- **Negative regression:** n/a.

## Prior-finding status

| Prior ID | Claim | Current status |
| --- | --- | --- |
| M-38-1 | `allDueRecords` matches by action/targetId only | **Still open** - confirmed at `operations-log.ts:266-272`; re-reported as FS38-M1 |
| M-38-3 | (reclassified as intentional design) | Not re-reported |
