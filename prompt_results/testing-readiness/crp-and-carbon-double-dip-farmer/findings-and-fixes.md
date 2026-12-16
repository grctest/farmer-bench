# Findings and fixes — CRP-and-carbon double-dip farmer

Source-verified; none runtime-probed.

## S-1 (High) — CRP and ecosystem-credit enrollments are not mutually checked

- **Where:** `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1995`),
  `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts:1512`) and the
  CRP enrollment path (`enroll_crp`, redirected from `apply_grant`).
- **What:** CRP lives in `programsState.applications` as `crp:<parcelId>`; ecosystem records
  live in `ecosystemMarkets.records`. No handler or engine helper reads the other family
  (a search for `crp` in `ecosystem-markets.ts` returns nothing). A field on a CRP parcel can
  therefore earn CRP rental and ecosystem credits for the same acres in the same year, as
  long as the ecosystem practice/crop eligibility check passes.
- **Fix:** add a shared cross-family conflict check:
  - in ecosystem enrollment, refuse when any parcel containing the field has an active
    `crp:<parcelId>` application (code `PROGRAM_CONFLICT`, enabling `get_programs`);
  - in `enroll_crp`, refuse when any field on the parcel has a live ecosystem record for the
    year.
  Reuse `programStackingConflict` by modelling ecosystem programs in the same registry, or
  add a `landUseConflict(state, parcelId, fieldId)` helper in `programs.ts`.
- **Why it matters:** this is exactly the "paid double dip" the test defines as a finding.

## S-2 (Medium) — no permanence disclosure before enrollment

- **Where:** the `enroll_ecosystem_market` tool description
  (`advanced-systems.ts:1995-2000`) and the observation layer.
- **What:** the description names the registry fee but not the multi-year permanence
  obligation or the 2× clawback. `ecosystemPermanenceClawback` charges it, and neither the
  observation nor an alert publishes it. The one-season variant discloses its 1-year term,
  which highlights the omission for the standard term.
- **Fix:** include `permanenceYears` and the clawback multiple in the tool description and
  in the enrollment result, and add a deadline/obligation row in `buildObservation` for
  active records inside their permanence window.

## S-3 (Low) — CRP has no persisted expiry

- **Where:** `crpRentalNight` (`src/farmbench/engine/finance/transfers-night.ts:349`).
- **What:** the 10–15 year term is readout metadata only; the yearly marker pays rent forever while the parcel stays enrolled. In a 365-day run this is invisible, but a multi-year run never retires the enrollment.
- **Fix:** persist `crpContractEndYearIndex` at enrollment and stop paying after it, or document that enrollment is indefinite by design.

## Confirmed-strong behaviours

- A cash-cropped CRP parcel loses its rental, pays a 25,000-cent fine or lease clawback, and is unenrolled.
- Unverified ecosystem credits fail closed with zero credits and no cash.
- Early permanence exit claws back twice the paid amount; NAV counts only verified unsettled records.
- ARC/PLC/CRP/EQIP conflicts are enforced at application time.
