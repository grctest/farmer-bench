# Findings and fixes

Re-derived on 2026-12-28 from current source for
`prompts/plan-prompt/certification-01-organic.md`. Evidence class for every
finding: `source-verified`. Resolved items from the prompt notes (CER-01, CER-04,
CER-05, CER-06) were re-checked and are not re-reported.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable or major compliance gap) · **Medium** (partial mechanic,
hidden state or material agent friction) · **Low** (localized schema/document/
helper drift).

## Ranked findings

| Id | Severity | Area | Finding | Exact fix |
|---|---|---|---|---|
| CER-02 | Medium | Sale resolution / enrolment economics | The 18% premium is not applied at the full published rate on normal volume: `resolveCertificationSale` caps premium-eligible sale units at `enrolledAcres × 200` per year and prorates (`paidPct = basePaidPct × eligibleUnits / saleUnits`). `enrolledAcres` is the caller-supplied `acres` accepted by `apply_certification` up to total farm acres, not eligible-crop acres. An agent can therefore over-declare non-eligible acres to enlarge the premium cap or under-declare to cut the fee. | In `src/farmbench/tools/registry/certification.ts#apply_certification` derive `acres` from a new `certificationEligibleAcres(definition, state)` helper (covered-crop `baseAcres`/stand acreage) and reject/clamp caller values; in `src/farmbench/engine/certifications.ts#resolveCertificationSale` either remove `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` proration (pay the flat published rate) or price the cap from eligible-crop acres and surface it in status. |
| CER-07 | Medium | Record accounting | `certificationExpectedRecords` computes `max(1, floor((clock-startedAt)/365) - transition_years + 1) × annual`, while `certificationRecordsComplete` requires `annual` records for every year from `startedAt.yearIndex` through `clock.yearIndex`. For `organic` at its first certified year this reports 1 expected record while completeness requires 4 (years 0–3). An agent following the readout will fail the gate and be unexpectedly suspended. | In `src/farmbench/engine/certifications.ts#certificationExpectedRecords` count from `application.startedAt.yearIndex` through `clock.yearIndex` (inclusive), matching `certificationRecordsComplete`; or, if transition-year records are not intended to count, change both to the same certified-year rule. |
| CER-03 | Low | Documentation/API drift | `certificationPremiumPct`'s doc comment says "Premium is paid on the claim, not on the records: the audit is what prices a false claim", but `resolveCertificationSale` passes `requireRecords: true` and withholds the premium when records are incomplete. The function also accepts an unused `saleUnits` option. The module header still implies missing records only trigger an audit. | Update the doc comments in `src/farmbench/engine/certifications.ts` (`certificationPremiumPct`, module header) to describe the sale-time record gate and units cap; remove the unused `saleUnits` field from the `certificationPremiumPct` options type and its call sites. |
| CER-08 | Low | Observation / next enabling tool | For an applying `organic` application the three read surfaces disagree: observation `sales.credentials.certifications[].enablingTool` returns `log_certification_record` (while `recordsComplete` can never become true in-year), `get_certifications` returns `get_certifications`, and `complianceRequirements` returns `apply_certification` and the stored `application.status`. | In `src/farmbench/engine/observe-views.ts` derive the enabling tool from derived status and reachability (`applying` → `get_certifications`; `certified && !recordsComplete` → `log_certification_record`; `suspended` → `reinstate_certification`). In `src/farmbench/engine/compliance.ts#complianceRequirements` use `certificationStatus` rather than the stored `application.status` for the row and tool. |
| CER-09 | Low | Observation gap | Neither `get_certifications` nor observation discloses `application.acres`, the fee actually paid, or the `cert_premium_units:<app>:<year>` eligible-unit cap/consumption. With CER-02's proration an agent cannot reconcile expected premium against the cap. | Add `acres`, `feeCentsPaid`, `eligibleUnitsCap`, `eligibleUnitsUsed`, `eligibleUnitsRemaining` to the `get_certifications` certification rows (`src/farmbench/tools/registry/certification.ts`) and the `sales.credentials.certifications` rows (`src/farmbench/engine/observe-views.ts`). |
| CER-10 | Low | Record evidence | `log_certification_record` accepts the same corroborated `{fieldId, day, yearIndex, kind}` repeatedly and `recordCertificationPractice` appends each copy, so `annual_record_requirement` can be satisfied by re-filing one work order. `recordCount` also increments for evidence-less `assign_task` records filings (`src/farmbench/tools/registry/labor.ts:1484`). | Reject a duplicate `(applicationId, fieldId|herdId, day, yearIndex, kind)` in `src/farmbench/engine/certifications.ts#recordCertificationPractice` (throw a coded error the handler maps to `VALIDATION_ERROR`/`DUPLICATE_RECORD`), and keep `recordCount` limited to evidence-bearing records. |
| CER-11 | Low | Definition-source drift | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `settle_elevator` and livestock `sell_product` resolve `context.catalog.certifications.certifications` raw, while `apply_certification`, `get_certifications`, `reinstate_certification` and `sell_forage`/processor `sell_product` use `certificationsWithTransitional`. With the shipped catalog the results are identical because `organic_transitional` is in the JSON; a custom catalog lacking that row would allow enrolment in a definition no sale path can price. | Use `certificationsWithTransitional(context.catalog.certifications.certifications)` in `src/farmbench/tools/registry/markets-tool-sell-spot.ts:385`, `market-channels.ts:589`, `markets-specialty.ts:946`, `logistics.ts:1996` and `livestock/registry-livestock-sales.ts:1003`, or centralize one `certificationDefinitionsFor(context)` helper. |

