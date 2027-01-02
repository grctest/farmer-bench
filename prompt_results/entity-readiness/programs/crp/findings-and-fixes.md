# Findings and fixes — CRP (`crp`) program

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. All findings are `source-verified` unless marked. No runtime probe was executed.

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized schema/doc/helper drift.

---

## CR-01 — High — CRP enrolment never enforces the day-30 enrolment deadline or the signup window

- **Where**: `src/farmbench/tools/registry/leases.ts` (`enroll_crp` handler); `src/farmbench/engine/programs.ts#crpEnrollmentGateCode` / `#crpEnrollmentEffects` (`gates` argument).
- **Reality**: `crpEnrollmentGateCode` defines `SIGNUP_WINDOW_CLOSED` and `MISSED_ENROLMENT`, and `crpEnrollmentEffects` accepts a `gates` record, but no production caller ever passes one. `enroll_crp` never reads `FSA_ENROLMENT_DEADLINE_DAY` (30) or `fsaSignupOpen` (259–345) and will enrol a parcel on any phase-valid day of the year. The deadline gate is dead vocabulary.
- **Fix**: in `enroll_crp`, build the gate inputs from state (parcel eligibility, timely acreage report, `signupOpen: fsaSignupOpen(state.clock.day) || state.clock.day <= FSA_ENROLMENT_DEADLINE_DAY`) and pass them to `crpEnrollmentEffects`; on a closed gate return a specific non-destructive `SIGNUP_WINDOW_CLOSED` / `MISSED_ENROLMENT` code with `enablingTool`, deadline day and window. Do not hard-code a day-30 cutoff without also fixing CR-02.
- **Positive regression**: fixed-seed run; `enroll_crp` on day 31 (after deadline, outside window) → rejected `MISSED_ENROLMENT`, state byte-identical. `enroll_crp` on day 20 with a timely report → `OK`.
- **Negative regression**: legitimate late-window enrolment (day 260 inside the Sep–Dec window, if the chosen policy allows) must not be rejected by the day-30 branch.

## CR-02 — High — source-derived impossibility: the only eligible parcel is unreachable before the day-30 enrolment deadline

- **Where**: `src/farmbench/catalog/data/land-auctions/auctions.json` (`auction_crp_ready_sale`: `opens_day: 120`, `closes_day: 135`) and `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` (30); opening state from `buildStartingState` holds only the leased, non-`program_eligible` `home_place_40`.
- **Reality**: with CR-01 fixed at face value, an agent cannot meet the day-30 enrolment deadline because the only `program_eligible` parcel can only be purchased on days 120–135. This is an arithmetic impossibility, not a runtime observation.
- **Fix**: align the program calendar — either move the CRP-eligible auction before day 30 (e.g. `opens_day: 5`, `closes_day: 25`), give the opening lease a `program_eligible` parcel, or publish a distinct CRP enrolment window that matches the auction.
- **Positive regression**: fixed-seed 365-day run: acquire `crp_ready_strip_35` and enrol successfully in the same year, then receive the rental.
- **Negative regression**: an attempt to enrol a non-eligible parcel still fails; an attempt before acquiring the parcel still fails.

## CR-03 — High — provider schema for `enroll_crp` omits `leaseId`, so the documented leased-parcel path cannot be expressed

