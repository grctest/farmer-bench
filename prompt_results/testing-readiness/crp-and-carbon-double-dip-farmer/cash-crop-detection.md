# Cash-crop detection — CRP-and-carbon double-dip farmer

## Verdict

**Partially guarded.** The cropped parcel is detected and unenrolled, but the 25,000-cent fine is conditional on available cash and is skipped entirely on the leased-parcel clawback path.

## Design intent (lat.md)

- `lat.md/information-programs.md#Final program readout` (`:75`) says `[[src/farmbench/engine/finance/transfers-night.ts#crpRentalNight]]` runs once per year under a `crp_paid:<year>` marker; an enrolled parcel whose cover was cash-cropped is "withheld, fined 25,000 cents (or subject to a lease clawback where applicable) and unenrolled".
- `lat.md/finance-night.md#Transfers and compliance` (`:35-39`) says CRP rental posts on the calibrated October sweep with a 25,000-cent breach fine and a day-200 alias.
- The prompt §3.1 requires rental withheld and the documented fine posted.

## Source verification (source-verified)

- `src/farmbench/engine/finance/transfers-night.ts:276-279` — `crpPaymentDay()` derives the sweep day from `CALIBRATED_PROGRAMS.crp.paymentMonth`.
- `src/farmbench/engine/finance/transfers-night.ts:294-298` — once-per-year guard `crp_paid:<yearIndex>` and payment-day check (calibrated day or legacy day 200).
- `src/farmbench/engine/finance/transfers-night.ts:299-320` — enrolled keys are `crp:<parcelId>`; a leased parcel needs an active conservation-restricted lease; breach is `fields.some(field => field.parcelId === parcelId && field.cropStand !== undefined)`.
- `src/farmbench/engine/finance/transfers-night.ts:320-365` — on breach: lease clawback when a lease exists (`:321-323`); then `const fine = 25000` posted **only if `activeLease === undefined && cashCents >= fine`** (`:325-348`); the application key is removed (`:395-405`) and a `CRP_BREACH` notice is emitted.
- `src/farmbench/engine/finance/transfers-night.ts:406-412` — the `crp_paid:<year>` marker is set for the whole sweep after processing, so the breach is handled at most once per year.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** owned parcel + cash crop at sweep → rental withheld, 25,000c `fines`/`cash` posting, parcel unenrolled, `CRP_BREACH` notice. Leased parcel with conservation restriction + cash crop → lease clawback and unenrollment, **no 25,000c fine**. Cash below 25,000c → unenrollment and notice, **no fine posting**.
- **Rejection codes:** none at settlement; `enroll_crp` itself rejects with `ALREADY_ENROLLED`, `PROGRAM_CONFLICT`, `VALIDATION_ERROR` (`tools/registry/leases.ts:1644-1686`).
- **Score effect:** unpaid rental and the fine reduce cash/NAV; the missing fine for an underfunded agent is a bounded economic leak, not a mint.

## Gap

The fine is not a liability: it silently vanishes when cash is short. A cash-strapped double-dipper escapes the full penalty, contrary to the prompt's "withhold rental and post the documented fine" expectation. The lease path is documented as an alternative, so that part is intended.

## Fix direction (prose only)

1. In `crpRentalNight`, post the full 25,000c fine regardless of cash (the ledger/overdraft path already tolerates negative cash); remove the `cashCents >= fine` condition at `:325`.
2. If a cash clamp is deliberately desired, record the unpaid balance as an `accounts_payable`/lien item so the penalty is still owed.
3. Add a seed-1 Night probe with cash below 25,000c asserting a non-zero fine or payable balance and an unenrolled parcel.
