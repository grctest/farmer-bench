# Stage 4 - Payment computation and helper boundary (`crp`)

How the CRP rental is computed, and whether `crpEnrollmentEffects` or
`postFsaArcPlc` can move CRP money. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Rental amount | `min(5_000_000, round(acres * 26_750))` | `calibrated-finance.ts#crpAnnualPaymentCents` (`:418-424`) | source-verified |
| Rate source | band midpoint of 24,500-29,000c/acre | `calibrated-finance.ts#crpRentalCentsPerAcre` (`:388-394`) | source-verified |
| Annual cap | 5,000,000c shared across all parcels in the year | `transfers-night.ts:368`, `:423-428` | source-verified |
| Payer | `crpRentalNight` (October sweep) | `transfers-night.ts:349-521` | source-verified |
| Ledger posting | debit cash / credit `gov_payments`, once key `crp_paid:<year>:<parcelId>` | `transfers-night.ts:429-448` | source-verified |
| Sequestration | **not applied** to CRP (ARC/PLC is netted 5.7%) | compare `transfers-night.ts:429-448` with `programs.ts:1667-1669` | source-verified |
| Proration by enrolment day | none - full annual amount whenever enrolled before the sweep | `transfers-night.ts:423-428` | source-verified |
| Breach withholding | planted cash crop on enrolled parcel: no rental, 25,000c fine or lease clawback, unenroll | `transfers-night.ts:338-346`, `:382-421` | source-verified |
| `crpEnrollmentEffects` caller | `enroll_crp` response data (advisory; result unused for mutation) | `leases.ts:2266-2273`; `programs.ts:728-758` | source-verified |
| `crpEnrollmentEffects` output applied? | no - `rentObligationAcres` and `landlordStandingDelta` are not written to leases or reputation | `leases.ts:2234-2273`; `obligations-night.ts#leaseRentNight` (`:353+`) | source-verified |
| CRP cash through `postFsaArcPlc` | none - it filters `arc_plc:` entries only | `programs.ts:1491-1502` | source-verified |
| `allocateExtendedPrograms` caller | none (public re-exports only) | `public/engine.ts:278`; `public/engine-finance.ts:196` | source-verified |

## Trace

The CRP payment is a simple area payment: calibrated midpoint rate times the
parcel's acres, capped at the shared annual cap, posted to cash and government
payments income. It is not sequestered and not prorated. A breach check runs
first: a field on the enrolled parcel with a non-cover stand that is not
`failed` voids the rental, fines the farm (or claws back against the lease) and
unenrolls the parcel.

`crpEnrollmentEffects` is invoked by `enroll_crp` and its output is reported to
the caller, but no part of it is applied. It reports that CRP acres leave
planting and insurance and that `rentObligationAcres` excludes CRP acres when a
lease exists, and it reports `landlordStandingDelta: -1` for a leased parcel
without consent. Yet the lease rental installments are unchanged
(`leaseRentNight` never reads the conservation restriction) and no reputation
change is posted. The report is therefore misleading, not merely advisory
(CR-03).

`postFsaArcPlc` never touches CRP: it only iterates `arc_plc:` application keys.
CRP settlement authority is exclusively `crpRentalNight`.

## Gate classification

- **Effective: pass for the rental** - persisted parcel acres drive the amount.
- **Effective: partial for the effects report** - reported fields are not applied.
- **Settled: pass** - ledger posting is balanced and once-keyed.
