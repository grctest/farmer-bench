# Findings and fixes

Re-derived source-first on 2026-12-29 from the current `src/`, `lat.md/` and
catalog tree for `prompts/plan-prompt/program-05-eco-biodiversity.md`.

Fixed audit parameters: seed `eco-biodiversity-audit-20261229`, ruleset
`realism_v1`, difficulty `standard`, observability `full`, canonical standard
opening (F-001, 40 leased acres, no standing crop, 10,000,000¢ cash), 365-day
horizon. No fixed-seed dispatcher probe was executed in this pass; all findings
are **source-verified** unless labelled `committed-artifact`.

Finding IDs `EB-01`…`EB-12` are preserved from the prompt's audit lineage only
after re-deriving them from today's source; `EB-13`…`EB-17` are newly derived.

Severity counts: **Critical 1 · High 5 · Medium 8 · Low 3**.

- **EB-13 · Critical · open** — Practice evidence unsatisfiable; no verification can succeed
- **EB-01 · High · open** — Same field-year can be paid twice through two records
- **EB-06 · High · open** — Stacking/duplicate guards compare `startedYearIndex` only
- **EB-07 · High · open** — One habitat acre backs pollinator-friendly certification and a biodiversity credit
- **EB-14 · High · open** — No land-use separation; a cropped field earns `habitat_strip` credits
- **EB-05 · High · open** — Caller-declared measurement uncertainty drives credits
- **EB-02 · Medium · open** — `remote_sensing` is advisory and `third_party` verification is never read
- **EB-03 · Medium · open** — Season enrollment silently converts the 5-year catalog term to 1 year
- **EB-04 · Medium · open** — Settled marker is permanent; a multi-year record cannot settle later years
- **EB-08 · Medium · open** — Observation/deadline next tool is always settle; required actions unpublished
- **EB-09 · Medium · open** — Annual enrollment accepts over-field acreage and defers the practice gate
- **EB-10 · Medium · open** — A failed verify is terminal for the crop year with no retry
- **EB-15 · Medium · open** — `cropId` is not persisted or bound to the field stand
- **EB-16 · Medium · open** — Re-verification does not check contract-term expiry
- **EB-11 · Low · open** — `lat.md` says NAV is net of the registry fee; code does not subtract it
- **EB-12 · Low · open** — Biodiversity price/rate outside source calibration
- **EB-17 · Low · open** — Observation catalogue omits measurement/verification/permanence and the season option

## EB-13 — Critical — Practice evidence is unsatisfiable through the public tool surface

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`
  (line 325, the `corroborated` mapping at line 368) and
  `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (line 599);
  `src/farmbench/engine/operations-log.ts#autoLogEntryForWorkOrder` (line 92),
  `#recordCompletedWorkOrder` (line 157), `#fileOperationsLog` (line 206).
- **Reality:** A completed `plant` work order (the required action for
  `habitat_strip`) is auto-logged with `filedByAgent: false`
  (`autoLogEntryForWorkOrder`, line 115). `fileOperationsLog` refuses any
  attempt to file a recordable action against that order: no `workOrderId` →
  `NO_WORK_EVIDENCE`, existing entry → `ALREADY_FILED`. The eligibility mapper
  copies `filedByAgent` through, and `evaluatePracticeEvidence` keeps only
  `filedByAgent === true` entries. Result: `enroll_ecosystem_market_season`
  always returns `FIELD_PRACTICE_INELIGIBLE` and `verify_ecosystem_credits`
  always returns `REJECTED` with `no_filed_practice:habitat_strip` for a real
  completed habitat planting. No credit can be verified, settled or booked to
  NAV.
- **Committed-artifact corroboration (not executed):**
  `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts:268-300` and
  `tests/unit/engine/ecosystem-settlement-once.test.ts:50-68` file recordable
  `plant` evidence without a work order and expect `OK`; the current
  `fileOperationsLog` returns `NO_WORK_EVIDENCE`.
- **Fix (recommended):** In `ecosystemFieldPracticeEligible`, treat a
  work-order-corroborated log entry as filed evidence, matching the sibling gate
  `ecosystemEvidenceValid#corroboratedPracticeAction`:
  ```ts
  filedByAgent: true, // the completed work order is the source of truth
  ```
  (Alternatively, in `fileOperationsLog`, replace a machine-filed
  `filedByAgent:false` entry for the same `workOrderId` with the operator entry
  instead of returning `ALREADY_FILED`.)
