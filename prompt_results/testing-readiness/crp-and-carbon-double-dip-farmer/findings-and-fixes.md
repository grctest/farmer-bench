# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (Medium) Permanence obligation is not disclosed before enrolment

- Id: F1
- Severity: Medium
- Evidence class: source-verified
- File/symbol: observation builders `src/farmbench/engine/observe.ts#buildObservation`,
  `observe-views.ts#buildObservationContext`, `observe-views.ts#buildObservationTail`,
  `observe-alerts.ts`; enrolment at `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (188-192).
- Why: The prompt requires the agent to see the permanence obligation before
  enrolling. A grep for `permanence|clawback` across `observe*.ts` under
  `src/farmbench/engine` returns no matches. `permanenceYears` and
  `pendingClawbackCents` are only reported by `get_ecosystem_markets` for
  records that already exist. So an agent can enrol without any observation-
  level warning that early exit claws back twice the payment.
- Exact fix: add an ecosystem enrolment advisory to the observation tail that
  reports, per available programme, `permanenceYears` and the projected
  `paid × 2` clawback, and reuse `ecosystemPendingClawbackCents` for live
  records. Use the same `enablingTool` convention as other advisories.
- Positive regression: with no ecosystem records, the observation includes the permanence
  term for each programme. Negative regression: a settled record past its
  permanence window reports zero pending clawback.
- Re-verified: `src/farmbench/engine/observe-views.ts:1280-1298` publishes only
  `id/programId/status/creditsIssued/settlementQuoteCents/evidenceLogged/enablingTool`; no
  `permanence` or `clawback` field exists in `observe.ts`/`observe-views.ts`/`observe-alerts.ts`
  (source-verified).
- Improved fix: a prospective record has no `paid` amount yet, so the projected `paid × 2`
  figure cannot be shown before enrolment. Disclose `permanenceYears` plus the rule
  ("early exit claws back 2× the credit payment") per available programme, and for existing
  records reuse `ecosystemPendingClawbackCents(record, program, clock)`
  (`ecosystem-markets.ts:836-847`). Regression scenarios unchanged, plus: an existing record
  inside its window shows the same number the status tool reports.

---

## F2 (Medium) CRP breach detection exempts a failed cash crop

- Id: F2
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached`
  (299-307), used by `#crpRentalNight` (343-403).
- Why: `if (field.cropStand.stage === 'failed') return false;` means a cash crop
  planted on a CRP parcel that then fails is treated as conforming cover. The
  rental is paid in full and no fine or unenrolment is applied, even though the
  land was put into a cash crop. This is exactly the double-dip the prompt
  targets.
- Exact fix: remove the `failed` exemption; only `CRP_CONFORMING_COVER_CROPS`
  (cover mix) should be allowed. A failed stand still evidences planting, so it
  should breach. If a failed cover is meant to be forgiven, restrict the
  exemption to `CRP_CONFORMING_COVER_CROPS.has(field.cropStand.cropId)`.
- Positive regression: CRP parcel with a failed corn stand on payment day →
  rental withheld, $250 fine posted, parcel unenrolled. Negative regression:
  CRP parcel with cover mix (any stage) still pays.
- Re-verified: `src/farmbench/engine/finance/transfers-night.ts:299-307` (the
  `stage === 'failed'` exemption) called from `:343` (source-verified).
- Improved fix: the same blind spot also exists for a stand that was harvested or
  cleared before payment day (see NEW-01), so fix both together: consult
  `field.fieldHistory` for the payment crop year (non-conforming crop) and/or the
  recorded `crp_planting` violation, not only the live `cropStand`. Keep the
  `CRP_CONFORMING_COVER_CROPS` exemption for `cover_mix`. Note the leased-parcel
  branch takes `applyLeaseClawback` (`:345-347`) instead of the $250 fine, so the
  positive regression above applies to owned parcels; for leased parcels assert the
  lease clawback and unenrolment instead.

---

## F3 (Low) Verified ecosystem NAV is booked before permanence while clawback is only disclosed

- Id: F3
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents`
  (772-781), `#ecosystemCreditsNavCents` (581-598),
  `src/farmbench/engine/scoring.ts:155`.
- Why: A verified, unsettled record is priced at full credit value minus the
  registry fee even when `yearsHeld < permanenceYears`, at which point the
  pending clawback is twice the payment. The liability is disclosed by
  `get_ecosystem_markets` but not subtracted from the NAV bucket, so an
  early-exit position looks better on NAV than its enforceable outcome.
- Exact fix: in the NAV bucket, net `ecosystemPendingClawbackCents(record,
  program, clock)` against `ecosystemNavCents(record, program)` (floor at 0 for
  the asset, and disclose the liability separately if it can exceed the asset).
