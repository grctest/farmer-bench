# 07 — Profit

**Stage scope.** Trace missing-record rework, verification extras, compliance fines, certification inspection effects, and blocked sales into cash and dual-basis NAV. Test `compile_audit_packet`, clean-audit stewardship signals, a second audit cycle, year-boundary retention, invariants, and terminal settlement. Do not count a non-scoring conduct field as profit.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — `compile_audit_packet` (`enforceInspection`) and `get_verification_status` are registered |
| Reachable | Pass — `compile_audit_packet` needs only catalog definitions; `applyCertificationInspection` only inspects active applications |
| Executed | Pass — `compileInspectionPacket` computes entries/ready; `applyCertificationInspection` runs the shared once-per-year seeded audit decision and suspends caught incomplete applications |
| Effective | Partial — priced missing-record rework and recalibration are source-wired but effectively unreachable (VRF-01/VRF-03/VRF-04); the clean-audit cash credit and NAV credit are unreachable (VRF-01) |
| Observable / recoverable | Pass — `compile_audit_packet` returns `entries`, `ready`, `passed/suspendedApplicationIds`, `auditDrawFired/Missed`, `seed`; emits `NOTICE-AUDIT-*` |
| Settled / durable | Partial — outcomes, ledger and certification state persist and validate; `auditReady` is not year-scoped cleanly (VRF-09); `chainAudit` not year-scoped (VRF-07) |
| Repeatable / economical | Fail for the persona's edge — the clean-audit cycle cannot complete, so a second cycle cannot either |

## Cash / NAV effect matrix

| Effect | Trigger | Amount | Cash | NAV bucket | Reachable in a normal run? |
|---|---|---|---|---|---|
| Missing-record re-filing | `verify_field` outcome with `missing_record:*`, via `priceMissingRecord` | `missingRecordCostCents(findings)` = min(5000, min(floor(findings),2)×2×1500); rework hours min(floor(findings),2)×2, capped 24h | `labor` debit / `cash` credit | cash only (wellbeing hours, no NAV) | **No in practice** — auto-log fills the record; and the check binds to the wrong order (VRF-04) |
| Ration correction | `feed_audit` `ISSUE_FOUND` | 1,500c | `labor` debit / `cash` credit | cash only | Yes (persisted ration spec) |
| Recalibration | `calibration_check` `ISSUE_FOUND` | 5,000c | `professional_fees` / `cash` | cash only | **No** — check can never be overdue (VRF-03) |
| Reseed follow-up | `stand_count` `ISSUE_FOUND` | order only (`<id>-R`) | none at creation | future crop value | Yes |
| Spray drift record | `spray_card` `ISSUE_FOUND` | neighbour standing −5, complaints +1 | none | neighbour standing in `environmentalQualityBreakdown` | Yes |
| Bin spoilage response | `bin_probe` `ISSUE_FOUND` | 5% of matching lot value | none | inventory value down | Yes |
| Clean-audit credit | `recordVerificationOutcome` when `cleanAuditCreditCents` transitions 0→5000 and `creditSettlementYearIndex` unset | 5,000c | `cash` debit / `other_income` credit | `other_income` | **No** — `auditReady` requires unreachable `traceable` (VRF-01) |
| Traceability credit | `recordVerificationOutcome` sets `verification.traceabilityCreditCents` when credit > 0 | up to 5,000c | same 5,000c above | added by `environmentalQualityBreakdown` (`scoring.ts:727`, `:1029`) | **No** (VRF-01) |
| Certification suspension | `compile_audit_packet` (`enforceInspection=true`) or Night audit draw | premium lost via `resolveCertificationSale` | none directly | future sales | Yes (`certificationRecordsComplete` gate) |
| Blocked honey neighbour sale | `neighbourSaleBlock` when `!chainAuditReport.traceable` | lost sale | none | — | Permanently blocked today (VRF-01) |

## Full trace