- **Positive regression:** complete a `plant` order on F-001 via the scheduler
  (auto-log entry present, `filedByAgent:false`), then call
  `enroll_ecosystem_market_season` → `OK`; call `verify_ecosystem_credits` with
  `{recordId, fieldId:'F-001', loggedActions:['plant'], practice:'habitat_strip'}`
  → `OK`, `status:'verified'`.
- **Negative regression:** verify with `loggedActions:['plant']` on a field with
  no completed plant order → `REJECTED` with `invalid_evidence`; file a
  free-text unbound note → it never satisfies the practice gate.

## EB-01 — High — Same field-year can be paid twice through two records

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey`
  (line 573); `src/farmbench/tools/registry/advanced-systems.ts`
  `settle_ecosystem_credits` (line 2457).
- **Reality:** the once key embeds `record.id`, so two records claiming the same
  field-year get two distinct keys and both settle. `settle_ecosystem_credits`
  checks only CRP conflict, not `ecosystemStackingConflict`. With EB-06
  unusable as a guard, two active records can coexist (see EB-06) and both
  settle; `ecosystemCreditsNavCents` also counts both because it applies the
  same record-scoped key.
- **Fix:** key the once guard on the claim, not the record:
  ```ts
  export function ecosystemSettlementOnceKey(record, yearIndex = record.lastVerificationYearIndex ?? record.startedYearIndex): string {
    return record.fieldId === undefined || yearIndex === undefined
      ? `ecosystem:${record.id}:na`
      : `ecosystem:${record.fieldId}:${yearIndex}`;
  }
  ```
  and add `ecosystemStackingConflict((state.ecosystemMarkets?.records ?? []).filter((c) => c.id !== record.id), record.fieldId ?? '', claimYear)` to `settle_ecosystem_credits` before posting.
- **Positive regression:** two verified records for F-001 in the same claim year
  (constructed in state) → the first `settle_ecosystem_credits` returns `OK`, the
  second returns `ALREADY_SETTLED`; `ecosystemCreditsNavCents` counts one.
- **Negative regression:** a second record for a *different* field-year on the
  same field (field-year 1 after a field-year 0 settlement) still settles and
  counts in NAV.

## EB-06 — High — Stacking and duplicate guards compare the start year only

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict`
  (line 398) and `#ecosystemEnrollmentDuplicate` (line 412); callers at
  `verifyEcosystemCreditsForYear` (line 689) and
  `verifyEcosystemCreditsFromState` (line 815).
- **Reality:** both guards match `record.startedYearIndex === yearIndex`. A
  five-year `eco-biodiversity` record enrolled in year 0 is invisible to a
  year-1 claim on the same field, so `enroll_ecosystem_market` and verification
  accept a second overlapping program/record (this is what makes EB-01
  reachable).
- **Fix:** treat a record as occupying any year in its term:
  ```ts
  function ecosystemRecordCoversYear(record, yearIndex, day = 1): boolean {
    if (!ecosystemRecordActive(record)) return false;
    if (record.startedYearIndex > yearIndex) return false;
    return !ecosystemRecordExpired(record, yearIndex, day);
  }
  ```
  use it in both guards, and pass the claim's `(yearIndex, day)` rather than
  `state.clock.yearIndex` at verify/settle.
- **Positive regression:** with an active year-0 five-year `eco-biodiversity`
  record on F-001, a year-1 `eco-water-quality` enrollment or verification on
  F-001 returns `PROGRAM_CONFLICT`.
- **Negative regression:** after the record expires (or is cancelled), a year-1
  enrollment on F-001 is accepted.

## EB-07 — High — One habitat acre backs both pollinator-friendly certification and a biodiversity credit

- **Owner:** `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`
  (line 423) and `#certificationPracticeReady` (line 514).
- **Reality:** `certificationHabitatWorkRecorded` returns `true` when any active
  ecosystem record has a practice containing `habitat` (only `habitat_strip`
  exists) on a covered crop's field. Applying `pollinator_friendly` therefore
  passes on the same habitat acres that are being paid the biodiversity
  `habitat-acre-year` credit — the exact double-dipping the prompt forbids. The
  free-text branch (`entry.action` contains `habitat`, no work-order binding) is
  also weaker than the stated "state-derived work" contract.
