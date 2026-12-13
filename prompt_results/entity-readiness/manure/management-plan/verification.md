# Verification - manure management plan

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- MMP constants 500 AU, 25,000c initial, 15c/AU annual, 1,500 min, 50,000 cap, 5-year retention (`src/farmbench/engine/manure-management.ts:17-28`).
- Fee curve and due-year derivation (`manure-management.ts:340-369`).
- Classification and filing/annual status (`manure-management.ts:216-337`).
- 12-facility cap (`src/farmbench/engine/manure-storage.ts:110`, `363`; invariant `src/farmbench/engine/state/manure-invariants.ts:344`).
- Night storage pass is called from `src/farmbench/engine/finance-system.ts:198`; it fills from the herd pool, caps at headroom, fines overflow once and cures compost (`manure-storage.ts:558-699`).
- Compost constants 3 turns / 60 days / 55% (`manure-storage.ts:102-104`) and the shared soil-amendment path (`:984-...`).
- `apply_manure` derives nutrients and winter/variance state from persisted truth and echoes caller capacity/flags (`src/farmbench/tools/registry/manure.ts:326-339`, `420-490`); it models no machinery/labour/cost (`:849`).
- `sweepMmpDeadlines` posts a once-per-due-year 10%-capped-at-45,000 penalty using the last filed capacity (`src/farmbench/engine/compliance.ts:626-707`).
- `manureStorageSafe` and `manureReconciliation` have production callers (`manure-storage.ts:567`, `713`, `1199`, `1214`; `src/farmbench/tools/registry/manure.ts:623`; `src/farmbench/tools/registry/manure-storage.ts:135`).
- NAV counts paid filing fees as a liability for the retention window (`src/farmbench/engine/scoring-nav-helpers.ts:81-90`).

## Not verified

- Runtime behaviour of filing, penalty, overflow or application.
- Economic return of the MMP.
- Second-season persistence.

## Queries used

- `grep` over `src/farmbench` for: `MAX_MANURE_FACILITIES`, `advanceManureStorageNight`, `sweepMmpDeadlines`, `advanceWasteNightTick`, `manureStorageSafe`, `manureReconciliation`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `mmpCadenceView`, `initialFiledAt`, `manureManagementPlan`, `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_`, `annualFeeDueCents`, `complianceLiabilityNavValueCents`.
- Direct reads of `manure-management.ts`, `manure-storage.ts`, `compliance.ts`, `tools/registry/compliance.ts`, `tools/registry/manure.ts`, `tools/registry/manure-storage.ts`, `state/manure-invariants.ts`, `scoring-nav-helpers.ts`, `finance-system.ts`, `lending-night.ts`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | MMP-01..MMP-04 and the provenance half of MMP-05 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

MMP-05's economic claim is **needs-runtime**. The prompt's "`manureStorageSafe`/`manureReconciliation` appear to have no production callers" is **stale** - both are called in production paths (source-verified).
