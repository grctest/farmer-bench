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

---

## Implementation verification pass (2027-01-01)

Targeted checks only (no full suite, no whole-repo type check, no golden regeneration). All commands were run from `/workspace/farmer-bench`.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crp-implementation.test.ts` | **26 pass, 0 fail** (new regression file covering CR-01..CR-12) |
| `bun test tests/unit/w2-compliance.test.ts tests/unit/backlog-agent2.test.ts tests/unit/v6-finance-lease-insurance.test.ts tests/unit/engine/crp-carbon-double-dip.test.ts` | **47 pass, 0 fail** |
| `bun test tests/programs-authority.test.ts tests/unit/enabling-tool-integrity.test.ts` | **24 pass, 0 fail** |
| `bun test tests/unit/engine/calibrated-finance.test.ts tests/unit/admin-fixes-programs.test.ts` | **17 pass, 0 fail** |
| `bun test tests/unit/final-finance-certification-programs.test.ts` | **4 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v2-p2-crossfile.test.ts tests/unit/land-fixes-auctions-observation.test.ts tests/unit/entity-readiness/workers-landlord.test.ts` | 51 pass, **5 pre-existing unrelated failures**: `IE-10 aquaculture tick seams > agronomy leaves pond fields untouched`; `land fixes ... get_field_status discloses catalog features ...` and `a field without a catalog parcel exposes no invented feature labels` (`data.fields` undefined); `LAND-06 landlord negotiation standing source` positive/negative (`relationshipScore` 50 vs 80/20). None touch the CRP code paths changed here. |
| `bun test tests/unit/crossfixes-observation.test.ts tests/unit/engine/night-pass-order.test.ts tests/unit/engine/enh-night-exactly-once.test.ts tests/unit/engine/v6-acreage-report-spot-check.test.ts` | 37 pass, **2 pre-existing unrelated failures** in `crossfix credential and postharvest hints` (certification hint shape / postharvest observation), not CRP. |
| `bunx biome check` on the 9 touched source files | clean after `biome format --write` + `biome check --write` on `leases.ts` |
| `bunx lat check` | 324 pre-existing repo-wide errors; **none reference `lat.md/information-programs.md` or `lat.md/finance-night.md`** (verified by grepping the check output) |
| `bun -e "import { exportToolSchemas } ..."` | `enroll_crp` schema now contains `leaseId`; `unenroll_crp` contains `acceptClawback`/`clawback` |

### Environment note

While these checks ran, another worker's in-flight edit left `src/farmbench/engine/state/invariants.ts` throwing `ReferenceError: assertSeedState is not defined` and `src/farmbench/tools/registry/observability.ts` hitting a circular-import `ReferenceError` on `observeToolEntries`. Suites that import those modules (e.g. `tests/unit/engine/implementation-gaps-closure-phase3.test.ts`, `tests/unit/engine/enh-programs-crp-spotcheck.test.ts`) fail at import time because of those unrelated files, not the CRP changes.

### Source anchors re-checked after implementation

- `enroll_crp` gates: `PARCEL_NOT_HELD` / `PARCEL_NOT_PROGRAM_ELIGIBLE` / `LEASE_REQUIRED` / `MISSED_ENROLMENT` / `SIGNUP_WINDOW_CLOSED` / `MISSING_ACREAGE_REPORT` / `ACREAGE_REPORT_LATE` / `ACREAGE_SPOT_CHECK_FAILED` / `ALREADY_ENROLLED` / `PROGRAM_CONFLICT` — all registered in `src/farmbench/tools/tool-codes.ts`.
- `CRP_CONTRACT_PREFIX`, `crpContractKey`, `parseCrpContractKey`, `crpContractFor` exported from `src/farmbench/engine/programs.ts`.
- `crpRentalNight` sweep trigger is `clock.day === crpPaymentDay()` only.
- `get_programs` CRP block is emitted unconditionally.
