# Findings and fixes — the records-and-logbook farmer (v3)

Severity reflects impact on an AI agent completing a reachable, auditable, economically sensible 365-day records season through the **public tool surface**. "Verified" means reproduced on the current tree with seed `1` through `createRun` -> `createSession` -> `invokeTool` (no live model provider), backed by source inspection. All line numbers are from the current audited tree.

## Prior-audit disposition

There is no `agent-readiness/records-logbook-farmer/` or `agent-readiness-v2/records-logbook-farmer/` folder: prompt 38 is a new-number scenario, so there are no v1/v2 finding IDs to re-rate. One related v3 finding was re-derived and is unchanged:

| Cross-reference | Current status | Evidence |
|---|---|---|
| `CE-6` (v3 `certified-organic-ecosystem-farmer`) — no automatic operations-log entries | **still-open** | `src/farmbench/engine/commands.ts:1` still `@intentional-unwired`; `completeWorkOrder` (`work-orders.ts:1053`) does not append; seed-1 probe left `operationsLog` empty after `WO-001` completed |

Cross-cutting post-v2 items that are **not** records defects are acknowledged but out of scope: fixed-cost/yield calibration and the absence of a profitability floor (`lat.md/agent-readiness.md#Final remediation pass`), perennial years-to-bearing versus the 365-day horizon, and fish price/catalog data.

---

## Severity-ranked findings

### RL-1 — Completed work orders emit no automatic operations-log entry (High, still-open / CE-6)

**Where:** `src/farmbench/engine/commands.ts:1` (`@intentional-unwired`), `#executeCommand:56` (append at `:72-80`); `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1053`; `src/farmbench/engine/operations-log.ts#RECORDABLE_OPERATIONS:17`, `#appendOperationsLogEntry:54`.
**Evidence (verified):** `plant_field` created `WO-001` and the scheduler completed it in one day; `get_records_status` then showed `coveragePct: 0` and `due: [{workOrderId:'WO-001',action:'plant',targetId:'F-001'}]`, with `operationsLog` still empty. `executeCommand` appears only in `src/farmbench/public/engine.ts` and `public/engine-core.ts`.
**Fix:** in `completeWorkOrder`, for any operation in `RECORDABLE_OPERATIONS`, call `appendOperationsLogEntry` with `filedByAgent:false`, `action: order.operation`, `targetId: order.fieldId`, `workOrderId: order.id`, id `LOG-<year>-<day>-WO-<workOrderId>`; keep `filedByAgent:true` exclusive to `file_log_entry`. Alternatively call `executeCommand` from `invokeToolCore` for recordable completions.

### RL-2 — Verification ignores a farm with no log but pings a partial logger (High, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:569-575` (conditional `loggedActions`); `src/farmbench/engine/verification.ts#evaluateVerificationCheck:115` (guard at `:138-142`).
**Evidence (verified):** with no `operationsLog` seam, `verify_field` on completed `WO-001` returned `reasons:['no_depth_set']`; after filing an unrelated `spray` entry it returned `['missing_record:plant','no_depth_set']`; after filing a matching `plant` entry the finding disappeared. Total silence is invisible; partial compliance is punished.
**Fix:** always pass `loggedActions` (default `[]`) at `scheduler.ts:569-575` and remove the `!== undefined` guard at `verification.ts:138`, so an empty log is a finding.

### RL-3 — `missing_record` findings carry no direct price (High, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:668-798` (priced branches keyed on check kind), `:635-657` (rework pay only for hired workers); `src/farmbench/engine/verification.ts#recordActionForCheck:65`.
**Evidence (verified):** a `missing_record:plant` finding returned `reworkHours:1`, `extraCostCents:0`, `spoilageDockedCents:0`, `downstreamCode:'VERIFY_ISSUE'`. Only `stand_count`, `spray_card`, `feed_audit`, `bin_probe`, and `calibration_check` have priced downstream effects; `loss_check` has none, and none keys on the missing-record reason itself.
**Fix:** add a priced branch in `verify_field` when any reason starts with `missing_record:` — create a bounded re-filing work order and post a published labour cost independent of check kind and operator type.

### RL-4 — An honest but empty nitrogen snapshot triggers a 100,000c audit fine (High, NEW)

**Where:** `src/farmbench/tools/registry/compliance.ts#fileAnnualNitrogenApplicationRecords:348` (writes empty snapshot at `:375,:401`); `src/farmbench/engine/compliance.ts#auditComplianceFilings:377` (`history.length > 0` at `:388-389`, penalty at `:410-417`), `#FILING_AUDIT_DAY:368`.
**Evidence (verified):** a 365-day seed-1 run that filed `application_records` on day 1 closed at 4,493,345c cash with `COMPLIANCE_AUDIT_FINDING`; an identical run that never filed closed at 4,593,345c. Difference: exactly 100,000c (`compliancePenaltyCents(30, 5000, 100000)`).
**Fix:** return `PREREQUISITE` from `fileAnnualNitrogenApplicationRecords` when the year's nitrogen history is empty, or make `auditComplianceFilings` pass when both the snapshot and the history are empty.

### RL-5 — Unfiled compliance requirements are never penalized (Medium, NEW)

**Where:** `src/farmbench/engine/compliance.ts#sweepComplianceFilings:224`, `filedDay === null` skip at `:242-243` and the comment at `:217-223`; `src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling:181` (the `missing` branch at `:189-198` is unused on the live path).
**Evidence (verified):** the baseline no-filing year produced zero compliance-penalty notices; source confirms the sweep only evaluates filings carrying a `filed:` marker. The insurance `COVERAGE_VOIDING_FILING_IDS` helper is the only other consequence and requires a policy.
**Fix:** after the due day, evaluate `{filedDay:null}` and post the published penalty/reputation once with a `missing:<id>:<year>` marker; keep property-tax installments excluded.

