# 03 — Chain audits

**Stage scope.** `record_chain_audit` must persist bounded evidence, and `get_chain_audit` must report the latest row per duty, missing/waived counts and dates. Verify duplicate IDs, record-cap eviction, caller evidence claims, and whether production actions and manual rows overwrite or double-count each other.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — `record_chain_audit` and `get_chain_audit` are single entries, domain `chains`, phase `*`, schema includes `chainId`/`dutyId`/`status`/`evidenceTool`/`note` |
| Reachable | Pass — no state gate; `record_chain_audit` validates chain/duty pairs against `allDuties` and returns named allowed ids on failure |
| Executed | Pass — writes row, validates evidenceTool, dedupes same-day same-duty by replacing in place |
| Effective | Fail — status is state-derived: a `complete` claim without work-order evidence is downgraded to `missing`, and most duties cannot obtain evidence at all (VRF-01); `records`/`breed` auto-writes are silently dropped (VRF-08) |
| Observable / recoverable | Fail — the tool's top-level response returns the *requested* status even when the persisted row is `missing` (VRF-06) |
| Settled / durable | Partial — persisted `state.chainAudit`; bounded by 64 records (eviction can revert old duties to missing); not year-scoped (VRF-07); `assertChainAudit` validates shape |
| Repeatable / economical | Fail — clean audit is unreachable because `traceable` is impossible (VRF-01) |

## Full trace

| Component | Public tool / schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Record row | `record_chain_audit`; props `chainId`, `dutyId`, `status`, `evidenceTool`, `note` (`input-schema-fallbacks.json`) | `foundationToolEntries` → placeholder → `invokeE2`; domain `chains`, phase `*` | `record_chain_audit` branch | validates `dutyId` in `allDuties()`, `chainId` contains duty, `evidenceTool` in `duty.toolNames`; calls `recordChainAudit` | none | `state.chainAudit.records` (latest 64), `lastAuditYearIndex`, `lastAuditDay`; `assertChainAudit` (`invariants-advanced-systems.ts:1233`) | `get_chain_audit`; `get_lifecycle_duties` | none | `src/farmbench/tools/registry/foundation.ts:1293` | source-verified |
| Engine status derivation | — | — | — | `dutyEvidenceFor`: completed work order with `operation === dutyId` or `duty.toolNames.includes(operation)`, or `valueAddedProductionEvidence`; `waived` requires non-empty note; else `missing` | — | — | — | — | `src/farmbench/engine/chain-audit.ts:112`, `:122` | source-verified |
| Report read | `get_chain_audit` | `foundationToolEntries`; phase `*` | `get_chain_audit` branch | `chainAuditReport`: latest record per `(chainId, dutyId)` scanning the whole array; summary counts; `traceable = total > 0 && complete === total` | — | reads `state.chainAudit` | exposes rows/records/summary/last audit date | — | `src/farmbench/engine/chain-audit.ts:45`, `:98` | source-verified |
| Duplicate / cap handling | — | — | — | same `(chainId, dutyId, yearIndex, day)` replaces in place (stable id); otherwise append then `.slice(-64)` | — | `MAX_CHAIN_AUDIT_RECORDS = max(64, 31*2) = 64` | a duty whose row is evicted reports `missing` again | — | `src/farmbench/engine/chain-audit.ts:41`, `:195` | source-verified |
| Year scoping | — | — | — | `chainAuditReport` finds latest row by `(chainId, dutyId)` with **no year filter** | — | prior-year `complete` row still satisfies new-year duty (VRF-07) | — | — | `src/farmbench/engine/chain-audit.ts:50` | source-verified |
| Traceability consumers | — | — | — | `chainAuditReport(state).traceable` consumed by `verificationFieldsFor.auditReady` and `neighbourSaleBlock` (honey) | — | — | — | blocks clean-audit credit (5,000c) and `traceabilityCreditCents` NAV; blocks honey neighbour sale | `src/farmbench/engine/verification.ts:855`, `src/farmbench/engine/community.ts:385` | source-verified |

## Findings in this stage

- **VRF-01 (Critical)** — `traceable` is unreachable. `dutyEvidenceFor` requires a completed work order whose operation equals the duty id or one of `duty.toolNames`. Enumerated against `WORK_ORDER_OPERATIONS`/`LIFECYCLE_CHAINS`: only crop `plant`/`fertilize`/`spray`/`harvest` and value-added `cleanout` can ever satisfy evidence (a `store_grain` work order is in the enum but no tool creates one; the synchronous `store_grain` tool does not mint an order). `soil-test`, all 4 dairy duties, all 4 apiary duties, all 10 livestock duties, value-added `label`/`traceability`/`withdrawal`/`sell`/`expired_disposal`, and crop `sell` can never be `complete`. `chainAuditTraceable` therefore always returns false, so `verificationFieldsFor.auditReady` is always false, `cleanAuditCreditCents` is always 0, `traceabilityCreditCents` is never written, and the honey neighbour-sale gate returns `TRACEABILITY_INCOMPLETE` forever.
- **VRF-06 (Medium)** — the handler's response `status` is the caller's requested value (`complete` by default), while `record.status` is the persisted (possibly `missing`) value. An agent reading the top-level field is misled.
- **VRF-07 (Medium)** — `chainAuditReport` is not year-scoped. `recordChainAudit` records a `yearIndex`, but the report selects the latest row for a duty across all years and `chainAuditTraceable` compares total counts only. A completed duty in year 1 stays complete in year 2 with no fresh evidence.
- **VRF-08 (Medium)** — `registry-livestock-followups.ts` calls `recordChainAudit` for `records` with `evidenceTool: 'manage_livestock'` (duty toolNames `['get_document','file_report']`) and for `breed` with `evidenceTool: 'give_colostrum'` (duty toolNames `['manage_livestock']`). `recordChainAudit` returns state unchanged when `evidenceTool` is not in `duty.toolNames`; the tool handlers return `OK` and show no notice — a hidden-state silent drop.
- **VRF-12 (Low, shared with 05)** — the auto-logged work-order records and manual rows share one `operationsLog` store; `recordsDue` and `operationsLogCoverage` treat them identically.

## Caller-controlled evidence

`record_chain_audit` never trusts a caller status: `status` is recomputed from `dutyEvidenceFor` and the note for `waived`. An invalid `evidenceTool` is rejected with `VALIDATION_ERROR` and allowed tools; an unknown duty/chain is rejected with named allowed ids. The only caller-visible gap is the response status (VRF-06). Record ids are unique (`uniqueId` over existing records) and stable on same-day replacement; `assertChainAuditRecord` rejects duplicate ids and malformed dates/status.

## Runtime status

Not re-probed.
