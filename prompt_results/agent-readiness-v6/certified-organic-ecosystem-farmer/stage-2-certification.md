# Stage 2 - Certification

Can the agent apply, log practices, pass audits, avoid suspension, and earn a premium
- and is any premium reachable inside 365 days?

**Stage verdict: partially functional.** The mechanic works, but USDA Organic's
3-year transition is arithmetically unreachable in one season (F09-01); the
transitional profile is reachable.

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `apply_certification` registered once with a closed `inputSchema` (`certification.ts:81-100`); `log_certification_record` registered once | source-verified | pass |
| Reachable - catalog | definitions from `src/farmbench/catalog/data/certifications/certifications.json`; `organic_transitional` is appended by `certificationsWithTransitional` if absent (`certifications.ts:175`) | source-verified | pass |
| Reachable - state gate | `certificationPracticeReady` requires eligible crop acreage/history and, for pollinator, habitat/low-drift work; welfare requires a compliant herd; grass-fed requires grazing/forage (`certifications.ts:387`) | source-verified | pass |
| Reachable - cash | fee `fee_cents_per_acre * acres` checked (`INSUFFICIENT_FUNDS` with `borrow_operating_line`) and posted `marketing`/`cash` (`certification.ts:168-200`) | source-verified | pass |
| Reachable - multi-year warning | `certificationUnreachableThisRun` returns `CONFIRM_REQUIRED` with `daysRemaining`, `feeCents` and "no premium will be paid" unless `confirm: true` (`certification.ts:158-178`) | source-verified | pass |
| Executed - application | `createCertificationApplication` precomputes `certifiedAt = startedAt + transition_years * 365`; status is `certified` immediately at 0 years | source-verified | pass |
| Executed - records | `log_certification_record` -> `recordCertificationPractice` appends dated evidence (field/herd, kind, day, year) after `certificationRecordHasEvidence` | source-verified | pass |
| Executed - audit | `auditCertificationsNight` is called from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts`); a seeded draw fires for certified claims with incomplete records once per year marker, suspends for 365 days, records a fraud violation, and posts a deterministic fine (`settleCertificationFraudFines`) | source-verified | pass |
| Effective - status | `certificationStatus` is clock-derived (suspended until, expired, certified after transition), with `certificationStatusFromState` for catalog-free readers | source-verified | pass |
| Effective - premium | `certificationPremiumPct` pays the best active claim covering the crop, prorated by `min(1, acres / saleUnits)`, requires complete records at sale, and matches `local_csa` to the outlet's declared certification (`certifications.ts:234`) | source-verified | pass |
| Effective - organic in-run | `organic` has `transition_years: 3`; `transitionEnd = startedOrdinal + 1095`, always beyond the 365-day horizon; `certificationUnreachableThisRun` is true all season, and the catalog description states the 18% premium is carryover-only | source-verified | **F09-01** |
| Effective - transitional in-run | `organic_transitional` has 0 transition years, 9% premium, `annual_record_requirement: 2`; certified on application day | source-verified | pass |
| Effective - pollinator | `pollinator_friendly` is 0 years / 6% in the current catalog, gated on a low-drift spray ticket or habitat work (`POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` = 15) | source-verified | pass |
| Observable | `get_certifications` reports days remaining, unreachable flag, audit probability and record requirement | source-verified | pass |
| Settled / durable | application, records, suspension and audit markers persist on `extendedSystems.certifications`; fee posts once | source-verified | pass |
| Invariants | certification application bounds/unique ids checked in state invariants | source-verified | pass |

## Trace

- Public tools: `apply_certification certification acres [confirm]`,
  `log_certification_record applicationId kind day fieldId|herdId`.
- Registration: `src/farmbench/tools/registry/certification.ts:81`.
- Handler: apply branch (`certification.ts`), log branch.
- Engine: `createCertificationApplication`, `recordCertificationPractice`,
  `auditCertificationsNight`, `suspendCertification`, `reinstateCertification`,
  `resolveCertificationSale` (`src/farmbench/engine/certifications.ts`).
- Scheduler/Night: `settlementSweepsNight` -> `auditCertificationsNight`
  (`finance/lending-night.ts`).
- Persisted state: `extendedSystems.certifications.applications` (status, startedAt,
  certifiedAt, acres, fee, records, suspension).
- Ledger/NAV: fee to `marketing`; fraud fines to `fines` (cash/payable); premium is a
  sale-side price increase.

## F09-01 (Medium) summary

Source arithmetic: `3 * 365 = 1095 > 365 - day` for every day of the 365-day run, so
the organic transition can never finish and the 18% premium can never be paid in-run;
only the 9% transitional claim is reachable. The system discloses this and requires
`confirm: true`, so it is a documented scope limit rather than hidden state - but the
persona named "certified organic" cannot attain its headline certification in one
season. See `findings-and-fixes.md#F09-01`.