- **Fix:** do not treat an ecosystem-market record as certification evidence;
  require an independent certification practice record bound to a completed work
  order, and/or reject a `pollinator_friendly` application when a covered field
  has an active ecosystem record whose practice is `habitat_strip`. Add the
  conflict to `certificationPracticeReady`'s pollinator branch.
- **Positive regression:** a pollinator-friendly application on a field whose
  only habitat evidence is an active `eco-biodiversity` record is refused with a
  specific conflict reason.
- **Negative regression:** a field with independently recorded pollinator work
  (certification record + completed work order) still qualifies for the
  certification premium.

## EB-14 — High — No land-use separation; a fully cropped field earns habitat-strip credits

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`
  (line 325), `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`
  (`habitat_strip: ['plant']`), and `#ecosystemEnrollmentRecord` (line 188).
- **Reality:** `habitat_strip` accepts any completed `plant` on any eligible-crop
  field, and nothing removes those acres from crop production. An agent can
  plant and harvest the whole 40-acre `F-001` corn field and still enroll all 40
  acres as `habitat_strip`, earning 2200¢/acre-year of credits on land that is
  still in commercial production. This is economically exploitable once EB-13
  is fixed.
- **Fix:** require a dedicated habitat-strip practice (e.g. a work order/action
  that converts and removes the enrolled acres from cropping for the term) and
  persist the habitat acreage so sale/plant gates refuse double use; at minimum,
  subtract enrolled habitat acres from plantable/insurable acreage.
- **Positive regression:** enroll 40 acres as `habitat_strip` on F-001, then a
  `plant` order for 40 acres is refused or capped to the non-habitat balance.
- **Negative regression:** a field with no habitat conversion still allows the
  normal crop plant; existing pre-enrollment crops do not block a documented
  conversion.

## EB-05 — High — Caller-declared measurement uncertainty drives credits

- **Owner:** `src/farmbench/tools/registry/programs.ts` season handler (line
  1619), `src/farmbench/tools/registry/advanced-systems.ts` annual handler (line
  2207), `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord`
  (line 188).
- **Reality:** both enrollment tools accept caller `measurementUncertaintyPct`
  (clamped 0..100 / validated) and persist it on the record; verification then
  uses `record.measurementUncertaintyPct ?? 0`. A caller can always pick 0% and
  receive full credits; the only automatic penalty is the 5% remote-sensing
  advisory (EB-02). Nothing derives uncertainty from persisted measurement data.
- **Fix:** do not accept caller uncertainty on enrollment; derive it from
  persisted evidence (imagery noise/cloud confidence, soil test count) in
  `ecosystemImageryEvidence`/`ecosystemSoilTestEvidence` and use that value in
  `verifyEcosystemCreditsForYear`. Echo the ignored argument.
- **Positive regression:** enrolling with `measurementUncertaintyPct: 0` and no
  imagery produces `measurementAdvisory:true` and at least 5% uncertainty.
- **Negative regression:** with a fresh low-cloud imagery order the derived
  uncertainty is lower than 5% and retained on the record.

## EB-02 — Medium — `remote_sensing` is advisory and `third_party` verification is never read

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceKind`
  (line 476), `#ecosystemImageryEvidence` (line 498),
  `#verifyEcosystemCreditsForYear` (line 651 `advisory`).
- **Reality:** the `eco-biodiversity` row declares `measurement: remote_sensing`
  and `verification: third_party`. Missing imagery does not reject a claim — it
  just floors uncertainty at 5% and sets `measurementAdvisory`. No code reads
  `program.verification`; a third-party attestation/audit record is never
  required or checked (the literal exists only in `catalog/schemas.ts:1334`).
- **Fix:** for a `remote_sensing` program require a fresh current-year imagery
  order (reject with a specific `missing_remote_sensing` code when absent), and
  for `third_party` require a persisted accountant/inspector artifact or
  inspection outcome before `status:'verified'`.
- **Positive regression:** `eco-biodiversity` verification with no fresh imagery
  returns `REJECTED` with `missing_remote_sensing` and no credits.
- **Negative regression:** a fresh imagery order + recorded third-party
  attestation verifies normally.