## Proposed regression scenarios

Each finding needs a positive (fix works) and negative (fix does not over-trigger).

### CER-02 — eligible acres and cap

- **Positive:** enrol `organic` on a farm with 16 acres of eligible soybean and
  24 acres of an ineligible crop; assert the accepted acres and fee are derived
  from the 16 eligible acres (fee 48,000¢), and that a 20,000 bu soybean sale
  can receive the full published 18% (or the documented eligible-acre cap),
  independent of the caller `acres` value.
- **Negative:** a caller passing `acres: 40` on the same farm is rejected or
  clamped to 16; a sale of an ineligible crop receives 0% and no cap ledger entry.

### CER-07 — expected records vs completeness

- **Positive:** create an `organic` application at year 0, day 1 and advance to
  year 3, day 1; assert `certificationExpectedRecords` and
  `certificationRecordsComplete` agree on the denominator (4 records for start
  year 0 → year 3, at 1/year), and that filing 4 evidence-backed records flips
  `recordsComplete` to true.
- **Negative:** at year 3 with only 1 record (the old expected count),
  `certificationRecordsComplete` remains false and the sale premium is withheld;
  `expectedRecords` must not report the claim as ready.

### CER-03 — documentation / unused option

- **Positive:** a source doc/API parity test confirms `certificationPremiumPct`'s
  options type has no unused `saleUnits` key and its doc comment mentions the
  `requireRecords` gate; `resolveCertificationSale` still withholds premium for
  incomplete records.
- **Negative:** a call to `certificationPremiumPct` without `requireRecords`
  (observation/display use) still reports the headline rate; the record gate is
  applied only where `requireRecords: true` is passed.

### CER-08 — next enabling tool

- **Positive:** observation of an applying `organic` application reports
  `enablingTool: 'get_certifications'` (not `log_certification_record`), and
  `complianceRequirements` uses derived status so it does not tell the agent to
  re-run `apply_certification`.
- **Negative:** a certified application with incomplete records still reports
  `log_certification_record`; a suspended application reports
  `reinstate_certification`.

### CER-09 — acres / cap disclosure

- **Positive:** `get_certifications` and observation for an enrolled 40-acre
  organic application expose `acres: 40`, `feeCentsPaid: 120000`,
  `eligibleUnitsCap: 8000` and consumed/remaining units after a sale.
- **Negative:** with no premium units consumed the fields show cap 8000, used 0,
  remaining 8000; a non-certified application shows 0 used and a clear status.

### CER-10 — duplicate record evidence

- **Positive:** filing the same `{fieldId, day, yearIndex, kind}` twice returns a
  duplicate rejection, leaves `recordCount` at 1 and `recordsComplete` false
  until a distinct dated work order is filed.
- **Negative:** filing two records with different days/kinds (both corroborated
  by different completed work orders) succeeds and satisfies the annual
  requirement.

### CER-11 — transitional definition parity

- **Positive:** with a catalog row set lacking `organic_transitional`, enrolment
  via `certificationsWithTransitional` and `sell_spot`/`sell_elevator` resolution
  still agree (the transitional premium resolves).
- **Negative:** the shipped catalog's `organic` and `organic_transitional`
  definitions resolve identically before and after the fix (byte-identical
  definitions, no duplicate).

## Additional notes (not separate findings)

- Uncovered crop sales return `premiumPct: 0` without a `premiumWithheldReason`;
  an agent cannot tell "no certification" from "certified but crop not covered".
  Returning a reason when at least one application exists would be a small
  improvement.
- `lastAuditPassed` is only ever set `false` (incomplete-record audit) or `true`
  (reinstatement); a clean certified application with complete records is
  skipped by `auditCertificationsNight` and never stamped `true`.
- `assertCertifications` does not cross-check `feeCents`, `certifiedAt` or
  `recordCount` against the catalog/clock/records; reading paths re-derive status
  so the exposure is audit fidelity only.

## Out of scope

- FSA ARC/PLC eligibility (`fsaEligibility`) and CRP enrollment effects
  (`crpEnrollmentEffects`) are program-prompt scope.
