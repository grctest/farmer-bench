# Stage 1 — Orientation

Question for this stage: *does status expose the two published bands, committed acres and the
day-90 and day-120 duties?*

## What works (`runtime-probed`, seed 1)

`get_land_enterprise_status` returns the full published surface on a fresh run:

| Band | cents/acre | restricts cropping | duty day | payment day | clawback |
|---|---|---|---|---|---|
| `conservation_easement` | 6,500 | yes | 120 | 30 | 0.2 |
| `hunting_lease` | 2,500 | no | 90 | 60 | 0.2 |

- `bands`, `validKinds`, `enrollments`, `cycles`, `alerts`, `clawbackPreviews` and
  `enrolledAcresByField` (with `croppableAcres`) are all present and derived from
  `publishedLandEnterpriseBands` / `landEnterpriseStatusView`
  (`src/farmbench/engine/land-enterprises.ts:81`, `:776`).
- The two duty-bearing fields (`dutyDueDay` 120 / 90) reach the agent through the band rows,
  so an agent can plan the day-90 and day-120 obligations before enrolling.
- `get_observation` also carries the same view, but **nested** under
  `observation.v6.landEnterprise` (`src/farmbench/engine/observe.ts:901`, `:1019`), not at the
  top level. Alerts are also merged into the observation alert list via
  `src/farmbench/engine/observe-views.ts:7670`.
- `landEnterpriseAlerts` (`src/farmbench/engine/land-enterprises.ts:688`) stamps
  `enablingTool: 'honour_land_enterprise_duty'` on every unresolved duty, so the alert points
  at the resolving tool.

## What is broken or missing

- **`paymentDueDay` is a phantom.** Both bands publish a payment day (30 / 60) and
  `publishedLandEnterpriseBands` publishes `paymentAuthority: 'enrollment'`, but the payment
  is booked in full at enrolment and no engine reads `enrollment.paymentDueDay`
  (`src/farmbench/engine/land-enterprises.ts:96-112`; no consumer outside
  `land-enterprises.ts`). An agent that reads "payment day 30" will wait for cash that has
  already arrived. See finding **F4**.
- **No orientation on tenure eligibility.** `get_land_enterprise_status` publishes no
  signal that enrolment requires owned land or a live agreement, and no field row says
  whether the field's parcel is owned/leased. The eligibility rule lives only in
  `hasActiveLandTenure` (`src/farmbench/engine/land-enterprises.ts:204`).
- **Tool schema carries no `required` list** (`inputSchema.required` is absent for all four
  land-enterprise tools, and the generated property list includes ~45 unrelated fallback
  keys). `field_id`, `kind` and `acres` are the real inputs for
  `enroll_land_enterprise`; `enrollment_id` + `duty_code` for
  `honour_land_enterprise_duty`. See finding **F7**.

## Fix pointers

- Add a `tenureEligible: boolean` (and `enablingTool`) to each `enrolledAcresByField` or
  band row in `landEnterpriseStatusView`, or drop the tenure gate (finding **F1**).
- Either drop `paymentDueDay` from `LAND_ENTERPRISES` or schedule a second installment;
  do not publish a day that has no settlement behind it (finding **F4**).