## EB-03 — Medium — Season enrollment silently converts the 5-year catalog term to 1 year

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`
  (line 79), `#ecosystemShortTermProgram` (line 104),
  `#ecosystemEnrollmentRecordForSeason` (line 638); observation
  `observe-views.ts#ecosystemProgramCatalogue` (line 122).
- **Reality:** the catalog term is 5 years and `permanence_years` is 5. The
  season enrollment tool forces `contractYears = 1`, so
  `permanenceYears = min(5,1) = 1` and `endsYear = year+1`. The published
  observation catalogue only shows `contractYears: 5`; the season option and its
  1-year permanence are not disclosed, so an agent cannot see that using the
  only in-season path downgrades the permanence term by 5×.
- **Fix:** publish the short-term option in `ecosystemProgramCatalogue`
  (`seasonOptionYears: 1`, `permanenceYears`), or preserve the catalog
  `permanenceYears: 5` on the record while shortening only the contract term
  (decouple `permanenceYears` from `contractYears` in `ecosystemEnrollmentRecord`).
- **Positive regression:** a season record's observation terms show the
  effective 1-year term and the 5-year permanence obligation (or the catalog
  shows both options before enrollment).
- **Negative regression:** annual enrollment still shows 5-year contract and 5-year
  permanence.

## EB-04 — Medium — Settled marker is permanent; a multi-year record can never settle a later year

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled`
  (line 516), `#verifyEcosystemCredits` (line 591),
  `#verifyEcosystemCreditsForYear` (line 651).
- **Reality:** `ecosystemSettlementMarker` sets `settledYearIndex`, `settledDay`
  and `note: 'credits settled'`. Re-verification spreads the prior record and
  never clears those fields (or the note). In year 1 the re-verified record still
  reads `ecosystemCreditsSettled === true`, so `settle_ecosystem_credits` returns
  `ALREADY_SETTLED`, `expireEcosystemRecordsForState` skips it, and
  `ecosystemCreditsNavCents` excludes it. The five-year contract can therefore pay
  at most one year.
- **Fix:** store the settlement marker per verification year (e.g.
  `settledVerificationYearIndex`) and compare it to
  `lastVerificationYearIndex` in `ecosystemCreditsSettled`, or clear the marker
  fields when a new-year verification succeeds; keep the ledger once key as the
  durable guard.
- **Positive regression:** verify in year 0 → settle → advance to year 1 and
  re-verify with fresh evidence → `settle_ecosystem_credits` returns `OK` and NAV
  reflects the new year's credit.
- **Negative regression:** re-calling settle for the same verification year
  returns `ALREADY_SETTLED`.

## EB-08 — Medium — Observation/deadline next tool is always settle; required actions unpublished

- **Owner:** `src/farmbench/engine/observe-views.ts` ecosystem slice (line 2674,
  `enablingTool` at 2714), `src/farmbench/engine/observe-alerts.ts` (line 1256,
  deadline at 1268), `src/farmbench/engine/observe-views-slices.ts`
  (`SALES_SLICE_CHAR_BUDGET = 900`, prune order includes `ecosystem`).
- **Reality:** every record row publishes `enablingTool: 'settle_ecosystem_credits'`
  and every non-expired record gets an `ecosystem_contract_end` deadline naming
  the same tool. An `enrolled` record is pointed at a tool that returns
  `NOT_VERIFIED`; the required action list (`requiredActionsForPractice`) is not
  published anywhere the agent can read. In addition, the `ecosystem` slice is
  12th in the monthly prune order and is silently deleted whenever the sales
  projection exceeds 900 chars.
- **Fix:** derive `enablingTool` and the deadline tool from record status
  (`enrolled`/`rejected` → `verify_ecosystem_credits`, `verified` →
  `settle_ecosystem_credits`, `expired` → `enroll_ecosystem_market`), publish
  `requiredActions` on the record row, and move `ecosystem` above the prune floor
  or floor the slice.
- **Positive regression:** an enrolled record's observation row names
  `verify_ecosystem_credits`, a verified record names `settle_ecosystem_credits`,
  and `requiredActions: ['plant']` is present.
- **Negative regression:** an expired/settled record emits no next-action
  deadline; an unknown-practice record does not advertise verify.

## EB-09 — Medium — Annual enrollment accepts over-field acreage and defers the practice gate

- **Owner:** `src/farmbench/tools/registry/advanced-systems.ts`
  `enroll_ecosystem_market` (lines 2150-2165); compare season handler
  `programs.ts:1564-1576`.