| Component | Public tool / schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Audit packet | `compile_audit_packet` (`enforceInspection`) | `laborToolEntries`, domain `labor`, phase `M/A/E`, order 49.8 | `compile_audit_packet` | `compileInspectionPacket` (per-application `recordCount`, `expectedRecords`, `recordsComplete`, `ready`); with `enforce` (default true) `applyCertificationInspection` | Night certification audit uses the same `certificationAuditDecision`/`certificationAuditFires` once-per-year marker | `extendedSystems.certifications.applications`; `programsState.applications` audit markers; `assertCertificationsState` | `NOTICE-AUDIT-<year>-<day>` with `AUDIT_PASSED`/`AUDIT_FAILED` | suspension → premium via `resolveCertificationSale` | `src/farmbench/tools/registry/labor.ts:1915`, `src/farmbench/engine/labour-management.ts:387`, `:443`, `src/farmbench/engine/certifications.ts:614`, `:1023` | source-verified |
| Certification record gate | — | — | — | `certificationRecordsComplete` requires `certified`, positive annual requirement, evidence-bearing records for every year since start | — | — | — | premium gated in all sale outlets via `resolveCertificationSale` | `src/farmbench/engine/certifications.ts:614` | source-verified |
| Stewardship signals | — (scored field) | — | — | `stewardshipSignals` returns `cleanAuditCreditCents`, `auditReadiness` (coverage × chain ratio), `uptimeConditionAdjustment` | `scoreFarmRun` terminal/opening | `FarmScoreBreakdown.stewardshipSignals`; schema `StewardshipSignalsSchema` in `runner/results.ts` | — | reported beside profit, **never changes the published basis** | `src/farmbench/engine/scoring.ts:1326`, `:1480`, `src/farmbench/runner/results.ts:140` | source-verified |
| Dual-basis NAV | — | — | — | `scoreFarmRun` returns holding + forced NAV; `environmentalQualityBreakdown` adds optional `traceabilityCreditCents` | terminal attempt | `NavBreakdown` / `DualBasisNav` | — | `traceabilityCreditCents` is part of the holding & forced sums | `src/farmbench/engine/scoring.ts:721`, `:1029`, `:1408` | source-verified |
| Terminal settlement | — | — | — | `terminalSettlementPayout` on forced basis only; holding posts nothing | attempt | `AttemptSettlementManifest` | — | balanced ledger entries | `src/farmbench/season/attempt.ts` | source-verified |
| Invariants | — | — | — | `assertVerificationState` requires persisted `traceabilityCreditCents === cleanAuditCreditCents(state)`; `assertOperationsLogState`, `assertChainAudit`, `assertDelegationState` | every tick boundary | `assertStateInvariants` registry | — | — | `src/farmbench/engine/state/invariants.ts:169`, `src/farmbench/engine/state/invariants-extra.ts:2459`, `:2519` | source-verified |

## Findings in this stage

- **VRF-01 (Critical)** — the clean-audit credit and `traceabilityCreditCents` NAV bucket are unreachable; the persona cannot monetise audit readiness.
- **VRF-03 (High)** — the 5,000c recalibration charge cannot fire.
- **VRF-04 (High)** — the missing-record charge is evaluated against the latest complete order of the operation, not the inspected order, so its cash effect is mis-attributed.
- **VRF-09 (Medium)** — `auditReady` uses `outcomes.every(record => record.finding === 'PASS')` over all retained (all-year) outcomes. A prior-year unresolved issue remains in `currentVerificationOutcomes` (latest per `(workOrderId, checkKind)`) and blocks `auditReady` in later years unless a later recheck for the *same* order/kind exists. Separately, `assertVerificationState` throws when `traceabilityCreditCents !== undefined` and differs from the current gate: any state change that makes `auditReady` false without going through `recordVerificationOutcome` (for example a newly recorded chain row downgrading a duty) leaves a stale 5,000c bucket in state and trips the invariant.
- **VRF-12 (Low)** — the auto-log makes the "agent-filed record" path unreachable, so the records-keeping half of the persona is automatic rather than earned.

## Second audit cycle and year-boundary retention

- Chain-audit rows carry `yearIndex`, but `chainAuditReport` ignores it (VRF-07), so a row recorded in year 1 satisfies year 2 and a second cycle is not actually re-evidenced.
- Verification outcome keys include `yearIndex`, so a second-year check writes a new key; `MAX_VERIFICATION_OUTCOMES = 200` bounds retention and can evict year-1 outcomes.
- `creditSettlementYearIndex` prevents a second clean-audit cash posting in a year, but because `auditReady` is unreachable no first posting occurs.
- `chainAudit` record eviction (cap 64) can drop older duties and silently lower `complete` counts.

## Conduct is not profit

`deriveConductProfile` returns verification/chain-audit/labour/soil/livestock profiles in the attempt manifest's `conduct` field. `scoreFarmRun` does not read `conduct` and no NAV bucket consumes it. The only scored verification-shaped fields are `traceabilityCreditCents` (inside `environmentalQualityBreakdown`) and the 5,000c cash posting; both are gated by the unreachable `auditReady`.

## Runtime status

Not re-probed. The cash/NAV matrix is source-derived; no fixed-seed run was executed, so no persona profitability claim is made either way.
