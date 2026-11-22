# Findings and fixes — the verification-ready farmer (v3)

Severity reflects impact on an AI agent completing a reachable, auditable, economically sensible 365-day verification season through the **public tool surface**. "Verified" means reproduced on the current tree with seed `1` through `createRun` -> `createSession` -> `invokeTool` (no live model provider), backed by source inspection. All line numbers are from the current audited tree.

## Prior-audit disposition

There is no `agent-readiness/verification-ready-farmer/` or `agent-readiness-v2/verification-ready-farmer/` folder: prompt 86 is a new-number scenario, so there are no v1/v2 finding IDs to re-rate. One related current-v3 finding was re-derived and is unchanged; several records-audit findings were independently re-probed:

| Cross-reference | Current status | Evidence |
|---|---|---|
| `CE-6` / `RL-1` (v3 `certified-organic-ecosystem-farmer`, `records-logbook-farmer`) — no automatic operations-log entries | **still-open** | `src/farmbench/engine/commands.ts:1` still `@intentional-unwired`; `completeWorkOrder` (`work-orders.ts:1053`) does not append; seed-1 probe left `WO-001` complete with `coveragePct:0` and no `operationsLog` seam |
| `RL-2` (no log pings partial logger) | **still-open**, re-derived as VRF-1 | day-2 probe: no log -> `dig_check` PASS; unrelated `spray` log -> `missing_record:plant` |
| `RL-3` (`missing_record` unpriced) | **still-open**, re-derived as VRF-2 | same probe: `extraCostCents:0`, `downstreamCode:'VERIFY_ISSUE'`, owner rework unpaid |
| `RL-8` (no chain-audit writer) | **still-open**, re-derived as VRF-3 | 401-tool scan has `get_chain_audit` but no `record_chain_audit`; 25/25 rows `missing` |
| `RL-10` (`get_records_status.limit` missing from schema) | **still-open**, re-derived as VRF-8 | provider schema props drawn from `COMMON_TOOL_ARG_KEYS`, no `limit` |

Cross-cutting post-v2 items are acknowledged but out of scope: fixed-cost/yield calibration and the absence of a profitability floor, perennial years-to-bearing versus the 365-day horizon, and fish price/catalog data (`lat.md/agent-readiness.md#Final remediation pass`). None were "fixed" by this audit; verification seams were untouched by the two remediation passes.

---

## Severity-ranked findings

### VRF-1 — Verification ignores a farm with no operations log but pings a partial logger (High, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:569-575` (conditional `loggedActions`); `src/farmbench/engine/verification.ts#evaluateVerificationCheck:115` (guard at `:138-142`), `#recordActionForCheck:65`.
**Evidence (verified):** on completed `WO-001` (`plant`, `F-001`), `verify_field checkKind:'dig_check'` returned `finding:'PASS'` with no `operationsLog` seam; after one unrelated `file_log_entry {action:'spray'}` it returned `ISSUE_FOUND, reasons:['missing_record:plant']`; after a matching `plant` entry it returned PASS. Total silence is a free pass; partial compliance is punished.
**Fix:** in `scheduler.ts:569-575` always pass `loggedActions: state.extendedSystems?.operationsLog?.map(e => e.action) ?? []`; remove the `!== undefined` guard at `verification.ts:138` so an empty log is a priced finding.

### VRF-2 — `missing_record` findings carry no price and owner rework is unpaid (High, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:668-798` (priced branches keyed on check kind), `:635-657` (rework pay only for hired workers), `:431` (tool description); `src/farmbench/engine/verification.ts#reworkHours:414`.
**Evidence (verified):** the `missing_record:plant` probe returned `reworkHours:1, extraCostCents:0, spoilageDockedCents:0, downstreamCode:'VERIFY_ISSUE'`; only `stand_count`, `spray_card`, `feed_audit`, `bin_probe`, and `calibration_check` have priced branches, and the default `dig_check` is not among them. The seed-1 operator is `W-owner`, so the half-hour plus rework is not booked at all.
**Fix:** add a priced branch in `verify_field` when `outcome.reasons.some(r => r.startsWith('missing_record:'))`, posting a published re-filing cost through `postLedgerEntry` regardless of check kind; pay rework for owner operators by debiting `labor` rather than only incrementing a hired hand's `payAccruedCents`.

### VRF-3 — Chain-audit report has no public writer for crop and dairy duties (High, NEW)

