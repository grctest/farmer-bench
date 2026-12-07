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

---

## Summary

Critical 0 · High 0 · Medium 2 · Low 1.