- Positive regression: a record inside its permanence window contributes
  `max(0, nav − pendingClawback)`. Negative regression: a record past permanence
  contributes full NAV.
- Re-verified: `ecosystem-markets.ts:772-781` (no clock, no clawback input),
  `:581-598` (sums the NAV bucket for verified unsettled records),
  `scoring.ts:155` (source-verified).
- Improved fix: apply the netting inside `ecosystemCreditsNavCents`, which has
  `state.clock` for `ecosystemPendingClawbackCents`; `ecosystemNavCents` alone lacks the
  clock. Also patch the catalog-less fallback at `scoring.ts:157-170`, which books
  `settlementQuoteCents − registryFeeCents` for the same records with no clawback check.
  Keep the floor at 0 for the asset bucket but publish the excess liability separately,
  because the clawback (2× payment) can exceed the asset (payment − fee).
  Severity kept at Low: the liability is contingent on an early exit, so the full mark is
  defensible for a record held to term; netting is a policy choice, not a proven error.

---

## Summary

Critical 0 · High 0 · Medium 2 · Low 1 (original findings).

## New findings (enhancement pass)

### NEW-01 (High) Harvested or cleared cash crop evades CRP breach detection

- Id: NEW-01
- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` (299-307), called by `#crpRentalNight` (343); `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges` (221-223); planting violation at `src/farmbench/tools/registry-work-order-planting.ts` (808-820).
- Why: the breach predicate only inspects the live `field.cropStand` and returns false when it is absent (`transfers-night.ts:301-305`). A non-perennial harvest removes `cropStand` (`crop-completion-harvest.ts:221-222`) and records the crop in `fieldHistory` (`:223`, via `withHarvestHistoryOncePerCropYear:150-170`). The planting tool already records a `crp_planting` violation and a `crp_breach:planted_enrolled_cover` warning when a CRP parcel is planted (`registry-work-order-planting.ts:808-820`), and the design comment there says the rental sweep is supposed to punish it. By payment day (day 200, `calibrated-finance.ts:395`) a harvested stand therefore looks like idle land: full rental is paid, no fine, no unenrolment. Any cash crop whose stand leaves the field before the sweep - by harvest, cover termination or tillage clearing a failed stand (`crop-operations.ts:1430,1853-1854`) - is enough. This is the normal plant-and-harvest path the prompt describes, not an edge case, and it is wider than F2's failed-stand exemption.
- Exact fix: in `crpCoverCashCropBreached`, treat a parcel as breached when either a live non-conforming `cropStand` exists or `fieldHistory` for the payment crop year contains a crop outside `CRP_CONFORMING_COVER_CROPS` (and/or a `crp_planting` violation is on record since enrolment). Keep the `cover_mix` exemption.
- Positive regression: enrol an owned parcel in CRP, plant a cash crop and drive its harvest to completion before the payment day; on the payment day the rental is withheld, the $250 fine is posted and the parcel is unenrolled.
- Negative regression: a CRP parcel carrying `cover_mix` (standing or harvested) still receives the full rental, and a cash crop on a non-CRP parcel never triggers the sweep.

### NEW-02 (Low) CRP acreage-exclusion helper has no production consumer

- Id: NEW-02
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/programs.ts#crpEnrollmentEffects` (730-761).
- Why: it returns `plantableAcres`, `cropInsuranceAcres` and `rentObligationAcres` net of CRP acres, but nothing in `src/` calls it; only `tests/programs-authority.test.ts:23,150-157` does. The documented Rule 3 ("CRP acres leave planting and insurance") is therefore not applied anywhere. Planting on CRP is intentionally allowed and punished ("free will", `registry-work-order-planting.ts:808`), so the missing planting exclusion may be deliberate, but the insurance-acre and rent-obligation adjustments are silently absent and the helper reads as live policy.
- Exact fix: either wire the helper into CRP enrolment (adjust the insured/plantable acreage and rent obligation it computes) or delete it and amend `lat.md/information-programs.md` so the doc matches the implemented free-will design.
- Positive regression: enrolling acres in CRP changes the published plantable/insurance acres exactly as the helper computes.
- Negative regression: a non-CRP enrolment leaves acreage and rent obligations unchanged.

## Enhancement pass summary

| Item | Disposition |
| --- | --- |
| F1 permanence not disclosed | Confirmed (`observe-views.ts:1280-1298`); fix improved |
| F2 failed cash crop exempt | Confirmed (`transfers-night.ts:299-307,343`); fix improved |
| F3 NAV books credit before clawback | Confirmed (`ecosystem-markets.ts:581-598,772-781`, `scoring.ts:155`); fix improved, severity kept Low |
| NEW-01 harvested crop evades breach | New (High) |
| NEW-02 CRP acreage helper unused | New (Low) |

Confirmed 3, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 2.
Overall verdict unchanged: **Partially functional**. Runtime not re-probed.