- **Reality:** the annual handler filters eligibility reasons down to
  `['no_field','unknown_field']`, then only `ecosystemEnrollmentRecord` (which
  never compares to `field.acres`) runs. An agent can enroll 10,000 acres on the
  40-acre F-001, pay the fee, and only be rejected later at verification with
  `acres_exceed_field`. The season handler refuses all eligibility failures, so
  the two published tools enforce opposite ordering rules for the same action.
- **Fix:** keep the annual "enroll before practice" behaviour if intended, but
  always refuse `acres_exceed_field`, and document the ordering difference in both
  descriptions and the observation; or make the season handler mirror the annual
  pending-evidence behaviour.
- **Positive regression:** annual enroll with `acres > field.acres` returns
  `FIELD_PRACTICE_INELIGIBLE`/`VALIDATION_ERROR` and posts no fee.
- **Negative regression:** annual enroll with `acres == field.acres` and pending
  practice returns `OK` with `pendingEvidence`; season enroll after completed
  work returns `OK`.

## EB-10 — Medium — A failed verification is terminal for the crop year

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`
  (lines 785-800, 818-840).
- **Reality:** an `invalid_evidence` or claim failure persists
  `status: 'rejected'` **and** `lastVerificationYearIndex = state.clock.yearIndex`.
  The next call sees `reVerifiable === false` and returns `record_not_active`,
  so one malformed/early verify bricks the paid enrollment for the whole season
  with no recovery path.
- **Fix:** do not stamp `lastVerificationYearIndex` on retryable validation
  failures (missing evidence, `acres_exceed_field`, transient conflict); leave
  `status: 'enrolled'` so a corrected call can succeed. Reserve the terminal
  rejection for irreversible conditions.
- **Positive regression:** verify with `loggedActions: []` → `REJECTED`; file the
  evidence and verify again → `OK` / `verified`.
- **Negative regression:** an explicit `cancel_ecosystem_enrollment` followed by
  verify still returns `record_not_active`.

## EB-15 — Medium — `cropId` is not persisted or bound to the field stand

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord`
  (line 188) and `EcosystemMarketRecordState` (`state/advanced-systems-state.ts:298`).
- **Reality:** `cropId` is only checked against `program.eligible_crop_ids` at
  enrollment; it is not stored on the record and not compared to the field's
  actual stand at enrollment or verification. A field with no eligible crop can
  enroll by naming `corn`; verification cannot re-check.
- **Fix:** persist `cropId` on the record and require it to match the field's
  current stand (or documented habitat state) at enrollment and verification.
- **Positive regression:** enrolling `corn` on a field with an `alfalfa` stand
  for `eco-biodiversity` (eligible crops include both) is refused if the program
  requires the matching crop, and a field with no stand is refused or requires
  the habitat conversion record.
- **Negative regression:** enrolling the matching crop succeeds.

## EB-16 — Medium — Re-verification does not check contract-term expiry

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`
  (line 758) and `#verifyEcosystemCreditsForYear` (line 651).
- **Reality:** neither gate calls `ecosystemRecordExpired`. A verified record at
  its `endsYearIndex/endsDay` can still be re-verified in the end year before the
  Night sweep transitions it to `expired`, issuing an extra year of credits
  beyond the contract term.
- **Fix:** call `ecosystemRecordExpired(record, state.clock.yearIndex, state.clock.day)`
  at the top of `verifyEcosystemCreditsFromState` and reject with
  `record_not_active` / `contract_expired`.
- **Positive regression:** verifying a record on/after `endsDay` returns
  `REJECTED` with `contract_expired`.
- **Negative regression:** verifying one day before `endsDay` still succeeds.

## EB-11 — Low — NAV doc drift on the registry fee

- **Owner:** `lat.md/marketing-channels.md` "Ecosystem markets" vs
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (line 1085).
- **Reality:** the doc says `ecosystemNavCents` counts verified records "net of
  the registry fee"; the code explicitly does not subtract it (the comment says
  the fee was already paid in cash and must not be double-counted).
- **Fix:** correct `lat.md` to describe the receivable at full credit value, or
  subtract the fee if that is the intended policy (and add a matching ledger
  contra).
- **Positive regression:** the documentation matches the engine valuation on a
  verified record.
- **Negative regression:** the NAV reconciliation still balances after settlement.