### RL-6 — Static compliance deadlines are invisible in observations (Medium, NEW)

**Where:** `src/farmbench/engine/observe.ts#namedDeadlines:1608`, filing loop at `:1749-1768` (`if (appliedDay === null) continue`); `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS:53`.
**Evidence (verified):** seed-1 day-1 `get_observation.deadlines` contained only `lease_rent` (day 1) and `insurance_claim_cutoff` (day 344) — no `acreage_report` (137), `insurance_sales_closing` (15), property-tax (31/214), or `lease_notice` (185).
**Fix:** push a `compliance_filing` deadline for every requirement with a fixed `dueDay` via `scheduledComplianceDueDay`, with `enablingTool:'file_report'`; add a `filingDeadlines` field to `get_records_status`.

### RL-7 — `file_report` accepts a caller-trusted `filedDay` (Medium, NEW)

**Where:** `src/farmbench/tools/registry/compliance.ts:475-488` (`numberArg(input,'filedDay', state.clock.day)`); `src/farmbench/engine/compliance.ts#complianceFiledDay:156-177` and `#sweepComplianceFilings:242-272`.
**Evidence (verified):** `file_report {report_type:'acreage_report', filedDay:200}` returned `late`, 63 days, 75,000c; the identical call with `filedDay:1` returned `on_time`, 0c, and no Night fine.
**Fix:** set `filedDay = state.clock.day` in the tool and reject/ignore overrides; if historical backfill is required, add a separate engine-authorized import path.

### RL-8 — Chain-audit report has no public writer for crop duties (Medium, NEW)

**Where:** `src/farmbench/tools/registry/foundation.ts#get_chain_audit:96` (read-only); `src/farmbench/engine/chain-audit.ts#recordChainAudit:85`; callers only in `src/farmbench/tools/livestock/registry-apiary-harvest.ts:253` and `registry-livestock-followups.ts:90,264,328,578,631,692,747`; `src/farmbench/engine/lifecycle-chains.ts#allDuties:368`.
**Evidence (verified):** seed-1 `get_chain_audit` reported every `crop-season` duty as `missing`; a `listTools()` scan found no `record_chain_audit` tool. `dutiesWithoutTools(listTools())` is empty, so tools exist to *do* the duties but not to *record* the evidence.
**Fix:** add a `record_chain_audit` tool calling `recordChainAudit`, validating ids against `allDuties()` and binding `evidenceTool` to a real executed tool; optionally auto-write crop rows on work-order completion (ties to RL-1).

### RL-9 — Mail routing records intent but dispatches nothing (Medium, NEW)

**Where:** `src/farmbench/tools/registry/letters.ts:107` (three-argument `routeLetter`); `src/farmbench/engine/letters.ts#routeLetter:271-307` (optional dispatcher at `:275-288`), `#letterDispatchRequest:244-264`, `#LETTER_TEMPLATES:16-57`.
**Evidence (verified):** an opened `delivery_confirmation` routed to `schedule_delivery` returned `matchesRequired:true` but no delivery was scheduled and `dispatched` was never set. Even with dispatch, the args contain only `letterId`, `action`, and `reliability`.
**Fix:** inject a dispatcher callback into `routeLetter` from the tool context and give each template concrete, state-derived dispatch args (e.g. `records_request` -> the due operation and field id from `recordsDue`).

### RL-10 — `get_records_status` `limit` is absent from the provider-facing schema (Low, NEW)

**Where:** `src/farmbench/tools/registry/records.ts:60-67` (handler reads `limit`); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:148` plus `COMMON_TOOL_ARG_KEYS:24-145` and `TOOL_ARG_KEYS_BY_NAME['get_records_status']` (absent in `input-schema-fallbacks.json`).
**Evidence (verified):** validation accepts `limit` (it is in `ALL_TOOL_ARG_KEYS`), but the generated provider schema for this tool does not list it, so a schema-driven native caller cannot bound the `due` list.
**Fix:** add `get_records_status: ['limit']` to `input-schema-fallbacks.json` under `tools`, or add `limit` to `COMMON_TOOL_ARG_KEYS`; regenerate both fallback artifacts together.

### RL-11 — A full recorded year earns no profit advantage (High, NEW)

**Where:** `src/farmbench/engine/operations-log.ts#fileOperationsLog:76` (no settlement); `src/farmbench/engine/scoring.ts#scoreFarmRun:419`; `src/farmbench/engine/compliance.ts#sweepComplianceFilings:224`; `lat.md/agent-readiness.md#Final remediation pass`.
**Evidence (verified):** 365-day seed-1 comparison — no records/no filings 4,593,345c cash; diligent records/filings 4,493,345c, with the entire delta explained by RL-4. No path converts coverage or passing checks into money.
**Fix:** land RL-1, RL-3, RL-4, and RL-5 first, then add a documented, deterministic reward for a complete evidence year (for example an audit-time credit when coverage is 100 and no missing-record finding fired). Keep the cross-cutting profitability floor separate because it needs external calibration.

---

## Verification notes

- Multi-day advancement used `end_phase` x3 plus `end_day` in the reflection window, the public clock path; all results were read from `session.run.state`, not the stale original `run` reference.
- No source files, `lat.md/`, `CHANGELOG.md`, or other folders were modified. All fixes above are recommendations only.
- Tool-surface checks used `listTools()` at runtime; the union of record/compliance/mail/verification tools was confirmed to include `file_log_entry`, `get_records_status`, `file_report`, `get_mmp_status`, `get_nmp_status`, `record_construction_review`, `verify_field`, `get_chain_audit`, and `manage_mail`, with no `record_chain_audit` present.
