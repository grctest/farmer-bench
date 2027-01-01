# Findings and fixes — `welfare_certified`

Re-derived from current source on 2026-12-28. Evidence class is
`source-verified` unless stated. No runtime probe was run.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash
or money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/document/
helper drift).

## Open findings

### CER-02 — Medium — Live-stock premium is volume-capped by enrolled acres while the response claims it is uncapped; caller-chosen `acres` under-prices the fee

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/certifications.ts#resolveCertificationSale`
  computes `livestockOnly` and sets `prorationBasis` to
  `'full published premium (livestock product premium is not volume-capped)'`,
  but the block that follows (`if (saleUnits !== null && saleUnits > 0 &&
  basePaidPct > 0)`) still applies
  `capUnits = capApplication.application.acres *
  CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` (200 units/acre/year) and
  returns `paidPct = basePaidPct * (eligibleUnits / saleUnits)`. Livestock
  product sales call it with `saleUnits` from
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`saleUnits: quantity`), so milk/eggs/wool sold through `sell_product` or
  `sell_direct` are capped (40 acres × 200 = 8,000 lb/yr of milk) while
  `send_to_processing` passes no `saleUnits` and is uncapped.
- Consequence: the published basis sentence is false against the code, the
  same welfare badge pays different effective rates at two outlets, and
  `apply_certification` accepts any `acres` in `(0, totalAcres]`, so a
  processor-only farm can enrol 1 acre for 1,500c and receive an uncapped 8%
  premium on every processor delivery.
- Fix: in `resolveCertificationSale`, skip the cumulative cap when
  `livestockOnly` is true (or make `prorationBasis` truthful); in
  `src/farmbench/tools/registry/certification.ts#apply_certification` derive the
  fee/acre basis from the surface the certification actually prices (for
  welfare, the participating herd/head or a published minimum acreage) rather
  than an unrestricted caller `acres`.
- Positive regression: `welfare_certified` with `saleUnits: 20000` on a 40-acre
  application pays 8% and `prorationBasis` matches the paid behaviour (either
  uncapped, or explicitly capped with a named ledger).
- Negative regression: enrolling 1 acre cannot buy an uncapped 8% premium; a
  milk direct-channel sale over the cap either pays the cap honestly or is
  refused with the published reason.

### CER-03 — Medium — `certificationExpectedRecords` and `certificationRecordsComplete` count different "years"

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/certifications.ts#certificationExpectedRecords`
  counts 365-day anniversaries from `startedAt` (`Math.floor((clockOrdinal -
  startOrdinal) / 365) - transitionYears`), while
  `src/farmbench/engine/certifications.ts#certificationRecordsComplete` loops
  `for (year = application.startedAt.yearIndex; year <= clock.yearIndex;
  year++)` and demands `annual_record_requirement` records in **each calendar
  `yearIndex` bucket**. Enrolling mid-year (day 100 of year 0) and reaching day
  50 of year 1 yields `expectedRecords: 1` but `recordsComplete: false` until a
  year-1 record is filed.
- Consequence: the observation readout tells the agent it has all expected
  records while the sale gate withholds the premium and the Night audit can
  suspend it. Material friction on the second cycle.
- Fix: derive both from the same rule. Either bucket `certificationExpectedRecords`
  by `startedAt.yearIndex..clock.yearIndex` (matching the gate), or change
  `certificationRecordsComplete` to the anniversary window. Keep
  `welfareCertificationView` and `buildSalesObservationSlices` on that one rule.
- Positive regression: a mid-year-enrolled certification reaching the next
  crop year reports `expectedRecords` equal to the number of `yearIndex`
  buckets the gate needs, and `recordsComplete` flips only when they are on
  file.
- Negative regression: an application with one year-0 record never reports
  `expectedRecords: 1, recordsComplete: false` in year 1.

