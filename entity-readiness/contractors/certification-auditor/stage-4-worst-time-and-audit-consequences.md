# Stage 4 — Worst time to engage and audit consequences

**Question.** Are incomplete records a live gate, does an incomplete record fail an audit, and does a false premium claim cause suspension instead of a silent cash gain?

**Stage verdict.** **Partially functional.** The sale gate genuinely withholds the premium and can suspend + record a violation. The consequence is also attached to *rejected* sales because the audit resolves before downstream acceptance checks, so the agent can be suspended without a completed sale. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Incomplete records withhold premium deterministically | `certificationPremiumPct(...,{requireRecords:true})` (`certifications.ts:553-559`, `:196-201`) → `paidPct=0` even when the seeded audit does not fire | source-verified | Effective ✓ |
| Incomplete records fail an audit draw | loop `certifications.ts:563-589`; `certificationAuditFires:239-258` at published probability | source-verified | Effective ✓ |
| False claim suspends, not silent cash | `suspendCertification:411-433` + `recordViolation` at `:585-588` + notice `:598-613`; `activeCertifications` excludes suspended so later sales get 0 premium | source-verified | Effective ✓ |
| Consequence leaks into rejected sales | `resolveCertificationSale` runs at `markets-tool-sell-spot.ts:269` before `ELEVATOR_REJECTED` at `:313-315`; at `market-channels.ts:651` before `INSUFFICIENT_FUNDS` at `:680-685`; at `registry-livestock-sales.ts:532` before its later rejection gates. Dispatcher commits `result.state` on non-OK codes (`dispatcher.ts:1439-1459`) | source-verified | Recoverable ✗ (CA-02) |
| Records completeness is self-declared | `recordCertificationPractice:390-408` increments a counter with no work evidence | source-verified | Effective ✗ (CA-03) |
| Fine is not guaranteed | `INSPECTION_FINE_CENTS.certification_fraud = 50000` (`compliance.ts:769`), but `inspectionLotteryNight` draws at ~10% nightly and caps fine at current cash (`finance/compliance-night.ts:40-66`) | source-verified | Settled ✗ (CA-08) |
| Rejection codes are specific and non-harness | `ALREADY_ENROLLED`, `UNKNOWN_CERTIFICATION`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `CERTIFICATION_REQUIRED`, `NOT_FOUND` registered in `tools/tool-codes.ts:145,376,237,171,510` | source-verified | Observable ✓ |

## Full trace

- **Public tool/action + exact schema.** `log_certification_record` (`applicationId`), `apply_certification`, `sell_spot` / direct-market sale / `sell_product`; no caller-supplied premium or audit-probability argument reaches `resolveCertificationSale`.
- **Registration / availability predicate.** `registry/certification.ts:37` (orders 75/76/77); sale outlets in markets groups; `registry.ts:498-517` phase filter.
- **Handler.** `resolveCertificationSale.invoke` call sites listed above; suspension is performed inside the engine function, not by the tool handler.
- **Engine mutation.** `suspendCertification` writes `status:'suspended'`, `lastAuditYearIndex`, `lastAuditPassed:false`, `suspendedUntilDay/YearIndex` (`certifications.ts:420-429`); `recordViolation` appends a `VIOL-*` entry (`compliance.ts:814-832`); notice appended with `uniqueNoticeId` (`certifications.ts:604`).
- **Scheduler / Night caller.** Sale audit is synchronous in the dispatcher; Night audit is `auditCertificationsNight` via `lending-night.ts:119-126` (stage 7); the inspection lottery runs earlier in the same Night (`finance-system.ts:129` vs `:137`), so a Night-recorded fraud violation is fined at the earliest next Night.
- **Persisted state + invariants.** Suspension fields are optional but invariant-validated only for application identity/acres/fee/recordCount (`invariants-extra.ts:679-703`); no invariant ties a violation to a completed sale.
- **Observation / alert.** `CERTIFICATION_PREMIUM_WITHHELD` notice (`certifications.ts:608`); `certification_reinstatement` deadline without enabling tool (`observe-alerts.ts:438-446`); stored `status` in credentials view (`observe-views.ts:641`).
- **Ledger / NAV settlement.** Premium withheld means no premium cash; fraud fine is a later probabilistic ledger posting, not part of the sale posting. The enrollment fee remains sunk.
- **Exact source symbols.** `resolveCertificationSale:514`, `suspendCertification:411`, `certificationRecordsComplete:226`, `certificationAuditFires:239`, `recordViolation:814`, `inspectionLotteryNight:18`, `invokeToolCore:881`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-02` (rejected-sale suspend), `CA-03` (self-reported records), `CA-08` (probabilistic/capped fine) in [findings-and-fixes.md](findings-and-fixes.md).
