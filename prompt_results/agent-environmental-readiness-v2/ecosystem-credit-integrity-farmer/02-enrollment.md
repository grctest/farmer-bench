# 2. Enrollment

## Question

`enrollLandEnterprise`; can the agent enroll land and does it mutate state?

## What the design says

`lat.md/marketing-channels.md#Ecosystem markets` makes enrollment practice- and
field-gated (`ecosystemPracticeEligible`, `ecosystemStackingConflict`,
`ecosystemEnrollmentDuplicate`). `lat.md/land-water.md` documents land
enterprises (conservation easement, hunting lease) paid annually and bounded by
tenure.

## What exists and works

| Path | Tool | Mutation |
|---|---|---|
| Short-term ecosystem enrollment | `enroll_ecosystem_market_season` (`programs.ts`, order 24.4, phase M/A/E) | appends an `EcosystemMarketRecordState` with `contractYears/termYears = 1`, charges the registry fee to `professional_fees` and credits it out of `cash`, bumps `nextRecordSequence` |
| Catalog-term ecosystem enrollment | `enroll_ecosystem_market` (`advanced-systems.ts`, order 123, phase `*`) | same, with the catalog 3–5 year term and a soft `pendingEvidence` gate |
| Land enterprise enrollment | `enroll_land_enterprise` (`land-enterprises.ts`, order 158, phase M/A/E) | books one year's prorated rent, stamps `enrolledAcres`, sets `enterpriseUse: conservation_easement` when fully committed, adds a duty, pushes a notice |
| Land-enterprise cancel | `terminate_land_enterprise` | clawback of `EARLY_EXIT_CLAWBACK_SHARE` (0.2) |
| Land-enterprise duty | `honour_land_enterprise_duty` | acknowledges the stewardship/safety duty |

Enrollment guards are real and shared
(`ecosystemEnrollmentGuards`: `ALREADY_ENROLLED` / `PROGRAM_CONFLICT`), as are
the CRP conflict (`PROGRAM_CONFLICT`), the field/acres/eligibility check
(`ecosystemFieldPracticeEligible`) and the record-id allocation.

Sources: `src/farmbench/tools/registry/programs.ts`,
`src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`,
`src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord`,
`#ecosystemEnrollmentRecordForSeason`, `#ecosystemEnrollmentGuards`,
`src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`,
`src/farmbench/tools/registry/land-enterprises.ts`.

## What is broken or missing for an agent

- **The season enrollment path is unreachable because of the practice-evidence
  seam (Critical, F1).** `enroll_ecosystem_market_season` calls
  `ecosystemFieldPracticeEligible`, which builds its evidence from
  `operationsLog` entries that both name a completed work order **and** carry
  `filedByAgent: true` (`evaluatePracticeEvidence` filters on
  `entry.filedByAgent`). A completed plant work order is auto-logged with
  `filedByAgent: false`, and `file_log_entry` cannot replace it:
  bound → `ALREADY_FILED`, unbound → `NO_WORK_EVIDENCE`. So the tool always
  answers `FIELD_PRACTICE_INELIGIBLE` on a legitimately practiced field
  (`probes/probe-ecosystem-loop.seed1.out`:
  `seasonEnrollmentAfterPractice.code = FIELD_PRACTICE_INELIGIBLE`,
  `reasons: ["no_filed_practice:cover_crop", "missing_practice_action:plant"]`).
  The same run shows `fileBoundEvidence.code = ALREADY_FILED` and
  `fileUnboundEvidence.code = NO_WORK_EVIDENCE`.
- **The catalog-term tool charges the fee on a record that cannot verify
  (Medium, F7).** `enroll_ecosystem_market` filters only
  `['no_field', 'unknown_field']` as blocking and pushes `acres_exceed_field`
  / practice evidence into `pendingEvidence`; it still books the fee. The
  record then fails `verify_ecosystem_credits` (see stage 4) after the agent has
  paid 14,000 cents. Over-claimed acreage is likewise rejected only at
  verification. Observed: `annualEnrollment.code = OK`,
  `feeCents = 14000`, `pendingEvidence = ["no_filed_practice:cover_crop", …]`
  then `verificationAsShipped.code = REJECTED`.
- **Land enterprise enrollment refuses the opening leased field (High, F3).**
  `enroll_land_enterprise` returns `PRECONDITION_FAILED` for both
  `hunting_lease` and `conservation_easement` on F-001 at seed 1
  (`probe-ecosystem-loop.seed1.out.landEnterpriseEnrollment`). Root cause:
  `hasActiveLandTenure` in `src/farmbench/engine/land-enterprises.ts` looks for
  a lease whose `parcelId === field.parcelId`, but the scenario's catalog lease
  records the parcel only as `leaseId: "home_place_40"` (the `parcelId` field is
  optional on `LeaseAgreement`). The same defect fails five existing tests in
  `tests/unit/engine/enh-slice-15b.test.ts`.
- **No enabling-tool hint on a practice refusal (Low, F10).**
  `FIELD_PRACTICE_INELIGIBLE` returns `{fieldId, reasons}` only; an agent is not
  told to run `plant_field` / `get_field_status` / `file_log_entry`.

## What works

- Field-level gating does prevent enrolling an unpracticed field — the gate is
  real, it is the evidence contract that cannot be satisfied.
- The registry fee is real and lands in the ledger (`professional_fees` debit,
  `cash` credit): 40 carbon acres → 14,000 cents.
- The short-term contract publishes `termYears: 1` and a `startsDay`/`endsDay`
  pair; duplicate program-field-year enrollment is refused.
- `enroll_land_enterprise` mutation logic (proration, duty, notice, ledger) is
  correct once tenure passes; the blocking check is the only failure.

## Evidence

- `probes/probe-ecosystem-loop.seed1.out` →
  `enrollmentBeforePractice`, `landEnterpriseEnrollment`,
  `landEnterpriseEasement`, `fileBoundEvidence`, `fileUnboundEvidence`,
  `seasonEnrollmentAfterPractice`, `annualEnrollment`.
- Failing repo tests: `tests/unit/engine/enh-slice-15b.test.ts` (season
  enrollment + land enterprise cases),
  `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts`
  (`fileOperationsLog` "failed to file evidence").

## Fix directions

1. Fix F1 (see `findings-and-fixes.md`): accept machine-filed bound entries in
   `ecosystemFieldPracticeEligible`, or let `fileOperationsLog` upgrade a
   machine-filed entry to an operator-filed one.
2. Fix F3: in `hasActiveLandTenure`, match `lease.leaseId === field.parcelId`
   as well as `lease.parcelId === field.parcelId` (or stamp `parcelId` on the
   catalog lease in `src/farmbench/engine/lease-engine.ts`).
3. Block `acres_exceed_field` and `no_filed_practice` in the catalog-term tool
   the same way the season tool does, or return them as a hard
   `FIELD_PRACTICE_INELIGIBLE` before charging the fee.
4. Add `enablingTool` hints to refusal payloads.