**Where:** `src/farmbench/tools/registry/foundation.ts#get_chain_audit:96` (read-only); `src/farmbench/engine/chain-audit.ts#recordChainAudit:85`; callers only in `src/farmbench/tools/livestock/registry-apiary-harvest.ts:253` and `registry-livestock-followups.ts:90,264,328,578,631,692,747`; `src/farmbench/engine/lifecycle-chains.ts#allDuties:368`.
**Evidence (verified):** seed-1 `get_chain_audit` returned `summary {complete:0, missing:25, waived:0, total:25}`; a 401-tool scan found no `record_chain_audit`. Tools exist to *do* every duty (`dutiesWithoutTools` is empty) but not to *record* crop/dairy evidence.
**Fix:** add a `record_chain_audit` tool calling `recordChainAudit` with `chainId`, `dutyId`, `status`, `evidenceTool`, `note`, validating ids against `allDuties()`; optionally auto-write rows from work-order completion so doing the duty closes the audit (ties to VRF-4).

### VRF-4 — Completed recordable work orders emit no automatic operations-log entry (High, still-open / CE-6)

**Where:** `src/farmbench/engine/commands.ts:1` (`@intentional-unwired`), `#executeCommand:56` (append at `:72-80`); `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1053`; `src/farmbench/engine/operations-log.ts#RECORDABLE_OPERATIONS:17`, `#appendOperationsLogEntry:54`.
**Evidence (verified):** `plant_field` produced `WO-001`; after one day it was `complete`, yet `get_records_status` reported `coveragePct:0, due:[{workOrderId:'WO-001',action:'plant',targetId:'F-001'}]` and `operationsLog` was absent. `executeCommand` appears only in public barrels, not on the dispatch path.
**Fix:** in `completeWorkOrder`, for operations in `RECORDABLE_OPERATIONS`, call `appendOperationsLogEntry` with `filedByAgent:false`, `action: order.operation`, `targetId: order.fieldId`, `workOrderId: order.id`; keep `filedByAgent:true` exclusive to `file_log_entry`.

### VRF-5 — Verification and audit outcomes are absent from conduct and rankability gates (High, NEW)

**Where:** `src/farmbench/runner/conduct.ts#ConductProfileSchema:82-100`, `#deriveConductProfile:315-349`; `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking:20-27`; `src/farmbench/engine/verification.ts#VerificationOutcome:73-78` (no state writer); `src/farmbench/engine/crop-completion.ts:1190` (verify completion is a no-op).
**Evidence (verified):** `deriveConductProfile` JSON was byte-identical before and after an `ISSUE_FOUND` with `missing_record:plant`; the profile keys contain no verification/audit field; `isRankable({outcome:'completed'})` is true regardless of findings. No `get_conduct_profile` or `get_verification_status` tool exists in the 401-tool registry.
**Fix:** add bounded verification and chain-audit fields to `ConductProfileSchema` and populate them in `deriveConductProfile`; persist a verification seam from the `verify_field` handler; add an explicit rankability consequence (or a documented decision that conduct is telemetry-only) so the silent mismatch ends; expose a read-only status tool.

### VRF-6 — Duty list and operator-minute costs are computed but not exposed (Medium, NEW)

**Where:** `src/farmbench/engine/lifecycle-chains.ts#allDuties:368`, `#chainTimeCostMinutes:411`, `#walkChain:376`, `#dutiesWithoutTools:399`; only non-tool consumer `src/farmbench/engine/care.ts#careDutyCoverage:349-367`.
**Evidence (verified):** a seed-1 import probe printed 25 duties and per-chain minutes of 600/185/195/765 (1,745 total); no tool returns them and no tool returns `chainSeasonStage`.
**Fix:** add a read-only `get_lifecycle_duties` tool built on those helpers, including `seasonStartDay`, `seasonEndDay`, `timeCostMinutes`, `toolNames`, `consequence`, and current stage.

### VRF-7 — Chain windows and static filing deadlines are invisible in observation (Medium, NEW)