### CER-07 — Medium — No due date or alert for the annual record requirement, and the welfare card omits the next enabling tool

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/observe-alerts.ts` builds certification
  deadlines only from `application.expiresAt` (never written, see CER-11) and
  `application.suspendedUntilDay`; a `transition_completion` deadline is pushed
  only for `organic_transitional`. There is no deadline/alert for "records
  incomplete for the current year". `src/farmbench/engine/observe-views.ts#welfareCertificationView`
  publishes `recordsComplete`, `recordCount` and `expectedRecords` but no
  `enablingTool`; only `buildSalesObservationSlices`'s `certifications` slice
  and `get_certifications` publish `enablingTool`.
- Consequence: an agent reading the welfare card can see the gap but not the
  tool to close it, and a 365-day run with no deadline row has no proactive
  prompt to file the annual record before an audit draw.
- Fix: add a `certification_records_due` deadline (or gap alert) in
  `src/farmbench/engine/observe-alerts.ts` keyed by application and
  `yearIndex` when `certificationStatus(...) === 'certified'` and
  `!certificationRecordsComplete(...)`, with enabling tool
  `log_certification_record`; add `enablingTool` to
  `WelfareCertificationObservation` and `welfareCertificationView`.
- Positive regression: an enrolled welfare application with no record shows a
  record deadline/alert naming `log_certification_record` in
  `buildObservation`.
- Negative regression: an application with complete records shows no record
  deadline, and a non-certified application does not get a record alert.

### CER-11 — Medium — `expiresAt` is read but never written: certified status never expires or renews

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/certifications.ts#certificationStatus` and
  `#certificationStatusFromState` honour `application.expiresAt`, and
  `src/farmbench/tools/registry/compliance.ts#reinstate_certification` copies
  it, but no writer exists (`createCertificationApplication` never sets it;
  grep for `expiresAt` in `engine/certifications.ts` finds only readers and the
  reinstate copy). `annual_record_requirement` is still enforced by
  `certificationRecordsComplete`, so the status persists indefinitely once
  records are filed each year.
- Consequence: the "annual" lifecycle has no renewal, re-attestation or expiry;
  a lapsed program stays certified, and the expiry deadline branch in
  `observe-alerts.ts` is dead for every program.
- Fix: either set `expiresAt` in `createCertificationApplication`
  (`start + 365`) and add a renewal path (tool or Night), or delete the dead
  field/branch and document durability. Whichever is chosen, add a regression
  test that a year-2 application either expires or renews by the published rule.
- Positive regression: an application reaching its `expiresAt` reports
  `expired` (or renews for a published fee) and the premium stops.
- Negative regression: a certified application cannot keep paying a premium
  past the published term without renewal.

### CER-13 — Medium — The processor-outlet gate is only enforced for named milk outlets; other livestock products pay the welfare premium at direct channels

- Evidence: `source-verified`.
- Trace: the only `processorOutlet: false` pass in the codebase is
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`productId !== 'milk' || milkOutlet === 'processor'`). `sell_product` has no
  outlet argument for eggs/wool and defaults milk to `'processor'`;
  `src/farmbench/tools/registry/market-channels.ts#sell_direct` accepts any
  livestock product on a direct channel (`livestockProduct &&
  channel.channel_type === 'direct'`) and calls `sellLivestockProduct` without
  an outlet, so `processorOutlet` resolves to `true`. `resolveCertificationSale`
  then pays 8% at a CSA/farmers-market outlet, contradicting
  `certificationActivationNote`'s "premium pays only at a processor outlet".
- Consequence: materially misleading capability claim and an economically
  different price at non-processor outlets.
- Fix: pass an explicit `processorOutlet` from `sell_direct`/`sell_product`
  based on the resolved channel/outlet (true only for the processor queue /
  processor pickup), and have `sellLivestockProduct` reject or price the
  premium accordingly for every product, not just alternate milk outlets.
- Positive regression: an eggs sale through a direct CSA channel pays no
  welfare premium; the same eggs through `send_to_processing` pays 8%.