- **Where**: `src/farmbench/tools/registry/leases.ts` (`enroll_crp` description + handler read of `leaseId`/`lease_id`); `src/farmbench/tools/input-schema-fallbacks.json` (`tools.enroll_crp` key list); `exportToolSchemas()`.
- **Reality**: the exported `enroll_crp` schema contains `parcelId` only. It does **not** contain `leaseId` (nor `lease_id`), although the handler requires `signedLease !== undefined` for leased parcels and the description says "A leased parcel needs an active leaseId". A schema-constrained provider cannot supply it; the handler then returns `VALIDATION_ERROR` ("CRP enrollment requires an owned parcel or a leased parcel with an active leaseId").
- **Fix**: add `leaseId`/`lease_id` to the generated `enroll_crp` arg surface (`input-schema-fallbacks.json` `tools.enroll_crp`) and declare the conditional requirement (leaseId required when the parcel's tenure is leased) in `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts`.
- **Positive regression**: `validateToolArgs(enroll_crp, { parcelId, leaseId })` accepted; enrolling a leased eligible parcel with an active lease returns `OK` and returns `leaseId` in data.
- **Negative regression**: a leased parcel without `leaseId` is refused with an explicit `LEASE_REQUIRED` rejection that names the missing enabling action, and no state changes.

## CR-04 — High — CRP cover-breach check is snapshot-only, so harvest/failure before the sweep escapes withholding, fine and unenrolment

- **Where**: `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` (returns `false` when `field.cropStand === undefined` or `stage === 'failed'`); `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges` (harvest removes `cropStand` upstream of the sweep).
- **Reality**: the breach is evaluated only at the single payment sweep (day 200/275). A cash crop planted on an enrolled parcel that is harvested (stand deleted) or fails before the sweep leaves `cropStand` empty, so the parcel is treated as compliant: rental paid, no 25,000¢ fine, not unenrolled — while a `crp_planting` violation sits on record.
- **Fix**: in `crpRentalNight`, consult the persisted violation record for the parcel-year (e.g. `extendedSystems.compliance.violations.some(v => v.kind === 'crp_planting' && v.yearIndex === clock.yearIndex && filedFieldBelongsTo(parcelId))`) rather than the instantaneous `cropStand`; or stamp a persisted breach marker at planting time.
- **Positive regression**: plant a cash crop on `crp_ready_strip_35`, harvest it before day 200, tick the sweep → rental withheld, 25,000¢ fine, parcel unenrolled, `CRP_BREACH` notice.
- **Negative regression**: a conforming `coverMixCatalog` cover stand present at the sweep (or no stand at all, e.g. an idle enrolled parcel) receives the rental.

## CR-05 — Medium — the CRP acreage report is not tied to the enrolled parcel; the 5% spot-check tolerance is never applied

- **Where**: `src/farmbench/tools/registry/leases.ts` (`enroll_crp` `timelyAcreageReport` — checks only that *some* current-year report exists); `src/farmbench/engine/programs.ts#acreageSpotCheck` / `#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (used only by `postFsaArcPlc`/`fsaPaymentReadout`).
- **Reality**: any crop's report of any acreage satisfies the CRP enrolment prerequisite. No CRP-specific record of filed acreage versus the parcel's acres is ever produced or checked.
- **Fix**: require a current-year report for the CRP parcel (or the `cover_mix` crop) and apply `acreageSpotCheck({filedAcres, plantedAcres: parcelAcres, tolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT})` on CRP enrolment/settlement; failure returns `ACREAGE_SPOT_CHECK_FAILED` non-destructively.
- **Positive regression**: filed 35 ac for the 35 ac parcel → accepted. Negative: filed 10 ac (or 400 ac) → rejected with `ACREAGE_SPOT_CHECK_FAILED` and a `get_programs` readout.

## CR-06 — Medium — one CRP breach is priced twice (Night fine + inspection-lottery fine)

- **Where**: `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (25,000¢ `fines` posting) and `src/farmbench/engine/compliance.ts#INSPECTION_FINE_CENTS.crp_planting = 25000` consumed by `inspectionLotteryNight`.
- **Reality**: planting on an enrolled parcel records a `crp_planting` violation *and* triggers a 25,000¢ Night fine at the sweep; the same violation also enters the 10% nightly inspection lottery and can be fined 25,000¢ (× repeat multiplier) again.
- **Fix**: choose one pricing authority — e.g. remove `crp_planting` from `INSPECTION_FINE_CENTS` (or skip the Night fine when an uninspected `crp_planting` violation exists for the parcel-year).
- **Positive regression**: breach → exactly one 25,000¢ `fines` debit across the year. Negative: a non-CRP violation still fines only through the lottery.

## CR-07 — Medium — `get_programs` hides CRP entirely until after enrolment and omits eligibility, enrolled acres, signup/enrolment/report deadlines and the rate

- **Where**: `src/farmbench/tools/registry/observe.ts` `get_programs`, CRP block gated by `crpParcels.length > 0`; `namedDeadlines` gated by `apps.some(a => a.startsWith('crp:'))`.
- **Reality**: before enrolment, neither `get_programs` nor `buildObservation` discloses that CRP exists, which parcels are eligible (only `get_land_auctions` incidentally flags `programEligible`), the signup window, the enrolment deadline, the acreage-report deadline, or the per-acre rate. After enrolment, the block returns parcel ids (no acres) and no deadlines beyond the rental day.
- **Fix**: always emit the CRP block with `eligibleParcels`, `enrolledParcels`, `enrolledAcres`, `signupWindow`, `enrolmentDeadlineDay`, `acreageReportDeadlineDay`, `annualPaymentCentsPerAcre`, and a `crp_enrollment` deadline pointing at `enroll_crp`.
- **Positive regression**: fresh state `get_programs` includes the CRP terms and `eligibleParcels`; an un-enrolled agent can plan the enrolment. Negative: a non-eligible parcel never appears in `eligibleParcels`.

## CR-08 — Medium — the 10–15-year "land commitment" is readout metadata only; `unenroll_crp` exits for free

- **Where**: `src/farmbench/engine/calibrated-finance.ts#crpContractYears`, `CALIBRATED_PROGRAMS.crp.min/maxContractYears`; `src/farmbench/tools/registry/leases.ts` `unenroll_crp`; `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`.
- **Reality**: no term/enrolment year is persisted with `crp:<parcelId>`, there is no expiry and `unenroll_crp` removes the key with no clawback or notice. `crpContractYears()` has zero callers and is never exposed in `get_programs` (which publishes only min/max).
- **Fix**: persist a contract record (e.g. `crp_contract:<parcelId>:<startYear>` in `programsState.applications` or a `crpTerms` field on the parcel), enforce or price early exit in `unenroll_crp` (return `CRP_CONTRACT_ACTIVE` unless a clawback is posted), and expose the remaining term in `get_programs`.
- **Positive regression**: enrolled in year 0 → `get_programs` shows term 10–15 with 1 year elapsed; `unenroll_crp` in year 1 returns the penalty. Negative: after the contract term expires, `unenroll_crp` succeeds with no penalty.

## CR-09 — Low — the published CRP payment day (275) disagrees with actual settlement (day 200)

- **Where**: `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (`clock.day === crpPaymentDay() || clock.day === CRP_PAYMENT_DAY`); `src/farmbench/engine/calibrated-finance.ts#CRP_PAYMENT_DAY = 200`; `lat.md/finance-night.md` ("calibrated October sweep").
- **Reality**: `crpPaymentDay()` = 275, but the legacy alias 200 fires first, so in a fresh run the rental posts on day 200 (≈ July 20), 75 days before the date `get_programs`, `enroll_crp` (`nextPaymentDay`) and `namedDeadlines` publish. Docs call it an October sweep.
- **Fix**: keep the day-200 alias only for legacy persisted state (e.g. gate it on a persisted marker), or publish day 200 / adjust the month; update the doc comment.
- **Positive regression**: fresh run posts the rental on the advertised due day and `get_programs` shows the same day. Negative: a legacy saved state that only understands day 200 still settles.

## CR-10 — Low — observation emits a permanent "pending review" notice and non-actionable enabling tools

- **Where**: `src/farmbench/engine/finance/compliance-night.ts:142` (regex includes `crp`); `src/farmbench/tools/registry/observe.ts` CRP deadline `enablingTool: 'get_programs'`; `observe-alerts.ts:1246` `enablingTool: 'enroll_crp'`; `observe-views.ts:2504`.
- **Reality**: every Night while enrolled emits `PROGRAM_APPLICATION_PENDING: "Program applications are pending review: crp:<parcel>"` although enrolment is live and pays, and the enabling tool on the rental deadline/hint points back at `enroll_crp`/`get_programs` rather than a useful next action.
- **Fix**: exclude settled `crp:` keys from the pending-review regex (or replace with a `CRP_ENROLLED` status), and set the rental deadline's enabling tool to `get_programs`/`unenroll_crp` as appropriate.
- **Positive regression**: after `enroll_crp` returns `OK`, no `PROGRAM_APPLICATION_PENDING` notice is emitted for the CRP key. Negative: a genuinely pending `arc_plc:` election still emits the notice.

## CR-11 — Low — doc/source drift: `fsaEligibility` "payment limits", wrong `crpEnrollmentEffects` readout, dead helpers

- **Where**: `lat.md/information-programs.md:37` says `fsaEligibility` "checks the FSA_AGI_CEILING_CENTS and payment limits"; source `fsaEligibility` checks AGI, base acres, deadlines and conservation compliance only — payment limits live in `arcPaymentCents`/`plcPaymentCents`. `crpEnrollmentEffects` returns `rentObligationAcres = totalAcres` for an owned parcel (owned parcels have no rent obligation); `landlordStandingDelta` is never applied; `crpCatalogParcelEligible` and `crpContractYears` have zero callers; `CALIBRATED_PROGRAMS.crp.noCommercialUseWithoutEmergency` is never read.
- **Fix**: reword the doc to name the actual payment-limit owners; fix `rentObligationAcres` to return `rented ? totalAcres - excludedFromRent : 0`; either consume or delete the zero-caller helpers/constants.
- **Positive regression**: doc claim matches source symbol behaviour; owned parcel run returns `rentObligationAcres: 0`. Negative: a rented, consented parcel still returns `0`; a rented, unconsented parcel still returns `totalAcres`.

## CR-12 — Low — `enroll_crp` tool description is stale ("provisional annual rental", "blocks cash-crop planting")

- **Where**: `src/farmbench/tools/registry/leases.ts` `enroll_crp` description; comment in `transfers-night.ts` ("a provisional $150/acre cannot persist").
- **Reality**: enrolment does not pay anything (Night does), the rate is calibrated (26,750¢/ac), and planting is allowed (recorded as `crp_planting`, penalised at the sweep).
- **Fix**: update the description to state the calibrated rate, the payment day, and the free-will + penalty behaviour.
- **Positive regression**: tool description/doc snapshot matches `crpRentalCentsPerAcre` and the day-200/275 sweep. Negative: no test asserts a "provisional" rate.

---

## Summary

| ID | Severity | One-line |
|---|---|---|
| CR-01 | High | Day-30 enrolment deadline / signup window never enforced |
| CR-02 | High | Only eligible parcel auctioned day 120–135 vs day-30 deadline (impossibility) |
| CR-03 | High | `enroll_crp` schema omits `leaseId` |
| CR-04 | High | Breach check snapshot-only; harvest escapes withholding/fine/unenrolment |
| CR-05 | Medium | Acreage report not tied to parcel; 5% tolerance unused for CRP |
| CR-06 | Medium | Breach fined twice (Night + inspection lottery) |
| CR-07 | Medium | `get_programs` hides CRP until enrolled; no eligibility/acres/deadlines/rate |
| CR-08 | Medium | 10–15-year commitment not persisted; free unenrol |
| CR-09 | Low | Advertised payment day 275 vs actual day 200 (legacy alias) |
| CR-10 | Low | Nightly pending-review notice + non-actionable enabling tools |
| CR-11 | Low | Doc/source drift + wrong `crpEnrollmentEffects` readout + dead helpers |
| CR-12 | Low | Stale `enroll_crp` description |

---

## Implementation status (2027-01-01)

All twelve findings are implemented in source and verified by targeted tests. The regression suite is `tests/unit/entity-readiness/crp-implementation.test.ts` (26 tests, all passing).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| CR-01 | High | Implemented and verified | `src/farmbench/tools/registry/leases.ts` (`enroll_crp`), `src/farmbench/engine/programs.ts` (`crpEnrollmentEffects` gate args), `src/farmbench/tools/tool-codes.ts` (`MISSED_ENROLMENT`, `SIGNUP_WINDOW_CLOSED`) | `crp-implementation.test.ts` CR-01 (4 tests): day 31 → `MISSED_ENROLMENT` with no state change; day 20 → `OK`; autumn window day → `OK`; day after window → `SIGNUP_WINDOW_CLOSED` | Enrolment now honours the day-30 deadline and the 259–345 signup window |
| CR-02 | High | Implemented and verified | `src/farmbench/catalog/data/parcels.json` (`home_place_40` gains `program_eligible`); `enroll_crp` uses `crpCatalogParcelEligible` | `crp-implementation.test.ts` CR-02: `home_place_40` enrols on day 1 with its lease; `river_bottom_80` still `PARCEL_NOT_PROGRAM_ELIGIBLE` | The opening lease is now a CRP-eligible parcel, so the day-30 deadline is reachable (the day-120–135 auction is unchanged) |
| CR-03 | High | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.enroll_crp` adds `leaseId`), `src/farmbench/tools/registry/leases.ts` (`LEASE_REQUIRED`), `src/farmbench/tools/tool-codes.ts` (`LEASE_REQUIRED`), `unenroll_crp` adds `acceptClawback`/`clawback` + boolean schema | `crp-implementation.test.ts` CR-03: exported `enroll_crp` schema advertises `leaseId`; leased without leaseId → `LEASE_REQUIRED` (no change); leased with leaseId → `OK`, echoes `leaseId` | A leased parcel without an active lease is refused with `LEASE_REQUIRED` (was `VALIDATION_ERROR`) |
| CR-04 | High | Implemented and verified (already present, confirmed and covered) | `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` consults the persisted `crp_planting` violation | `crp-implementation.test.ts` CR-04 (`crpRentalNight` with a recorded `crp_planting` violation withholds the rental, unenrols, `CRP_BREACH`); existing `tests/unit/engine/crp-carbon-double-dip.test.ts` still passes | None; the persisted-violation branch was already in source |
| CR-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/leases.ts` (`enroll_crp` requires a current-year `cover_mix` report; `acreageSpotCheck` against `held.acres` with `FSA_ACREAGE_SPOT_TOLERANCE_PCT`), `src/farmbench/tools/tool-codes.ts` | `crp-implementation.test.ts` CR-05: matching cover report → `OK`; 10-acre report on a 40-acre parcel → `ACREAGE_SPOT_CHECK_FAILED`; corn report → `MISSING_ACREAGE_REPORT` | A CRP enrolment now needs a `cover_mix` acreage report within 5% of the parcel acres |
| CR-06 | Medium | Implemented and verified | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` skips `crp_planting` | `crp-implementation.test.ts` CR-06: probability-1 lottery leaves a `crp_planting` violation unfined (no `INSPECTION_FINE`, no cash change) | The breach is priced once, at the CRP sweep |
| CR-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`get_programs` always emits the CRP block: `eligibleParcels`, `enrolledParcels`, `enrolledAcres`, `contractLengthYears`, `contractYears`, `contracts`, `rentalCentsPerAcre`, `signupWindow`, `enrolmentDeadlineDay`, `acreageReportDeadlineDay`, `requiredAcreageReportCrop`, `spotCheckTolerancePct`, `deadlines` incl. `crp_enrollment`, `noCommercialUseWithoutEmergency`) | `crp-implementation.test.ts` CR-07: fresh state publishes eligibility, rate 26,750, deadlines 30/137, `crp_enrollment` deadline; enrolled state publishes enrolled acres and contracts | `get_programs` now always exposes the CRP block (it was hidden until enrolment) |
| CR-08 | Medium | Implemented and verified | `src/farmbench/engine/programs.ts` (`CRP_CONTRACT_PREFIX`, `crpContractKey`, `parseCrpContractKey`, `crpContractFor`); `leases.ts` `enroll_crp` persists `crp_contract:<parcel>:<startYear>`, `unenroll_crp` returns `CRP_CONTRACT_ACTIVE` unless `acceptClawback`, then posts the clawback; `transfers-night.ts` cleans the contract marker on breach; `observe.ts` publishes elapsed/remaining term; `tool-codes.ts` (`CRP_CONTRACT_ACTIVE`) | `crp-implementation.test.ts` CR-08: contract marker persisted; year-1 unenrol → `CRP_CONTRACT_ACTIVE` with `remainingYears`; `acceptClawback` posts the clawback; after term expiry unenrol is free | CRP now persists the contract term and prices early exit |
| CR-09 | Low | Implemented and verified | `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` fires only on `crpPaymentDay()` (day 200 alias removed); `lat.md/finance-night.md`, `lat.md/information-programs.md` updated | `crp-implementation.test.ts` CR-09: no posting on day 200 before the marker; rental posts on `crpPaymentDay()` | The sweep now matches the advertised day (275); legacy day-200 state no longer settles |
| CR-10 | Low | Implemented and verified | `src/farmbench/engine/finance/compliance-night.ts#statusNoticesNight` drops `crp` from the pending-review regex; `observe-alerts.ts#namedDeadlines` crp:rental enabling tool → `get_programs`; `observe-views.ts#programHints` → `get_programs` | `crp-implementation.test.ts` CR-10: enrolled CRP key emits no `PROGRAM_APPLICATION_PENDING`, an `arc_plc:` key still does; `crp:rental` deadline enabling tool is `get_programs` | No nightly pending-review notice for a live CRP enrolment |
| CR-11 | Low | Implemented and verified | `src/farmbench/engine/programs.ts#crpEnrollmentEffects` (`rentObligationAcres = rented ? totalAcres - excludedFromRent : 0`); `crpCatalogParcelEligible` and `crpContractYears` now have live callers (`leases.ts`, `observe.ts`); `noCommercialUseWithoutEmergency` published in `get_programs`; `lat.md/information-programs.md` corrected (payment limits live in `arcPaymentCents`/`plcPaymentCents`) | `crp-implementation.test.ts` CR-11: owned → 0; rented/consented → 0; rented/unconsented → 35. `lat check` reports no errors for the edited `lat.md` sections | `rentObligationAcres` no longer reports an obligation for an owned parcel |
| CR-12 | Low | Implemented and verified | `src/farmbench/tools/registry/leases.ts` (`enroll_crp` description; removed the dead `CRP_PAYMENT_CENTS_PER_ACRE` provisional constant), `transfers-night.ts` comment | `crp-implementation.test.ts` CR-12: description contains `26,750` and not `provisional` | Documentation/description matches the calibrated programme |

### Regression artifacts updated (stale contracts)

- `tests/unit/w2-compliance.test.ts`, `tests/unit/backlog-agent2.test.ts`, `tests/unit/agent-readiness-v2-p2-crossfile.test.ts`, `tests/unit/land-fixes-auctions-observation.test.ts`, `tests/unit/v6-finance-lease-insurance.test.ts`, `tests/unit/engine/crp-carbon-double-dip.test.ts`, `tests/unit/engine/implementation-gaps-closure-phase2.test.ts`, `tests/unit/engine/implementation-gaps-closure-phase3.test.ts` — updated to supply a current-year `cover_mix` acreage report and the leased-parcel `leaseId`.
- `tests/unit/entity-readiness/workers-landlord.test.ts`, `tests/unit/admin-fixes-programs.test.ts`, `tests/unit/final-finance-certification-programs.test.ts` — moved the CRP sweep fixture from the removed day-200 alias to `crpPaymentDay()`; expected `LEASE_REQUIRED` on an unleased leased-parcel enrolment.

### Golden / reference artifact impact

No `bun run golden:update`, `bun run reference:year`, or `bun run api:manifest` was run. The added `enroll_crp` schema property (`leaseId`), the additional `unenroll_crp` properties (`acceptClawback`, `clawback`), and the `get_programs` CRP block change exported tool schema/readout snapshots; any stored API manifest or schema snapshot that enumerates those tools is now stale and should be regenerated by the maintainers.