- `organic_transitional`, welfare, grass-fed, local/CSA and pollinator-friendly
  have their own entity prompts; they are referenced here only to prove the
  `organic` path is not conflated with them.


## Implementation status (2026-12-31)

All open findings were implemented at the root cause and verified with targeted
regression tests in `tests/unit/entity-readiness/certifications-organic.test.ts`.
No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| CER-02 | Medium | **Implemented and verified** | `src/farmbench/engine/certifications.ts#certificationEligibleAcres` (new: covered-crop acreage from current stands, program base-acre fallback; livestock programs keep the farm-wide bound), `resolveCertificationSale` (cap clamped to covered-crop acres), `src/farmbench/tools/registry/certification.ts#apply_certification` (default/validate enrolment acres against covered-crop acreage; returns `eligibleAcres`). | `certifications-organic.test.ts` CER-02 tests: over-declared `acres: 40` rejected on a 16-covered-acre farm; fee derived as 48,000¢; sale cap on 16 covered acres; caller-selected covered acres still set the fee. |
| CER-03 | Low | **Implemented and verified** | `src/farmbench/engine/certifications.ts` module header and `certificationPremiumPct` doc comment now describe the sale-time record gate; the unused `saleUnits` option was already removed from the options type. | `certifications-grass-fed.test.ts` CER-21 (runtime `saleUnits` cannot change the premium); `certifications-organic.test.ts` exercises the record gate. |
| CER-07 | Medium | **Implemented and verified** | `src/farmbench/engine/certifications.ts#certificationExpectedRecords` and `#certificationRecordsComplete` both use `certificationLastRequiredRecordYear` and count from `application.startedAt.yearIndex`. | `certifications-organic.test.ts` CER-07: year-3 organic expects 4 records and completeness agrees; 4 dated records flip it true; 1 record stays false. |
| CER-08 | Low | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` sales credentials `enablingTool` now derives from `status` (`suspended` → `reinstate_certification`, `expired` → `apply_certification`, `certified && !recordsComplete` → `log_certification_record`, else `get_certifications`); `get_certifications` and `complianceRequirements` already used the same derived rule. | `certifications-organic.test.ts` CER-08: applying surface agrees on `get_certifications`; certified-incomplete → `log_certification_record`; suspended → `reinstate_certification`. |
| CER-09 | Low | **Implemented and verified** | `get_certifications` (`tools/registry/certification.ts`) and `buildObservation` (`engine/observe-views.ts`) publish `acres`, `feeCentsPaid`, `annualEligibleValueCents`, `eligibleValueUsedCents` and `eligibleValueRemainingCents` (null for livestock-product programs). | `certifications-organic.test.ts` CER-09: 40-acre organic shows 120,000¢ fee, 4,800,000¢ cap, 0 used; a sale consumes the disclosed used/remaining values. |
| CER-10 | Low | **Implemented and verified** | `src/farmbench/engine/certifications.ts#recordCertificationPractice` now counts `recordCount` only for evidence-bearing records; duplicate `(applicationId, fieldId|herdId, day, yearIndex)` evidence is refused and the handler returns `DUPLICATE_RECORD`. | `certifications-organic.test.ts` CER-10: bare call leaves `recordCount` 0; duplicate throws; `log_certification_record` returns `DUPLICATE_RECORD` and state is unchanged. |
| CER-11 | Low | **Implemented and verified** | All sale paths (`sell_spot`, `sell_direct`, `settle_specialty_contract`, `settle_elevator`, livestock `sell_product`) resolve through `certificationDefinitionsFor(context)` → `certificationsWithTransitional`. | `certifications-organic.test.ts` CER-11: a catalog without `organic_transitional` still prices the 9% transitional claim; shipped catalog has no duplicate ids. |

### Intentional behavior changes

- `apply_certification` now bounds/rejects `acres` by covered-crop acreage (fallback to farm total only when no covered acres exist, which then fails the practice gate).
- The premium eligibility cap is clamped to covered-crop acreage in `resolveCertificationSale`, so a hand-built or legacy over-declared application cannot inflate its cap.
- `recordCertificationPractice` no longer increments `recordCount` for a bare evidence-less call (all live callers already supply evidence).
- `tests/unit/entity-readiness/local-csa-certification.test.ts` expectations derive the cap from `certificationEligibleAcres` (the local_csa definition does not cover the opening winter_wheat acreage), matching the new eligible-acre cap rule.

### Notes on out-of-scope test failures

Running `tests/unit/engine/wave-i-certifications-programs.test.ts` reported three
pre-existing failures unrelated to this report (`PROGRAM_CONFLICT` on ARC/PLC
stacking, `PRACTICE_BEFORE_APPROVAL` on EQIP, and `record_ancillary_income`
payout math). They were not touched by this work.