- Negative regression: a processor pickup of milk still pays 8%; a named
  donation milk outlet pays 0.

### CER-14 — Low — Withheld-premium notice maps to the wrong enabling tool

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/certifications.ts#resolveCertificationSale`
  posts `CERTIFICATION_PREMIUM_WITHHELD` with no `enablingTool`;
  `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps that code
  to `apply_certification`. For an already-enrolled application, re-applying
  returns `ALREADY_ENROLLED`; the real next tool is `log_certification_record`
  (incomplete records) or `reinstate_certification` (suspended).
- Consequence: the single actionable notice for the failure path points at a
  dead-end tool (agent friction, failed calls locked after three attempts).
- Fix: set `enablingTool` on the notice in `resolveCertificationSale` from the
  cause (`suspendedApplicationIds.length > 0` → `reinstate_certification`,
  otherwise `log_certification_record`) and update
  `NOTICE_TOOL_BY_CODE.CERTIFICATION_PREMIUM_WITHHELD` to a safe read
  (`get_certifications`) for notices that lack one.
- Positive regression: the withheld notice resolves to
  `log_certification_record` for incomplete records and
  `reinstate_certification` for a suspension.
- Negative regression: no notice enables a tool that cannot act on the stated
  cause (`apply_certification` must not be the mapped tool).

### CER-08 — Low — Committed entity test asserts a stale `prorationBasis` string

- Evidence: `source-verified` (static read; not executed, per scope).
- Trace: `tests/unit/engine/welfare-certification-livestock.test.ts`
  (`describe('welfare premium settles through the one certification authority')`)
  expects `outcome.prorationBasis` to contain `'not acreage-prorated'`, while
  `src/farmbench/engine/certifications.ts#resolveCertificationSale` returns
  `'full published premium (livestock product premium is not volume-capped)'`.
- Consequence: the regression guard for the welfare premium is red against
  current source, so the protection it provides is not actually running.
- Fix: update the assertion to the current (truthful-after-CER-02) string, or
  restore the published phrase in one place (a shared constant) so test and
  response cannot drift.
- Positive regression: running the entity test passes against current source.
- Negative regression: changing the basis string without updating the shared
  authority fails the entity test.

### CER-12 — Low — Duplicate evidence rows are counted

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/certifications.ts#recordCertificationPractice`
  appends every accepted `CertificationRecord` without deduplication;
  `certificationRecordsComplete` counts records per year, so two identical
  `(herdId, day, yearIndex, kind)` rows satisfy `annual_record_requirement: 2`
  (organic_transitional) from one day's work. Welfare (`annual: 1`) is not
  materially affected.
- Fix: dedupe on `(herdId|fieldId, day, yearIndex, kind)` before append/count.
- Positive regression: two identical evidence calls leave one record and
  `recordsComplete` remains false for a two-record program.
- Negative regression: two distinct dated herd procedures still satisfy the
  requirement.

### CER-15 — Low — `get_programs` exposes no certification surface

- Evidence: `source-verified`.
- Trace: `src/farmbench/tools/registry/observe.ts` (`get_programs`) returns
  `programsState`, FSA ARC/PLC readouts and CRP rows only; it never includes
  `extendedSystems.certifications`. The audit prompt names
  `get_certifications`/`get_programs`; only `get_certifications` (and the
  observation `sales.availablePrograms` slice) carries the welfare row.
- Fix: add a `certifications` summary to `get_programs` (or point its
  description at `get_certifications`) so a single "programs" read cannot
  appear silent about an enrolled certification.
- Positive regression: `get_programs` lists `welfare_certified` terms or names
  `get_certifications` as the enabling tool.
- Negative regression: no state mutation from the read.

### CER-16 — Low — Lapsed suspension keeps a stale reinstatement deadline