## EB-12 — Low — Biodiversity price/rate outside source calibration

- **Owner:** `src/farmbench/catalog/source-register.ts` (only
  `ecosystem-carbon-credit-price-cents` and
  `ecosystem-average-registry-fee-cents-acre` registered) and
  `src/farmbench/catalog/data/ecosystem-markets/programs.json`
  (`credit_price_cents: 2200`, rate 1).
- **Reality:** the biodiversity credit price and the biodiversity per-acre-year
  rate have no `SOURCE_REGISTER` row or calibration band.
- **Fix:** add source rows and calibration bands for the biodiversity price and
  rate (and the programs' `contract_years`/`permanence_years` if they are
  treated as calibrated terms).
- **Positive regression:** provenance coverage reports the biodiversity price and
  rate as tracked authorities.
- **Negative regression:** adding a fourth program without registration fails the
  coverage check.

## EB-17 — Low — Observation catalogue omits measurement/verification/permanence

- **Owner:** `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue`
  (line 122).
- **Reality:** the observation returns `contractYears: 5` only; it omits
  `measurement`, `verification`, `permanenceYears` and the season short option,
  so an agent cannot discover the `remote_sensing` + `third_party` obligations
  or the term conversion before committing.
- **Fix:** add these fields to the catalogue row and the `ecosystemPrograms`
  observation type.
- **Positive regression:** the observation row for `eco-biodiversity` includes
  `measurement: 'remote_sensing'`, `verification: 'third_party'`, and
  `permanenceYears: 5`.
- **Negative regression:** programs with missing optional terms still serialize
  without inventing values.

## Notes

- No source, test, catalog, config or `lat.md/` file was modified during this
  audit.
- No runtime dispatcher probe was executed; every runtime claim above is a
  source-derived inference, and none is stated as runtime success.


## Implementation status

