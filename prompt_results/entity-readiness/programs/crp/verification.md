# Verification — CRP (`crp`) program

Static re-verification on 2026-12-29 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree. No runtime dispatcher probe was run; no `bun test` and no live model provider was used.

## Evidence classes

- `source-verified` — read directly from the current source tree in this pass.
- `committed-artifact` — existing test files read (not executed), listed below.
- `historical` — prior report statements, not relied on for current status.
- `runtime-probed` — **none** in this pass.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#fsaEligibilityForState` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#arcPaymentCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/programs.ts#postFsaArcPlc` | yes | yes | yes | 3 |
| `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | yes | yes | yes | 5 |
| `src/farmbench/engine/programs.ts#crpEnrollmentGateCode` | yes | yes | yes | 2 |
| `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | yes | yes | yes | 3 |
| `src/farmbench/engine/programs.ts#crpCatalogParcelEligible` | yes | yes | yes | 1 |
| `src/farmbench/engine/programs.ts#crpConservationConflict` | yes | yes | yes | 13 |
| `src/farmbench/engine/programs.ts#crpPaidKey` | yes | yes | yes | 5 |
| `src/farmbench/engine/programs.ts#crpPaidForYear` | yes | yes | yes | 4 |
| `src/farmbench/engine/programs.ts#FSA_AGI_CEILING_CENTS` | yes | yes | yes | 4 |
| `src/farmbench/engine/programs.ts#FSA_PAYMENT_LIMIT_CENTS` | yes | yes | yes | 5 |
| `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY` | yes | yes | yes | 14 |
| `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` | yes | yes | yes | 10 |
| `src/farmbench/engine/programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY` | yes | yes | yes | 27 |
| `src/farmbench/engine/calibrated-finance.ts#crpAnnualPaymentCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibrated-finance.ts#crpRentalCentsPerAcre` | yes | yes | yes | 2 |
| `src/farmbench/engine/calibrated-finance.ts#crpContractYears` | yes | yes | yes | 1 |
| `src/farmbench/engine/calibrated-finance.ts#CRP_PAYMENT_DAY` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS` | yes | yes | yes | 24 |
| `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/transfers-night.ts#crpPaymentDay` | yes | yes | yes | 11 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion` | yes | yes | yes | 2 |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | yes | 2 |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes | yes | 9 |

Counts are occurrences of the identifier across `src/` excluding `src/_astro/**`, `src/_elysia/**` and JSON files.

## Source files cited

- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/fsa.ts` — present
- `src/farmbench/engine/finance/transfers-night.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/compliance.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/leases.ts` — present
- `src/farmbench/tools/registry/programs.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/land-auctions.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/catalog/data/parcels.json` — present
- `src/farmbench/catalog/data/land-auctions/auctions.json` — present

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |

## Schema inspection (non-mutating)

The registry module was imported to enumerate the exported schemas (not a dispatcher probe):

- `TOOL_REGISTRY`: 526 tools, **no duplicate names**; `enroll_crp` present exactly once.
- `exportToolSchemas()` for `enroll_crp` properties: `parcelId` present; **`leaseId` and `parcel_id` absent** (CR-03).
- `TOOL_ARG_ALIASES` maps `parcel_id → parcelId` and `lease_id → leaseId` at the invoke boundary (validation accepts them; the exported provider schema still does not advertise them).
- `get_programs` / `apply_grant` schemas resolve and admit their handler arguments.

## Committed artifacts (read, not executed)

- `tests/unit/land-fixes-auctions-observation.test.ts` — asserts `enroll_crp` respects `program_eligible` and that `plantableAcres` is 0. It expects `OK` without a filed acreage report, which no longer matches the `MISSING_ACREAGE_REPORT` gate in current `enroll_crp`; treated as a stale test, not as current proof.
- `tests/unit/w2-compliance.test.ts` — enrolment stacking refusal.
- `tests/unit/w3-observation.test.ts` — `crp_rental` deadline presence.
- `tests/unit/final-finance-schema-deadlines.test.ts` — `get_programs` CPR block.

No committed artifact was used to establish current status.

## Summary

- Source anchors checked: 31; missing: 0; unexported: 0.
- Zero-caller anchors: `crpCatalogParcelEligible` (1), `crpContractYears` (1); dead vocabulary: `crpEnrollmentGateCode` gates never supplied, `CALIBRATED_PROGRAMS.crp.noCommercialUseWithoutEmergency`.
- `lat.md` references unresolved: 0.
- Findings: 12 (4 High, 4 Medium, 4 Low). No Critical finding (no state corruption, harness crash or money mint found).
- Runtime probe: **not performed**.
