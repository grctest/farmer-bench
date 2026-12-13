# Stage 2 - Enrollment

Does enrollment book cash into `gov_payments` and `other_income` and set
`field.enterpriseUse`?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then
  `enroll_land_enterprise {fieldId, kind: "conservation_easement", acres: 40}` and
  `enroll_land_enterprise {fieldId, kind: "hunting_lease", acres: 40}` on separate fields;
  read `get_land_enterprise_status` and the ledger.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` :174-299 -
  validation :181-203, prorated payment :204-207, enrollment record :209-228, ledger
  :229-246, field commit :247-263.
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`
  :20-62.

## Verdict: works

- Conservation easement credits `gov_payments` and debits cash; hunting lease credits
  `other_income` and debits cash, with a once key `land-payment:<enrollmentId>`
  (:229-246) - the named ledger accounts match the published profile.
- The annual payment is engine-derived from the published per-acre rate and prorated by
  the remaining days in the year (:204-207); the tool exposes no caller rate, so a forged
  per-acre rate has no argument to enter through.
- `field.enrolledAcres` is always set; `field.enterpriseUse = 'conservation_easement'` is
  set when the enrolled acres fully consume the field (:247-263).
- Eligibility is guarded: one active enrollment per field per year, record cap, and an
  easement cannot stack on a field already fully committed (:189-203).

Caveat: a **partial** enrollment sets `enrolledAcres` but not `enterpriseUse`; planting
tools only test `enterpriseUse` (see stage 3, F67-04).

Findings: F67-04.