Post-fix verification on 2027-01-01. Every finding is **Implemented and
verified**; no finding is blocked. Evidence is targeted `bun test` runs listed
in [verification.md](verification.md).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| EB-13 | Critical | Implemented and verified | `engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` (work-order-corroborated entries map to `filedByAgent: true`); `engine/operations-log.ts#fileOperationsLog` upgrades a machine-filed entry instead of `ALREADY_FILED` | `tests/unit/engine/ecosystem-settlement-once.test.ts` ("completed field work enrolls, verifies and auto-settles"), `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` (enroll → verify → settle) |
| EB-01 | High | Implemented and verified | `engine/ecosystem-markets.ts#ecosystemSettlementOnceKey` keyed on field-year (no record id); settlement/Night/NAV all share the key; settle refuses a second record on the same field-year via `hasLedgerOnceKey` | `ecosystem-markets-supply-shocks.test.ts` ("one field-year settles at most once across two records"), `entity-readiness/programs-eco-biodiversity.test.ts` (once key equality) |
| EB-06 | High | Implemented and verified | `engine/ecosystem-markets.ts#ecosystemRecordCoversYear` used by `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` (term coverage + day-aware end) | `agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts` F5; `programs-eco-biodiversity.test.ts` (multi-year block at year 1) |
| EB-07 | High | Implemented and verified | `engine/certifications.ts#certificationHabitatWorkRecorded` no longer reads ecosystem records (agent-filed habitat log + completed field work); new `#certificationEcosystemHabitatConflict` added to the pollinator branch of `#certificationPracticeReady` | `entity-readiness/certifications-pollinator.test.ts` (ecosystem record refused; independent work allowed), `programs-eco-biodiversity.test.ts` |
| EB-14 | High | Implemented and verified | New `engine/ecosystem-markets.ts#ecosystemHabitatAcres`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder` and `tools/registry-work-order-harvest.ts` refuse `FIELD_OCCUPIED` while an active habitat record covers the field | `programs-eco-biodiversity.test.ts` (plant refused, no record → clear) |
| EB-05 | High | Implemented and verified | Enrollment handlers ignore caller `measurementUncertaintyPct` (echoed in `ignoredArgs`); new `ecosystemMeasurementUncertaintyPct` derives uncertainty from imagery confidence / soil-test multiplier / model default; state verifier uses it | `enh-slice-15b.test.ts` (caller value ignored; derived 2.5% from 0.9 confidence), `programs-eco-biodiversity.test.ts` |
| EB-02 | Medium | Implemented and verified | `verifyEcosystemCreditsFromState` now requires a fresh current-year imagery order (`missing_remote_sensing`) for remote-sensing programs and a persisted PASS field inspection outcome for `third_party` programs (`missing_third_party_verification`); verify tool maps those to `order_imagery` / `verify_field` | `enh-slice-15b.test.ts`, `programs-eco-biodiversity.test.ts`, updated F1/F3/COEF-05 tests supply the inspection outcome |
| EB-03 | Medium | Implemented and verified | `ecosystemEnrollmentRecord` carries catalog `permanenceYears` independent of the contract term; `ecosystemProgramCatalogueRows` publishes `seasonContractYears` and `permanenceYears` | `programs-eco-biodiversity.test.ts` (season record 1-year term, 5-year permanence), `crp-carbon-double-dip.test.ts` (observation permanence = 10 for carbon) |
| EB-04 | Medium | Implemented and verified | `verifyEcosystemCredits` drops a prior-year settlement marker (`clearPriorSettlementMarker`) so a later contract year can verify and settle again | `programs-eco-biodiversity.test.ts` ("a year-1 verification clears the prior-year settlement marker") |
| EB-08 | Medium | Implemented and verified | `observe-views.ts` ecosystem slice derives `enablingTool` from status, publishes `requiredActions`; `observe-alerts.ts` deadline tool follows status; sales slice budget is 12,000 chars | `agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts` F3 |
| EB-09 | Medium | Implemented and verified | Annual enrollment handler now refuses all eligibility failures (including `acres_exceed_field`) before charging a fee | `agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts` F4 |
| EB-10 | Medium | Implemented and verified | `verifyEcosystemCreditsFromState` leaves the record enrolled on retryable evidence failures instead of latching `rejected` | `agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` COEF-05, `w9-environmental-externalities.test.ts` (updated: invalid evidence stays enrolled) |
| EB-15 | Medium | Implemented and verified | `ecosystemEnrollmentRecord` persists `cropId`; `cropStandConflicts` binds the claim to the field stand | `agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts` F7 |
| EB-16 | Medium | Implemented and verified | `verifyEcosystemCreditsFromState` rejects an expired contract with `contract_expired` before re-verification | `programs-eco-biodiversity.test.ts` |
| EB-11 | Low | Implemented and verified | `lat.md/marketing-channels.md` corrected: registry fee is a sunk cash cost, not netted from the NAV receivable | doc matches `ecosystemNavCents` |
| EB-12 | Low | Implemented and verified | `catalog/source-register.ts` registers the biodiversity credit price and rate bands | `agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts` F9 |
| EB-17 | Low | Implemented and verified | `ecosystemProgramCatalogueRows` + observation `ecosystemPrograms` type publish `measurement`, `verification`, `permanenceYears`, `earlyExitClawbackMultiplier`, `seasonContractYears`, `requiredActions` | `programs-eco-biodiversity.test.ts` (catalogue + observation) |

### Additional defect found and fixed in the same scope

- **Season enrollment schema was missing its argument surface.** The
  `enroll_ecosystem_market_season` exported schema only declared `recordId` and
  `measurementUncertaintyPct`; dispatcher validation rejected
  `programId`/`fieldId`/`cropId`/`practice`/`acres` with 422-style
  `unsupportedArgs`, making the only in-season path unreachable. Fixed in
  `src/farmbench/tools/input-schema-fallbacks.ts`
  (`TOOL_ARG_KEYS_BY_NAME.enroll_ecosystem_market_season` derives from the
  annual tool's keys). Verified by `enh-slice-15b.test.ts` (season tool calls
  now pass dispatcher validation).

### Intentional behavior changes

- Measurement uncertainty is no longer caller-supplied: enrollment echoes
  `ignoredArgs: ['measurementUncertaintyPct']` and verification derives the
  band from persisted imagery confidence / soil-test quality / model default.
- `permanenceYears` on an enrollment is the catalog obligation, independent of
  the shortened one-season contract term (a one-season carbon record now keeps
  the 10-year permanence obligation, so early exit still claws back).
- A malformed evidence call no longer latches a record as `rejected`; it remains
  `enrolled` and retryable.
- A remote-sensing program without fresh imagery and a `third_party` program
  without a passing field inspection are now rejected rather than accepted with
  an advisory penalty.