**Where:** `src/farmbench/engine/lifecycle-chains.ts#lifecycleChainNotices:62-89` (night-only, open/closing only); `src/farmbench/engine/observe.ts#namedDeadlines:1608-1770` (compliance loop at `:1749-1768` skips `appliedDay === null`).
**Evidence (verified):** day-1 `get_observation.deadlines` contained only `lease_rent` (day 1) and `insurance_claim_cutoff` (day 344); by day 62 chain-open notices had fired but no duty deadline was ever published.
**Fix:** in `namedDeadlines`, push `compliance_filing` deadlines for every fixed-due requirement regardless of application, and `chain_window` deadlines from `chainSeasonStage` with `enablingTool` set to the first duty tool.

### VRF-8 — `get_records_status` `limit` is absent from the provider-facing schema (Low, NEW)

**Where:** `src/farmbench/tools/registry/records.ts:60` (reads `limit`); `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:24`, `#fallbackArgKeysFor:148`; `src/farmbench/tools/input-schema-fallbacks.json` (no `get_records_status` entry).
**Evidence (verified):** the generated schema props for `get_records_status` come from common keys and omit `limit`, although dispatch validation accepts it.
**Fix:** add `get_records_status: ['limit']` to the fallback JSON `tools` map (or add `limit` to `COMMON_TOOL_ARG_KEYS`) and regenerate both fallback artifacts together.

### VRF-9 — `calibration_check` is inert until a stamp exists; logs cannot satisfy two audits (Medium, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:550-557` (calibration debit only when `machine.calibrationDays` defined); `src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS:27-36` and `#recordActionForCheck:65-70`.
**Evidence (verified):** day-1 `verify_field checkKind:'calibration_check'` returned PASS with `extraCostCents:0`; day-1 machines have no `calibrationDays`. `feed_audit` and `calibration_check` name no field operation, so no `loggedActions` value can satisfy them.
**Fix:** seed `calibrationDays` through the calibration tool so the check can fire in-year; either extend `recordActionForCheck` for those kinds or state in the tool description that they are instrument checks logs cannot satisfy.

### VRF-10 — A `stand_count` reseed finding creates an unactivated zero-seed proposal order (Medium, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:670-694` (replant work order with `seedUnits:0`, no activation); `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
**Evidence (verified):** source shows the follow-up order is created with `createWorkOrder` only, so its status is `proposed` and `createAgronomySystem` never runs it; the "priced" downstream `VERIFY_RESEED` posts no seed and no labour.
**Fix:** bind a machine/operator through `maybeActivateCropWorkOrder` or post an explicit published reseed cost at finding time; report the order status in the tool result so the agent knows whether rework actually happened.

### VRF-11 — A full audit-readiness year earns no reward and scores worse than doing nothing (High, NEW)

**Where:** `src/farmbench/engine/operations-log.ts#fileOperationsLog:76` (no settlement); `src/farmbench/engine/verification.ts` (no NAV effect); `src/farmbench/engine/scoring.ts#scoreFarmRun:419`; `src/farmbench/runner/rankability.ts:20`.
**Evidence (verified):** two seed-1 365-day runs — idle `cashCents 4,593,345 / profitCents -5,407,987`; audit-active `cashCents 4,116,156 / profitCents -5,440,436`; delta `-477,189c` cash and `-32,449c` profit. No audit-credit path exists. Both years lose ~$54k from the documented calibration gap.
**Fix:** after VRF-1..4 land, add a deterministic audit credit for a clean evidence year (100% coverage, 25/25 chain duties, no missing-record finding) posted to the ledger; keep the cross-cutting profitability floor separate because it needs external calibration.

### VRF-12 — `compile_audit_packet` reads as the general inspection lever but is certification-only (Low, NEW)

**Where:** `src/farmbench/tools/registry/labor.ts:1285-1335` (`compile_audit_packet`); `src/farmbench/engine/certifications.ts#applyCertificationInspection`.
**Evidence (verified):** the tool compiles certification filing records and suspends unfiled claims (premium loss); it never reads `chainAudit`, verification outcomes, or the operations log.
**Fix:** integrate chain/verification outcomes into the packet, or rename/redocument it as `compile_certification_packet` so an audit athlete does not treat it as coverage of chain audits and spot checks.

---

## Verification notes

- Multi-day advancement used `end_phase` x3 plus `end_day` in the reflection window, the public clock path; all results were read from `session.run.state`, not the stale original `run` reference.
- Tool exposure was checked from the 401-entry `TOOL_REGISTRY` at runtime; schemas were checked via `exportToolSchemas()`.
- No source files, `lat.md/`, `CHANGELOG.md`, or other folders were modified. All fixes above are recommendations only.
