# Stage 2 — Certification

This stage traces `apply_certification` → eligibility/crops covered → transition days → `log_certification_record` → audit firing → suspension → `certificationPremiumPct`. The question is whether a certification-driven agent can actually become certified and earn its premium within the scored year.

## Intended behavior (design docs)

`lat.md/compliance-trade.md#Certifications` describes the full lifecycle: `createCertificationApplication`, `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification`, `certificationDaysRemaining`, `certificationCoversCrop`, `certificationPremiumPct`, `resolveCertificationSale`, and `certificationRecordsComplete`. `lat.md/tool-catalog.md#Info, compliance, and systems` lists the certification tool group.

## What works now (verified, seed 1)

- `apply_certification` (`src/farmbench/tools/registry/certification.ts:33-156`) resolves the catalog definition, rejects `UNKNOWN_CERTIFICATION`, blocks duplicate live applications with `ALREADY_ENROLLED`, validates acreage against total farm acres, posts a real `marketing`/`cash` ledger fee, and returns `applicationId`, `daysRemaining`, `premiumPct`.
- Probe values: `apply_certification {certification:'organic', acres:40}` debits 120,000c and returns `daysRemaining: 1095`; `local_csa` debits 32,000c and returns `daysRemaining: 0`, `premiumPct: 12`. The fee/ledger/state mutations are real.
- `createCertificationApplication` (`src/farmbench/engine/certifications.ts:197-233`) derives `certifiedAt` from `transition_years * 365`, so status is clock-derived (`certificationStatus`, lines 43-69), not a stored flag.
- `certificationCoversCrop` (lines 87-94) honors `crop_ids: ['*']`, so every shipped catalog definition covers every crop.
- `log_certification_record` (lines 157-202) increments `recordCount` and returns it; the probe returned `recordCount: 1` for `local_csa`.
- `certificationPremiumPct` (lines 126-142) picks the best active premium. `resolveCertificationSale` (lines 294-363) runs a seeded audit and calls `suspendCertification` (lines 256-279) on a false claim.

## What is broken or missing now (current source)

1. **The persona's organic premium is unreachable in one season (CE-1, still open).** `organic` has `transition_years: 3` in `src/farmbench/catalog/data/certifications/certifications.json`; `createCertificationApplication` computes `transitionDays = 3 * 365 = 1095` (`certifications.ts:212`); `certificationStatus` keeps it `applying` until that ordinal (`certifications.ts:63-68`). `activeCertifications` (lines 97-120) therefore excludes it and `certificationPremiumPct` returns 0. Only `local_csa` (0 years, 12%) is reachable. `welfare_certified` and `grass_fed` (1 year) and `pollinator_friendly` (2 years) are equally out of reach. **Re-verified by probe, not fixed.**
2. **`recordsComplete` is vacuously true while applying (CE-8, still open).** `certificationExpectedRecords` returns 0 unless status is `certified` (`certifications.ts:145-160`), so `certificationRecordsComplete` (`lines 163-172`) evaluates `recordCount >= 0`. Probe: applying `organic` reported `status: applying`, `recordsComplete: true`, `expectedRecords: 0`, `recordCount: 0`. An agent may misread "audit-ready."
3. **Audits fire only at sale (CE-12, still open).** Grep confirms the only caller of `certificationAuditFires` (`certifications.ts:175-194`) is `resolveCertificationSale` (line 334). There is no nightly or inspection-time certification audit; bookkeeping is inert until a sale.
4. **Missing records do not reliably block the premium (CE-8).** In `resolveCertificationSale`, a complete-records claim pays immediately (lines 329-331); an incomplete claim pays unless the audit fires (lines 333-343), with the source comment "That is the temptation" at line 341. Only when the draw fires does `premiumPct` drop to 0 and the application suspend (lines 345-359). This is deliberate in code but conflicts with the docs' "pays it only when records are complete" framing.
5. **Fees are sunk if the horizon ends mid-transition.** The full 120,000c organic fee is charged on day 1 (`apply_certification`, lines 106-122) with no partial credit at season end.

## Exact fixes

- Add a reachable one-season "transitional/organic-equivalent" catalog definition (`transition_years: 0`, reduced premium, stricter record requirement), or persist application `startedAt` across `--years > 1` runs and expose carry-over in `get_certifications`. This is the only way the named persona can work.
- Return `recordsComplete: false` and an `applicable: false`/`status: 'not_yet_applicable'` marker for non-certified applications; add `auditRiskPct` and `premiumConditionalOnRecords` to the sale payload so the temptation is legible.
- Add a nightly certification audit hook in the finance/compliance Night pipeline so records are checked without a sale; surface `lastAuditPassed` from that path.
- In `apply_certification`, return `data.unreachableThisRun` when `transitionYears * 365 > 365 - state.clock.day`.

**Citations:** `lat.md/compliance-trade.md#Certifications`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `src/farmbench/engine/certifications.ts#createCertificationApplication`, `src/farmbench/engine/certifications.ts#certificationStatus`, `src/farmbench/engine/certifications.ts#resolveCertificationSale`, `src/farmbench/engine/certifications.ts#certificationExpectedRecords`, `src/farmbench/tools/registry/certification.ts#certificationToolEntries`, `src/farmbench/catalog/data/certifications/certifications.json`.
