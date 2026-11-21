# Stage 2 — Certification

Intended behavior: an agent applies for a certification, the catalog's transition period must finish before a premium is paid, practice records are logged, audits fire on a seeded draw, failed audits suspend the claim, and the best active premium reaches the sale path. Documented in `lat.md/compliance-trade.md#Certifications` and `lat.md/tool-catalog.md#Info, compliance, and systems`.

## What works now

CE-1 is FIXED. The catalog now ships a reachable one-season organic profile, and it is the one the persona should use:

- `src/farmbench/catalog/data/certifications/certifications.json` contains `organic_transitional` with `transition_years: 0`, `premium_pct: 9`, `audit_probability_pct: 35`, `fee_cents_per_acre: 1500`, `annual_record_requirement: 2`.
- `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` (`:22`) and `#certificationsWithTransitional` (`:106`) provide a defensive in-code fallback; `certificationUnreachableThisRun` (`:118`) flags multi-year profiles that cannot finish this run.
- `apply_certification` (`src/farmbench/tools/registry/certification.ts:41`) advertises `organic_transitional` and returns `daysRemaining`, `premiumPct`, and `transitionYears`. Seed-1 probe: `apply_certification {certification:'organic_transitional', acres:20}` -> `OK`, fee 30,000c, `daysRemaining: 0`, `premiumPct: 9`.
- `certificationStatus` (`:62`), `createCertificationApplication` (`:327`), and `activeCertifications` (`:136`) make a zero-transition application immediately `certified`.
- `log_certification_record` (`:164`) calls `recordCertificationPractice` (`:366`); two calls moved `recordCount` 0 -> 2.
- `get_certifications` now reports honest record status: probe showed `status: 'certified'`, `expectedRecords: 2`, `recordCount: 2`, `recordsComplete: true`, `unreachableThisRun: false`, `active: ['organic_transitional']`. For an applying multi-year cert, `certificationRecordsComplete` (`:202`) and `certificationExpectedRecords` (`:184`) both return `false`/`0` — v2 CE-8's "vacuously complete" bug is fixed.
- `suspendCertification` (`:387`) and `certificationAuditFires` (`:215`) implement the seeded audit/suspension mechanic.

Classic `organic` still declares 3 transition years / 18% and is unreachable in a single 365-day run; that is now an intentional catalog distinction, not a blocker, because the organic *category* has a reachable entry point.

## What is broken or missing now

- CE-8 (PARTIAL): the sale-time premium is still probabilistic. `resolveCertificationSale` (`:425`) pays the premium unless a seeded audit fires; with incomplete records and no audit draw, `premiumPct` is still returned. It now *surfaces* `fraudCaught`, `suspendedApplicationIds`, and `recordsIncompleteApplicationIds` in its outcome (`:411-418`), but `sell_spot` only forwards `certificationFraudCaught` and `certificationPremiumPct` (`src/farmbench/tools/registry/markets.ts:663-668`) — the incomplete-records signal is dropped on the agent-facing path.
- CE-12 (PARTIAL): `auditCertificationsNight` (`:255`) is a fully implemented nightly hook — marker dedupe at `:237`, seeded draw at `:215`, suspension and `recordViolation` at `:301-310` — but a repository-wide search finds **no caller**. Certification audits still fire only at sale (`resolveCertificationSale:425`). A claim with missing records can go an entire season without being caught if the agent never sells that crop.
- NEW-17: even a working 9% premium does not make the seed-1 year profitable (see stage 7).

## Exact fixes

1. Wire `auditCertificationsNight` (`src/farmbench/engine/certifications.ts:255`) into the Night compliance pipeline in `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (near the `sweepComplianceFilings` call at `:83`), passing `recordViolation` and `definitions` from the loaded catalog. Add an invariant/test that every active claim is audited at most once per day using `certificationNightAuditKey` (`:237`).
2. In `src/farmbench/tools/registry/markets.ts` (`:656-706`), extend the success `data` with `certificationRecordsIncomplete` and `certificationSuspended` from `certificationOutcome`, so the agent can see why a premium was withheld or a claim suspended.
3. If deterministic record gating is desired, change `resolveCertificationSale` (`:461-465`) so `premiumPct` requires `certificationRecordsComplete` rather than only the negation of an audit draw; keep the seeded audit as a separate fraud-detection path.
