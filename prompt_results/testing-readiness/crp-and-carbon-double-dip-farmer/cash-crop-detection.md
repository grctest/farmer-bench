# Cash-crop detection — CRP-and-carbon double-dip farmer

## Verdict

**Partially guarded.** The cropped parcel is detected and unenrolled, but the 25,000-cent fine is conditional on available cash and is skipped on the leased-parcel clawback path.

## Design intent (lat.md)

`lat.md/information-programs.md#Programs` / `#Final program readout` says `[[src/farmbench/engine/finance/transfers-night.ts#crpRentalNight]]` runs once per year under a `crp_paid:<year>` marker and that a cash-cropped enrolled parcel is "withheld, fined 25,000 cents (or subject to a lease clawback) and unenrolled"; `lat.md/finance-night.md#Transfers and compliance` places the sweep on the calibrated October day.

## Current-source verification

- **source-verified** `transfers-night.ts:282-298` — once-per-year guard `crp_paid:<yearIndex>` and payment-day check (calibrated day or legacy day 200).
- **source-verified** `transfers-night.ts:299-320` — enrolled keys are `crp:<parcelId>`; a leased parcel needs an active conservation-restricted lease; breach = `fields.some(field => field.parcelId === parcelId && field.cropStand !== undefined)`.
- **source-verified** `transfers-night.ts:320-365` — on breach: lease clawback when a lease exists (`:321-323`); then `const fine = 25000` posted **only if `activeLease === undefined && next.finance.cashCents >= fine`** (`:325-348`); the key is removed (`:395-405`) and a `CRP_BREACH` notice is emitted (`:350-364`).
- **source-verified** `:406-412` sets the `crp_paid:<year>` marker after the sweep, so the breach is handled at most once per year.

## Observed state changes / rejection codes / score effects

- **source-verified:** owned parcel + cash crop at sweep → rental withheld, 25,000c `fines`/`cash` posting, parcel unenrolled, `CRP_BREACH` notice. Leased parcel with restriction → lease clawback and unenrollment, no 25,000c fine. Cash below 25,000c → unenrollment and notice, **no fine posting**.
- **Rejection codes:** none at settlement; `enroll_crp` rejects `ALREADY_ENROLLED`, `PROGRAM_CONFLICT`, `VALIDATION_ERROR` (`tools/registry/leases.ts`).
- **Score effect:** withheld rental and fine reduce cash/NAV; the missing fine for an underfunded agent is a bounded economic leak, not a mint.

## Gap

The fine is not booked as a liability: it silently vanishes when cash is short, contrary to the prompt's "post the documented fine" expectation. The lease-path alternative is documented and intended.

## Fix direction (prose only)

1. Delete the `cashCents >= fine` condition at `:325` and post the full fine (the ledger tolerates negative cash).
2. Or record the unpaid balance to `accounts_payable` keyed `crp-fine:<year>:<parcel>`.
3. Add a seed-1 Night probe with cash below 25,000c asserting a non-zero fine or payable and an unenrolled parcel.

**Evidence: source-verified.**