- Evidence: `source-verified`.
- Trace: `src/farmbench/engine/observe-alerts.ts` pushes
  `certification_reinstatement` for any application with `suspendedUntilDay`,
  guarded only by `application.status === 'expired'`. `certificationStatus`
  derives `certified` again once the suspension lapses (no writer clears
  `suspendedUntilDay` except the manual reinstate tool), so an overdue
  "reinstatement available" deadline can remain after the status is certified.
- Fix: gate the push on `certificationStatus(application, definition, clock) === 'suspended'`.
- Positive regression: a lapsed suspension shows no reinstatement deadline.
- Negative regression: an active suspension still shows the deadline and the
  `reinstate_certification` enabling tool.

## Resolved findings (verified in current source, not re-reported as open)

| Id | Severity | Resolution evidence |
|---|---|---|
| CER-01 | High | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` derives each certification's `recordsComplete` from `certificationRecordsComplete` and sets `enablingTool` accordingly (no bare counter contradiction). |
| CER-04 | High | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` is spread once into `TOOL_REGISTRY` (`tools/registry.ts`), all three tools are non-placeholder, phase-gated, and schema-validated with handler aliases (`input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS`). |
| CER-05 | High | `log_certification_record` returns `VALIDATION_ERROR` when field/herd, kind, day or yearIndex evidence is missing or uncorroborated (`certificationEvidenceCorroborated`). |
| CER-06 | High | `certificationsWithTransitional` appends `ORGANIC_TRANSITIONAL_DEFINITION` only when the catalog lacks `organic_transitional`; the shipped catalog provides it, so there is one definition per run. |
| CER-09 | High | `src/farmbench/catalog/data/certifications/certifications.json` gives `welfare_certified` `transition_years: 0`, so `certificationStatus` returns `certified` at enrolment and the 8% premium is in-year reachable. |
| CER-10 | High | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`) calls `recordWelfareReputation(settledState, herd.id, welfare.score)` and reads the processor standing back (`getBuyerStanding`); `recordProcessorStanding` → `adjustReputation` persists the move. |

## Notes

- `fsaEligibility`/`arcPaymentCents`/`crpEnrollmentEffects` belong to the
  program prompts; spot-checked only: they exist and have live callers
  (`fsaEligibilityForState`, `fsa.ts`, `leases.ts`). `allocateExtendedPrograms`
  is exported advisory with no live caller.

## Implementation status (2026-12-31)

All findings are implemented and verified by regression tests that exercise the
public tool surface and the engine entry points. Added test file:
`tests/unit/entity-readiness/welfare-certified-implementation.test.ts`.

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| CER-02 | Medium | Implemented and verified | `src/farmbench/engine/certifications.ts#resolveCertificationSale` (livestock products skip the value cap; `prorationBasis` is `'full published premium (not acreage-prorated)'`); `src/farmbench/tools/registry/certification.ts#apply_certification` (livestock enrolment bills the whole eligible acreage; response reports `acres`); `get_certifications` publishes `eligibleAcres` | `welfare-certified-implementation.test.ts` CER-02: a one-acre request is billed 40 acres / 60,000c; a 20,000-unit processor sale pays the full 8% with the non-prorated basis |
| CER-03 | Medium | Implemented and verified | `src/farmbench/engine/certifications.ts#certificationLastRequiredRecordYear` shared by `certificationExpectedRecords` and `certificationRecordsComplete`; `CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS` | CER-03 test: inside the grace window `expectedRecords` is 1 and complete with one year-0 record; past the grace window it is 2 and incomplete until the second record |
| CER-07 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` publishes `certification_record_due` with `log_certification_record`; `WelfareCertificationObservation` + `welfareCertificationView` add `enablingTool`, `annualRecordDueDay`, `eligibleAcres`; `get_certifications` publishes `eligibleAcres` | CER-07 test: the welfare card names `log_certification_record` when records are missing, `get_certifications` when complete, and the record deadline is present |
| CER-11 | Medium | Implemented and verified | `src/farmbench/engine/certifications.ts#createCertificationApplication` writes `expiresAt` from `CERTIFICATION_VALID_DAYS` (365); `observe-alerts.ts` publishes the expiry deadline; `apply_certification` re-enrols an expired claim | CER-11 test: `expiresAt` is written, the boundary status is `expired`, the premium stops and re-enrolment succeeds |
| CER-13 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` accepts an explicit outlet mode; `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`) passes `processorOutlet: false`; `src/farmbench/tools/registry/markets.ts` (`sell_product`) maps an explicit `outlet` argument to the outlet mode | CER-13 test: an eggs sale through `direct_csa` pays no premium; a primary `sell_product` eggs sale still pays 8% |
| CER-14 | Low | Implemented and verified | `src/farmbench/engine/certifications.ts#resolveCertificationSale` sets `enablingTool` on `CERTIFICATION_PREMIUM_WITHHELD` (`reinstate_certification` when the sale audit suspended, otherwise `log_certification_record`); `certificationOutletResultFields` and the livestock sale response mirror the cause; `NOTICE_TOOL_BY_CODE.CERTIFICATION_PREMIUM_WITHHELD` remains an actionable `log_certification_record` fallback (not `apply_certification`) | CER-14 test: incomplete records route to `log_certification_record`; a caught audit routes to `reinstate_certification`; the code fallback is not `apply_certification` |
| CER-15 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_programs` lists `certificationPrograms` (welfare terms), enrolled `certifications`, and `certificationEnablingTool: 'get_certifications'` | CER-15 test: `get_programs` includes `welfare_certified` terms, the enrolled application and the enabling tool |
| CER-12 | Low | Implemented and verified | `src/farmbench/engine/certifications.ts#certificationEvidenceDuplicate` + `recordCertificationPractice`; `log_certification_record` returns `DUPLICATE_RECORD`; `certificationRecordsComplete` dedupes by `certificationRecordKey` | CER-12 test: re-filing the same herd/day/year throws and returns `DUPLICATE_RECORD` |
| CER-16 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` gates `certification_reinstatement` on an in-force suspension | CER-16 test: an active suspension publishes the deadline; a lapsed suspension publishes none and reads `certified` |
| CER-08 | Low | Implemented and verified | `src/farmbench/engine/certifications.ts#resolveCertificationSale` returns `'full published premium (not acreage-prorated)'`, matching `tests/unit/engine/welfare-certification-livestock.test.ts` | `bun test tests/unit/engine/welfare-certification-livestock.test.ts` → 9 pass |
| CER-01, CER-04, CER-05, CER-06, CER-09, CER-10 | High | Implemented and verified in current source (no new work needed) | `observe-views.ts#buildSalesObservationSlices`, `tools/registry/certification.ts#certificationToolEntries`, `log_certification_record` evidence gate, `certificationsWithTransitional`, catalog `transition_years: 0`, `send_to_processing` → `recordWelfareReputation` | Confirmed by source read and the passing `welfare-certification-livestock` and `admin-fixes-certification` tests; catalog row read back with `transition_years: 0` |

### Intentional behavior changes

- `apply_certification` now prices `welfare_certified` and `grass_fed` on the
  whole eligible acreage, so a caller-supplied `acres` below the bound cannot
  shrink the fee. The response reports the billed `acres`.
- A direct-channel (`sell_direct`) livestock product sale no longer pays the
  processor-only livestock certification premium. An explicit non-processor
  `outlet` on `sell_product` withholds the premium too.
- `get_programs` now includes `certificationPrograms`, `certifications` and
  `certificationEnablingTool`.
- `WelfareCertificationObservation` adds `enablingTool`, `annualRecordDueDay`
  and `eligibleAcres`.
- `CERTIFICATION_PREMIUM_WITHHELD` notices carry a cause-specific
  `enablingTool`; the code fallback remains `log_certification_record`.
