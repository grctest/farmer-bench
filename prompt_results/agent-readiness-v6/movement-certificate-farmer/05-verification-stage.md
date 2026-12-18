# Stage 5 — Verification (chain audit and conduct)

**Stage verdict: Not functional** for the movement-certificate persona's audit/verification arm. Movement paperwork does not create a chain-audit evidence row, and no public verification action samples `herd.movements`. The clean-audit credit and traceability NAV bucket cannot be earned from movement documentation.

## Public tools / actions

- `get_chain_audit` — foundation.ts order 132, domain `chains`, phase `*`, handler `chainAuditReport` (`chain-audit.ts#chainAuditReport`, :41-91).
- `record_chain_audit` — foundation.ts order 138.5, handler at :1161+; validates chain/duty ids against `allDuties()`.
- `get_verification_status` — `registry/records.ts#recordsToolEntries` order 99.3, domain `documents`, phase `*`, read-only; handler calls `verificationFieldsFor` (`verification.ts:841-908`).
- `file_log_entry` / `get_records_status` — records.ts orders 99.1/99.2.
- `schedule_verification` (work-order check kind) — `registry/scheduler.ts`, calls `evaluateVerificationCheck`/`recordVerificationOutcome` (:800, :804, :1137).

## Trace — the broken link (source-verified)

1. `movementFollowup` calls `recordChainAudit(priced, { chainId:'livestock-herd', dutyId:'records', status:'complete', evidenceTool:'manage_livestock', note:'movement certificate <id>' })` (`registry-livestock-followups.ts:357-366`).
2. `recordChainAudit` immediately returns `state` unchanged when `input.evidenceTool` is not in the duty's `toolNames` (`chain-audit.ts:132-137`). The `records` duty of `livestock-herd` has `toolNames: ['get_document','file_report']` (`lifecycle-chains.ts:307-313`), which does not include `manage_livestock`.
3. Therefore **no chain-audit row is persisted** by a movement. `chainAuditReport` marks the `records` duty `missing` forever (`:44-73`), leaving `summary.complete < summary.total` and `traceable = false` (`:93-98`).
4. `verificationFieldsFor` sets `auditReady` only when `report.traceable` is true along with all verification/outcomes/log conditions (`verification.ts:899-906`), and `cleanAuditCreditCents` returns 5,000 cents only when `auditReady` (`verification.ts#cleanAuditCreditCents`, :910-913). Since `traceable` is false, the credit is unreachable.
5. Scoring reads `extendedSystems.verification.traceabilityCreditCents` into the environmental-quality breakdown (`scoring.ts:496-497, 689-701, 741`), so the movement documentation contributes **zero** NAV credit.
6. `evaluateVerificationCheck` (`verification.ts#evaluateVerificationCheck`, :259-583) and `verificationEvidenceForState` (:213-251) sample only work-order effectData, machine condition, operator skill, calibration and operations-log rows. Its check kinds are `dig_check`/`stand_count` (plant), `coverage_check`/`spray_card` (spray), `loss_check`/`bin_probe` (harvest), `feed_audit`, `calibration_check` (`VERIFY_CHECK_OPERATIONS`, :34-43). **No check kind names a movement or certificate.** Grep confirms the only live callers are `registry/scheduler.ts:800-804`, `delegation.ts` and `ecosystem-markets.ts:670` — none pass `herd.movements`.
7. `recordDiseaseFollowup` writes a `health` duty chain row with `evidenceTool:'manage_livestock'` (toolNames `['husbandry_task','manage_livestock']`, so the evidenceTool guard passes) but `dutyEvidenceFor` only matches completed work orders (`chain-audit.ts:100-114`), so status degrades to `missing` as well. This is adjacent to the persona but confirms the audit writer is work-order-only, not movement-aware.

## Design-doc intent vs source

- `lat.md/compliance-trade.md#Chain audit and verification` says `recordChainAudit` "stores rows" and verification "derives checks, issues, missing records, rework hours and auditReady from persisted outcomes, the operations log and the chain audit"; `lat.md/livestock-systems.md#Movement, processing, and reportables` describes movement paperwork as state-derived. Nothing in source implements a movement → audit-evidence link. This is the still-open MV-02 gap described in the prompt's implementation notes, now located precisely at `chain-audit.ts#recordChainAudit` guard + `lifecycle-chains.ts#records duty` + absence of a movement check kind.

## Ledger / NAV / settlement

- No credit posted from movement paperwork (5,000-cent clean-audit credit unreachable via `auditReady`); traceability NAV bucket remains zero from this seam (source-verified).
- Chain audit rows are bounded by `MAX_CHAIN_AUDIT_RECORDS = max(64, #duties*2)` (`chain-audit.ts:34-37`) and deduplicated by chain/duty/year/day (`:147-182`) — durable, but empty for movement.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_chain_audit`, `record_chain_audit`, `get_verification_status` all registered and provider-visible |
| Reachable | Pass | Phase `*`, no domain prerequisite |
| Executed | **Fail** | Movement's `recordChainAudit` call returns state unchanged (evidenceTool not in duty toolNames) |
| Effective | **Fail** | No audit row; `traceable`/`auditReady`/clean-audit credit and traceability NAV bucket cannot be moved by paperwork |
| Observable & recoverable | Partial | `get_verification_status` honestly lists `chain_duties` as unmet, but no enabling tool samples movement records |
| Settled & durable | Pass (empty) | No rows to settle; dedupe/cap logic sound |
| Repeatable & economical | Fail | Repeating movements cannot ever close the `records` duty; no economic return for documentation |

## Linked findings

- **MV-F2 (High)** — movement writes no chain-audit evidence; no public verification action samples `herd.movements`.
