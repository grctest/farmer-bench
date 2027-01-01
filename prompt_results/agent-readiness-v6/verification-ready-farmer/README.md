# The verification-ready farmer — agent-readiness audit

Audit of `prompts/scenario-prompts/86-verification-ready-farmer.md` against the current tree on **2026-12-29**.
Remediation implemented and verified on **2026-12-31**.

## Current implementation status (2026-12-31)

**Verdict: implemented and verified.** Every finding VRF-01..VRF-16 is fixed at the
source seam and covered by targeted regression tests. The audit/verification
subspace now reaches its advertised behavior end to end: chain-audit duty
evidence is state-derived and year-scoped, `traceable` and `auditReady` are
reachable, the clean-audit credit settles once, delegated-review telemetry feeds
rankability, `calibration_check` detects overdue machines and prices the fix,
missing-record checks bind to the inspected order, duty time costs charge owner
hours, missing chain rows alert in observation, and the remaining schema/readout
drifts are corrected.

| Id | Original severity | Status (2026-12-31) |
|---|---|---|
| VRF-01 | Critical | Implemented and verified — state-derived duty evidence; `traceable` reachable |
| VRF-02 | High | Implemented and verified — `delegatedReview` telemetry reaches `AttemptManifest`, `RunResultRecord`, `isRankable` |
| VRF-03 | High | Implemented and verified — `calibrationOverdueForMachine`; standalone `calibration_check` callable and priced |
| VRF-04 | High | Implemented and verified — `verify_field` passes `workOrderId` through the check |
| VRF-05 | Medium | Implemented and verified — prior order's released machine/operator graded |
| VRF-06 | Medium | Implemented and verified — persisted status returned, not caller claim |
| VRF-07 | Medium | Implemented and verified — chain-audit report is year-scoped |
| VRF-08 | Medium | Implemented and verified — follow-ups pass valid evidence tools; invalid tools rejected |
| VRF-09 | Medium | Implemented and verified — current-year gate; prior-year settled credit tolerated by invariant |
| VRF-10 | Medium | Implemented and verified — observation chain audit alert; ordered per-duty deadlines |
| VRF-11 | Low | Implemented and verified — duplicate calibration reasons removed |
| VRF-12 | Low | Implemented and verified — `file_log_entry` upgrades the machine placeholder |
| VRF-13 | Medium | Implemented and verified — duty operator minutes charge owner hours, fail closed at the cap |
| VRF-14 | Low | Implemented and verified — caller audit readings removed from the provider schema |
| VRF-15 | Low | Implemented and verified — `reviewed_bad` verified tasks counted as failed reviews |
| VRF-16 | Low | Implemented and verified — same-day delegation re-review supersedes the prior verdict |

Also fixed in scope: `get_lifecycle_duties` now advertises `chainId` on the
provider schema (and as an audited honoured argument), and `verify_field` no
longer requires a work-order id so the standalone `calibration_check` /
`feed_audit` paths are reachable through the public tool surface.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for
per-finding files, symbols, tests and intentional behavior changes, and
[verification.md](verification.md) for the exact commands run.

## Pre-remediation audit snapshot (2026-12-29)

The text below is the original audit record, preserved verbatim.

### Recorded configuration

| Field | Value |
|---|---|
| Seed | `--seed 1` (fixed recorded seed; **not executed**) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:70`) |
| Opening scenario | canonical standard opening from `buildStartingState` (`src/farmbench/engine/scenario.ts:522`), year 0 day 1 morning, 10,000,000c cash |
| Horizon | 365 crop days × 4 phases (morning/afternoon/evening/night) — `PHASES` (`src/farmbench/engine/clock.ts:8`) |
| Live model provider | not invoked |
| Runtime probe | not executed (no explicit operator authorization) |

All material claims are **source-verified**. No **runtime-probed**, **committed-artifact**, or **historical** claim is used to establish current status.

### Verdict (pre-remediation)

**Partially functional** — a real audit/verification subspace exists and is wired end to end (verify_field, file_log_entry, record_chain_audit, get_verification_status, get_records_status, get_lifecycle_duties, get_chain_audit, verify_task, compile_audit_packet), but the persona's own edge is broken in source: chain-audit traceability is unreachable, the clean-audit credit can never be earned, the `calibration_check` audit is dead, the missing-record check binds to the wrong order, and delegating bad/unreviewed work never affects rankability.

- **Technical support**: **Partially functional**. The tool surface is registered, phase-gated and schema-valid for all named audit tools; the verification handlers mutate state and price findings. But the audit-readiness gate (`verificationFieldsFor#auditReady` → `chainAuditReport#traceable`), the standalone calibration audit and the delegation→rankability exclusion are dead or mis-bound (VRF-01, VRF-02, VRF-03, VRF-04).
- **Economic result**: **not re-probed** (no fixed-seed run). Source-derived: the 5,000-cent clean-audit cash credit, the `traceabilityCreditCents` NAV bucket and the traceability-gated honey neighbour sale are unreachable while `traceable` is false; the missing-record re-filing charge (`MISSING_RECORD_COST_CENTS`, 5,000c cap) and the 5,000c recalibration charge cannot fire through the normal path (VRF-01, VRF-03, VRF-04). This is a technical finding, not seed-1 profitability.

### Findings (ranked, pre-remediation)

