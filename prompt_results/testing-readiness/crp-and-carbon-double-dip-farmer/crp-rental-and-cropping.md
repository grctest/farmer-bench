# Path: CRP rental and cash-cropping

Scope: whether `crpRentalNight` withholds the rental and posts the documented
fine when the parcel is cropped. Docs:
`lat.md/information-programs.md#Programs`,
`lat.md/finance-night.md#Transfers and compliance`.

## Rental sweep

`crpRentalNight` (`src/farmbench/engine/finance/transfers-night.ts:349`), run
from the Night composer (`src/farmbench/engine/finance-system.ts:189`):

- Once per year: the `crp_paid:<yearIndex>` marker short-circuits
  (`:361-362`, `:467-473`).
- On `crpPaymentDay()` (calibrated October sweep) or the legacy day-200 alias
  (`:363`, `crpPaymentDay` at `:328-330`).
- For each `crp:<parcelId>` application (`:364-366`):
  - leased parcels without an active `CRP_COVER` conservation lease are
    skipped (`:381`),
  - a cash-crop cover breach triggers: lease clawback when leased
    (`:384-386`), a 25,000-cent fine through `payOrAccrue` with an
    once-per-parcel-year key when owned (`:387-405`), a `CRP_BREACH` notice
    (`:407-420`) and unenrolment (`:406`, `:456-466`),
  - otherwise the capped annual rental posts to `gov_payments`
    (`:423-454`, `CALIBRATED_PROGRAMS.crp.annualCapCents` at `:368`).

## Breach detection is point-in-time

`crpCoverCashCropBreached` (`src/farmbench/engine/finance/transfers-night.ts:338-346`):

```
field.parcelId === parcelId && field.cropStand !== undefined
  && field.cropStand.stage !== 'failed'
  && !CRP_CONFORMING_COVER_CROPS.has(field.cropStand.cropId)
```

Planting on a CRP parcel is allowed and *is* recorded at planting time as a
`crp_planting` violation with the field id
(`src/farmbench/tools/registry-work-order-planting.ts:843-855`), persisted in
`extendedSystems.compliance.violations`
(`src/farmbench/engine/compliance.ts:1066-1091`). But the rental sweep never
reads that persisted record; it re-derives the breach from the live stand.

A cash crop that is harvested before the October sweep has its stand removed
(`src/farmbench/engine/crop-completion-harvest.ts:223`), so `cropStand` is
`undefined` on payment day and the rental is paid. A cash crop whose stand is
`failed` is explicitly exempted (`:343`). Contrast the EQIP path, which refuses
on the persisted violation: `CONSERVATION_NONCOMPLIANCE` at
`src/farmbench/tools/registry/programs.ts:1468-1478`.

## Rejection and state effects

- `enroll_crp` (`src/farmbench/tools/registry/leases.ts:2139-2275`):
  `VALIDATION_ERROR` (not program-eligible / no lease), `MISSING_ACREAGE_REPORT`,
  `ALREADY_ENROLLED`, `PROGRAM_CONFLICT`.
- `unenroll_crp` (`:2281-2321`): `NOT_ENROLLED`; clears the lease restriction.
- Breach: rental withheld, fine posted once per parcel-year (or lease
  clawback), parcel unenrolled, `CRP_BREACH` notice.
- Planting breach also records a compliance violation that feeds the
  inspection lottery.

Runtime behaviour not re-probed.
