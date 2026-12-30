# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus
two fixed-seed dispatcher probes on seed 1.

## Source symbol anchors (all resolve, all exported where expected)

| Anchor | File present | Symbol present | Exported | Matching lines in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` | yes | yes | yes | 16 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey` | yes | yes | yes | 8 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentGuards` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentDuplicate` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` | yes | yes | yes | 6 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceKind` | yes | yes | yes | 2 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPendingClawbackCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemShortTermProgram` | yes | yes | yes | 3 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` | yes | yes | yes | 5 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemYearsHeld` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementMarker` | yes | yes | yes | 6 |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` | yes | yes | yes | 4 |
| `src/farmbench/engine/ecosystem-markets.ts#allocateEcosystemRecordId` | yes | yes | yes | 5 |
| `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` | yes | yes | yes | 3 |
| `src/farmbench/engine/operations-log.ts#fileOperationsLog` | yes | yes | yes | 4 |
| `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` | yes | yes | yes | 2 |

Internal helper `hasActiveLandTenure` (`src/farmbench/engine/land-enterprises.ts`)
is intentionally module-private and is cited as the root cause of F3.

## Additional source files cited in the report

`src/farmbench/engine/compliance.ts` (expiry caller),
`src/farmbench/engine/finance/lending-night.ts` (`settlementSweepsNight`),
`src/farmbench/engine/finance-system.ts` (Night wiring),
`src/farmbench/engine/scoring.ts` (NAV bucket / haircuts),
`src/farmbench/engine/observe-views.ts` (ecosystem observation slice),
`src/farmbench/engine/observe-alerts.ts` (`ecosystem_contract_end` deadline),
`src/farmbench/engine/lease-engine.ts` (`LeaseAgreement.parcelId` optional),
`src/farmbench/catalog/ecosystem-markets.ts` (`ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`),
`src/farmbench/catalog/data/ecosystem-markets/programs.json`,
`src/farmbench/tools/registry/advanced-systems.ts` (get/enroll/verify/settle),
`src/farmbench/tools/registry/programs.ts` (season enrollment / cancel),
`src/farmbench/tools/registry/land-enterprises.ts`,
`src/farmbench/tools/registry/records.ts` (`file_log_entry`),
`src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — all present.

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/validity.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `README.md` | yes |

No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was
read. The required docs were read first; cross-references were followed only for
ecosystem-credit mechanics.

## Probes executed (seed 1, public dispatcher + engine read models)

| Probe | Stages | Purpose | Output |
|---|---|---|---|
| `probes/probe-ecosystem-loop.seed1.ts` | 1–6 | Orientation, practice-gated enrollment, evidence filing, verification, settlement, NAV, clawback, expiry | `probe-ecosystem-loop.seed1.out` |
| `probes/probe-profit.seed1.ts` | 7 | 365-day calendar: no-enroll / paper-only / steward / early-exit, plus season-boundary expiry | `probe-profit.seed1.out` |

Both probes exited 0. Each `.out` file is the JSON stdout of its `.ts` script.

## Repo tests observed (regression signal, not repaired)

- `tests/ecosystem-evidence.test.ts` — 4 failures
- `tests/unit/engine/enh-slice-15b.test.ts` — 7 failures (2 ecosystem season
  enrollment, 5 land enterprise)
- `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` — 5 failures
- `tests/unit/engine/ecosystem-settlement-once.test.ts` — 3 failures

These are external evidence for F1 (evidence filing/eligibility), F2 (once key)
and F3 (lease tenure); they were not modified.

## What was not run

- A full standard-system 365-day `endPhase` loop: `end_phase` through the
  dispatcher measured ~6 s per call (~2.4 h per year-arm here). The 365-day
  profit probe drives the real Night expiry consumer and `computeNav` on the
  calendar instead (stage 7).
- No live model provider was invoked.

## Summary

- Anchors checked: 35; missing: 0; unexported: 0; zero-caller anchors: 0.
- `lat.md` references unresolved: 0.
- Runtime probes: 2 files, seed 1, both passed.
- Findings: 1 Critical, 2 High, 4 Medium, 3 Low, 5 Info.

## Implementation re-verification (2026-12-30)

Targeted commands run after the fixes:

| Command | Result |
|---|---|
| `bun test tests/ecosystem-evidence.test.ts` | 9 pass / 0 fail (includes new dispatcher-level F1/F5/F6/F8/F10 tests) |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-15b.test.ts` | 15 pass / 0 fail |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | 12 pass / 0 fail |
| `bun test tests/unit/engine/operations-log.test.ts` | 7 pass / 1 fail — remaining failure is the pre-existing `dueDay` fixture crash in `carryoverObservation`, unrelated to this report |
| `bun prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/probes/probe-ecosystem-loop.seed1.ts` | exit 0; `seasonEnrollmentAfterPractice: OK`, `fileBoundEvidence: OK`, `fileUnboundEvidence: OK`, `verificationAsShipped: OK`, `landEnterpriseEnrollment: OK`, `expiryAutoSettlement` fires with `endsYearIndex: 0, endsDay: 365` |
| `bunx biome check <15 touched files>` | 5 warnings (pre-existing shadowing), 0 errors |

Intentional golden/value changes: none regenerated. The season contract now
ends at the crop-year boundary (`endsYearIndex = yearIndex`, `endsDay = 365`),
so the `p0-energy-ecosystem-integrity` test expectation was updated from
`endsYearIndex: 1` to `0`.