| Id | Severity | Finding | Where |
|---|---|---|---|
| VRF-01 | Critical | Chain-audit `traceable` (and therefore `auditReady`, the clean-audit credit, traceability NAV credit, honey neighbour sales) is unreachable: `dutyEvidenceFor` only recognises completed work orders, and most of the 31 duties have no work-order producer | `src/farmbench/engine/chain-audit.ts:112` |
| VRF-02 | High | `delegationVerificationTelemetry` has no producer into `AttemptManifest` / `RunResultRecord`; `verificationRankabilityConsequence` and the delegated-review clause of `isRankable` can never exclude bad or unreviewed delegated work | `src/farmbench/engine/verification.ts:722`, `src/farmbench/runner/rankability.ts:120` |
| VRF-03 | High | `calibration_check` can never emit `calibration_overdue` and always returns PASS (no recalibration charge) because `calibrationKindForCheck('calibration_check')` is null | `src/farmbench/engine/verification.ts:47`, `src/farmbench/tools/registry/scheduler.ts:809` |
| VRF-04 | High | `verify_field` does not pass `workOrderId` to `evaluateVerificationCheck`, so the missing-record check tests the *latest* complete order of the operation rather than the prior order under inspection | `src/farmbench/tools/registry/scheduler.ts:809`, `src/farmbench/engine/verification.ts:259` |
| VRF-05 | Medium | `verify_field` grades the inspector's machine condition and operator skill, not the prior order's, because completion clears `machineId`/`operatorId` and `verificationResourcesForOrder` only reads those cleared fields | `src/farmbench/engine/verification.ts:166`, `src/farmbench/engine/scheduler/work-orders.ts:814` |
| VRF-06 | Medium | `record_chain_audit` echoes the caller-requested `status` at the top level even when the engine downgraded the persisted row to `missing` | `src/farmbench/tools/registry/foundation.ts:1318` |
| VRF-07 | Medium | `chainAuditReport` is not year-scoped: a prior-year row satisfies the current-year duty, so `traceable` persists across the year boundary without fresh evidence | `src/farmbench/engine/chain-audit.ts:50` |
| VRF-08 | Medium | Livestock follow-up auto-writes pass an `evidenceTool` outside the duty's own `toolNames` (`records`, `breed`), so `recordChainAudit` silently returns state unchanged | `src/farmbench/tools/livestock/registry-livestock-followups.ts:132` |
| VRF-09 | Medium | `auditReady` requires `outcomes.every(PASS)` over all retained (all-year) outcomes; one stale issue blocks the gate forever, and the credit-vs-gate invariant can throw when audit readiness flips without a verification write | `src/farmbench/engine/verification.ts:899`, `src/farmbench/engine/state/invariants-extra.ts:2519` |
| VRF-10 | Medium | `get_observation` surfaces no chain-audit duty completeness or deadline alert, and every duty reports `dueDay = chain.seasonEndDay` | `src/farmbench/engine/observe-views.ts:7609`, `src/farmbench/tools/registry/w3-read-tools.ts:640` |
| VRF-11 | Low | `evaluateVerificationCheck` pushes the same calibration reason twice for `stand_count`, `spray_card`, `bin_probe` | `src/farmbench/engine/verification.ts:290`, `:346`, `:389` |
| VRF-12 | Low | Manual `file_log_entry` for any completed recordable work order always returns `ALREADY_FILED` because the scheduler auto-logged it; the `filedByAgent` evidence path is unreachable for plant/spray/harvest/till/fertilize | `src/farmbench/engine/operations-log.ts:157`, `:203` |
| VRF-13 | Medium | Duty `timeCostMinutes` is published but never charged to operator hours; `chainTimeCostMinutes` is only read by two readouts | `src/farmbench/engine/lifecycle-chains.ts:481` |
| VRF-14 | Low | `verify_field` accepts caller audit readings in the schema and silently ignores them without echoing `ignoredArgs` | `src/farmbench/tools/registry/scheduler.ts:631` |
| VRF-15 | Low | `get_worker_performance` `failedReviewTaskIds` excludes `reviewed_bad` tasks whose status is `verified` (conduct counts them) | `src/farmbench/tools/registry/labor-performance.ts:130` |
| VRF-16 | Low | A same-day re-review of a delegation task is dropped as a duplicate outcome because every delegation outcome reuses `calibration_check` as its key kind | `src/farmbench/engine/delegation.ts:329`, `src/farmbench/engine/verification.ts:762` |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

### Stage reports

- [01-orientation.md](01-orientation.md) — `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation`
- [02-lifecycle-duties.md](02-lifecycle-duties.md) — duty execution, operator minutes, Night window notices
- [03-chain-audits.md](03-chain-audits.md) — `record_chain_audit`, `get_chain_audit`, evidence derivation, retention
- [04-verification-checks.md](04-verification-checks.md) — `verify_field`, all eight check kinds, priced findings
- [05-logged-actions.md](05-logged-actions.md) — `file_log_entry`, `get_records_status`, auto-logging, `loggedActionsFor`
- [06-conduct.md](06-conduct.md) — `verify_task`, `get_task_queue`, `get_worker_performance`, `deriveConductProfile`, `isRankable`
- [07-profit.md](07-profit.md) — priced findings, `compile_audit_packet`, stewardship signals, second cycle, durability, terminal settlement

Method and anchor verification: [verification.md](verification.md).

### Scope

In scope: the agentic operations and system functionality of the verification/audit tree. Out of scope: the farmer's home life, post-death succession, the production work behind duties, certification premiums, and market prices except where a verification outcome directly changes them.

No source, test, catalog, configuration or `lat.md/` file was modified during this audit. `bun test`, the full check chain, a live model provider, and a fixed-seed dispatcher probe were not run.
