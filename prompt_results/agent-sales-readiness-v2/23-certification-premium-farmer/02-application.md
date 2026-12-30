# 02 — Application

**Question:** call `createCertificationApplication`; is it exposed and does it mutate real state?

## Surface and wiring

- The public tool is `apply_certification` (`src/farmbench/tools/registry/certification.ts:73`),
  registered in `certificationToolEntries` with domain `certification`, action
  `apply_certification`, phase `M/A/E`.
- Handler (`certification.ts:109–240`) resolves the definition from
  `certificationsWithTransitional(catalog.certifications)`, then calls
  `createCertificationApplication` (`src/farmbench/engine/certifications.ts:946`).
- On success it posts a real double-entry ledger entry
  (`marketing` debit / `cash` credit, `fee_cents_per_acre * acres`), recomputes
  `finance.cashCents`, and persists the application under
  `extendedSystems.certifications.applications`.
- Refusal paths are real, not advisory: `UNKNOWN_CERTIFICATION`, `ALREADY_ENROLLED`,
  `VALIDATION_ERROR` (acres > total), `CONFIRM_REQUIRED` (unreachable multi-year transition
  without `confirm:true`), `FIELD_PRACTICE_INELIGIBLE` (`certificationPracticeReady`), and
  `INSUFFICIENT_FUNDS` (with `enablingTool: borrow_operating_line`).

## Seed-1 probe (runtime-probed)

Arm `CERT_PAID_HERD` (day 90, 40 acres, `organic_transitional`):

- `apply_certification` → `OK`, `applicationId: CERT-0-90-1`, `feeCents: 60000`,
  `transitionYears: 0`, `daysRemaining: 0`, `premiumPct: 9`,
  `annualRecordRequirement: 2`, `expectedRecords: 2`.
- Cash moved by the fee and the application is then readable from `get_certifications`
  (`status: certified`, `recordCount: 0`, `recordsComplete: false`).

Arm `ORGANIC_TRANSITION` (3-year `organic`, `confirm: true`):

- `OK`, `feeCents: 120000`, `transitionYears: 3`, `daysRemaining: 1095`,
  `premiumPct: 18`, `expectedRecords: 0`; `get_certifications` later shows
  `status: applying`, `unreachableThisRun: true`.

Arm `LOCAL_CSA_PAID` (40 acres, `local_csa`): `OK`, `feeCents: 32000`,
`premiumPct: 12`, `annualRecordRequirement: 1`.

## What this proves

The application leg is exposed, reachable and genuinely mutating: fee cash movement,
state append, and derived status are all produced through the public dispatcher. The only
caveat is the `observation` visibility gap recorded in `01-orientation.md` (F2), not the
application tool itself.

## Evidence class

- `runtime-probed` (seed 1): `apply` blocks in arms `CERT_PAID_HERD`, `LOCAL_CSA_PAID`,
  `ORGANIC_TRANSITION`.
- `source-verified`: `registry/certification.ts#certificationToolEntries`,
  `engine/certifications.ts#createCertificationApplication`.
