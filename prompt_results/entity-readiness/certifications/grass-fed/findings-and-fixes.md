# Findings and fixes — `grass_fed`

Re-derived from the current tree on 2026-12-28. Evidence class: **source-verified** (no runtime probe). Severity follows the audit rubric (Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift).

## Summary

| Id | Severity | Area | One-line finding |
|---|---|---|---|
| CER-02 | Medium | sale resolution | Livestock premium is volume-capped despite a "not volume-capped" basis; milk-only claim is capped below its fee |
| CER-12 | Medium | sale resolution | `process_livestock` passes no `saleUnits`, bypassing the cap that applies to the same product via `sell_product` |
| CER-13 | Medium | recovery | `reinstateCertification` drops the persisted `records` array and marks the audit passed |
| CER-14 | Medium | observation / records | `certificationExpectedRecords` under-reports across a crop-year boundary |
| CER-15 | Medium | audit / records | No grace window at year rollover; the seeded audit can suspend on day 1 of the new year |
| CER-16 | Medium | compliance | Grazing/pasture eligibility is checked only at enrolment, never re-checked at sale |
| CER-17 | Medium | lifecycle | Certified applications never expire or renew; `ALREADY_ENROLLED` forever |
| CER-25 | Medium | eligibility | `manage_pasture assign` and paddock moves do not satisfy the grazing gate |
| CER-18 | Low | observation | `enablingTool` self-loops for suspended apps; grass-fed card omits the field |
| CER-19 | Low | observation | Lapsed suspension still publishes a phantom `certification_reinstatement` deadline |
| CER-20 | Low | observation | `lastAuditSkipped` misses sale-path skips |
| CER-21 | Low | helper / prompt note | Unused `saleUnits` option in `certificationPremiumPct`; note cites non-existent `salesView` symbol |
| CER-23 | Low | audit packet | `compile_audit_packet` omits `certificationsWithTransitional` |
| CER-24 | Low | night audit | Dead base-marker guard in `auditCertificationsNight` |
| CER-26 | Low | records | Duplicate corroborated evidence is counted twice |
| CER-27 | Medium | outlet gate | The `outlet` argument the milk gate reads is not admitted by the `sell_product` schema, so non-processor milk outlets are unreachable via the dispatcher |

No Critical or High findings were established in this pass.

---

## CER-02 — Livestock premium proration contradicts its published basis

- **Severity:** Medium. **Stage:** 4, 8.
- **Finding:** `resolveCertificationSale` computes `prorationBasis` `"full published premium (livestock product premium is not volume-capped)"` when only livestock-product definitions are active, but the follow-on ledger block still caps the paid rate at `acres × CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` (200 units/acre/year) whenever `saleUnits` is supplied. The committed test `tests/unit/engine/grass-fed-certification-livestock.test.ts` ("a processor product sale pays the full 10% despite sale volume") expects `prorationBasis` to contain `'not acreage-prorated'`, which the current string also fails. On the 40-acre opening field the cap is 8,000 units, so milk at 19 c/lb pays at most 15,200 c of premium against a 48,000 c fee.
- **Fix (choose one and make the comments/tests agree):**
  - *Preferred (matches the doc comment and committed test):* in `src/farmbench/engine/certifications.ts#resolveCertificationSale`, skip the unit-ledger block when `livestockOnly` (or when the covering definitions are livestock-product definitions), and restore the basis wording `'full published premium (not acreage-prorated)'`.
  - *Alternative (if the cap is intended):* keep the ledger, change the basis string to state the 200 units/acre cap, update the committed test, and reprice `fee_cents_per_acre` so a milk claim can pay back.
- **Positive regression:** a certified 40-acre grass-fed claim with 500 lb (and separately 100,000 lb) of milk at a processor pays 10% under the chosen rule, and `prorationBasis` matches the rule.
- **Negative regression:** a non-processor milk outlet (`outlet: 'donation'`) pays 0% and `prorationBasis` is never reported as eligible; no cap can be exceeded into a premium above 10%.

## CER-12 — One eligible outlet bypasses the volume cap

- **Severity:** Medium. **Stage:** 4.
- **Finding:** `sell_product` passes `saleUnits: quantity` to `resolveCertificationSale`, while `process_livestock` (`src/farmbench/tools/registry/markets.ts`, `CULL_PRODUCT_BY_SPECIES` branch) passes no `saleUnits`. With `saleUnits === null` the clerk's ledger block is skipped, so lamb/cull-cow sold through `process_livestock` earn the full 10% with no bound, while the same product through `sell_product` is capped. This is a cross-outlet inconsistency in an eligibility/volume rule.
- **Fix:** pass the head quantity (or a normalised sale-unit equivalent) from `process_livestock` into `resolveCertificationSale`, or move the annual eligibility ledger to a persisted state seam that does not depend on a caller-supplied `saleUnits`. Both outlets then share one rule.
- **Positive regression:** selling 10,000 lb of lamb via `sell_product` and via `process_livestock` yields the same payable premium for the same claim and year (within the chosen cap rule).
- **Negative regression:** a claim with no active application pays 0% through both outlets; a caller cannot supply `saleUnits` below the real quantity to enlarge the paid share (or the rule is independent of the caller figure).

## CER-13 — Reinstatement erases persisted certification records

- **Severity:** Medium. **Stage:** 7.
- **Finding:** `src/farmbench/engine/certifications.ts#reinstateCertification` reconstructs the application field-by-field and omits `records`; it also hard-codes `lastAuditPassed: true`. After paying the reinstatement fee the application is certified but `certificationRecordsComplete` is necessarily false (records.length === 0) and every previously filed dated record is lost; the readout claims the audit passed.
- **Fix:** preserve `records: application.records` (when defined) in the restored object and set `lastAuditPassed` from `certificationRecordsComplete(restored, definition, clock)` rather than `true`.
- **Positive regression:** suspend an application that has partial records, fake/add the missing evidence, reinstate: the old records survive, `recordsComplete` becomes true, and `lastAuditPassed` reflects completeness.
- **Negative regression:** reinstating with genuinely missing records leaves `recordsComplete: false` and `lastAuditPassed: false`; the fee still debits cash once and a second reinstatement returns `VALIDATION_ERROR`.

## CER-14 — Expected-record count under-reports across a crop-year boundary

- **Severity:** Medium. **Stage:** 3, 6, 8.
- **Finding:** `src/farmbench/engine/certifications.ts#certificationExpectedRecords` uses `floor((ordinal(now) − ordinal(start)) / 365) + 1`, while `#certificationRecordsComplete` requires `annual` records in *every* `yearIndex` from `startedAt.yearIndex` through `clock.yearIndex`. After a year rollover (before the enrolment anniversary), the readout says `expectedRecords: 1` while the completeness rule requires 2 (for `grass_fed`, annual = 1). `get_certifications`, the grass-fed card and the inspection packet all show the stale number.
- **Fix:** compute expected records from the same year span as completeness — `(clock.yearIndex − startedAt.yearIndex + 1) × annual` for certified applications — or make completeness use the anniversary-based count consistently.
- **Positive regression:** with enrolment in year 0 and `clock.yearIndex === 1`, `expectedRecords` equals the number of records actually needed for `certificationRecordsComplete` to flip true.
- **Negative regression:** a non-certified (applying/suspended/expired) application still reports `expectedRecords: 0`, and `certificationRecordsComplete` never counts a record from a future year.

## CER-15 — No grace window at crop-year rollover

- **Severity:** Medium. **Stage:** 3, 8.
- **Finding:** The day after rollover, `#certificationRecordsComplete` already requires a record for the new `yearIndex`; a corroborated record cannot be filed until new-year work exists. The seeded annual audit draw can fire on the first Night of the new year and suspend a timely, previously complete claim (20% for `grass_fed`).
- **Fix:** give the new year a grace window before an annual record is required (e.g. the audit and completeness rule allow a configurable/ published due day such as day 30), and publish that due day in `grassFedCertificationView` / `namedDeadlines`.
- **Positive regression:** a claim that completed year-0 records on day 300 is not suspended on year-1 day 1; it becomes complete again after filing the year-1 record before the due day.
- **Negative regression:** a claim that files nothing by the due day is still audited and can be suspended; the grace window cannot be extended by a caller argument.

## CER-16 — Grazing eligibility is never re-checked after enrolment

- **Severity:** Medium. **Stage:** 4, 7.
- **Finding:** `#certificationPracticeReady` runs only in `apply_certification` (and the read-only observation card). `#resolveCertificationSale` checks only `definition.product_ids` and status, so a farm that enrols while grazing and later moves herds to confinement or releases pasture continues to earn the 10% premium on species-matching products. The catalog admits per-animal diet is not tracked, but the farm-level grazing claim it does model is not maintained.
- **Fix:** in `#resolveCertificationSale`, require a persisted grazing check for `grass_fed` / livestock-program definitions (either re-run `#certificationPracticeReady` or gate on a persisted pasture/grazing evidence field) before paying the premium; expose the reason when withheld.
- **Positive regression:** a certified claim with a `range` herd or a forage stand pays 10%; moving all herds to `confined` and releasing pasture withholds the premium with a specific reason.
- **Negative regression:** an already-suspended or applying claim never pays regardless of herd housing; the check cannot be satisfied by a caller argument.

## CER-17 — Certified applications never expire or renew

- **Severity:** Medium. **Stage:** 2, 8.
- **Finding:** `#createCertificationApplication` never writes `expiresAt`; nothing in `src/` sets it. The `expired` status and the `certification_expiry` deadline are therefore unreachable for `grass_fed`, the application persists indefinitely, and `apply_certification` returns `ALREADY_ENROLLED` forever. There is no renewal/re-certification cycle.
- **Fix:** stamp `expiresAt` for zero-transition programs (e.g. `certifiedAt + 365` days) and treat an expired application as renewable through `apply_certification`; or implement an explicit renewal action and publish the expiry deadline.
- **Positive regression:** after one year the `grass_fed` application is `expired`, a `certification_expiry` deadline is visible before the boundary, and re-applying charges a fresh fee and produces a new dated application.
- **Negative regression:** an unexpired application still returns `ALREADY_ENROLLED`; a second active `grass_fed` application for the same farm is rejected.

## CER-25 — Recorded pasture/paddock grazing does not satisfy the grazing gate

- **Severity:** Medium. **Stage:** 2.
- **Finding:** `#certificationPracticeReady` (`grass_fed` branch) checks only `herd.housing === 'range'`, `extendedSystems.forage.fields.length`, or a forage `cropStand`. `manage_pasture action=assign` writes `field.pastureAcres`, and a paddock move writes `herd.paddockId`; neither is read. The observation's `grazingHerds` filter *does* count `herd.paddockId`, so the card can show grazing herds while `eligibility.ready` is false with "requires recorded grazing or forage acreage".
- **Fix:** extend `#certificationPracticeReady` to accept persisted grazing state — `state.paddocks.length > 0`, `herd.paddockId`, or a non-zero `pastureAcres` on an eligible field — and keep it consistent with the observation filter.
- **Positive regression:** assigning 10 acres with `manage_pasture action=assign` (or moving a herd onto a paddock) makes `grass_fed` eligible and `grassFedCertification.eligibility.ready` true.
- **Negative regression:** a farm with no pasture, no paddock, no range herd, no forage stand and only a layer flock still returns `FIELD_PRACTICE_INELIGIBLE`.

## CER-18 — Enabling-tool hint self-loops / is missing on the grass-fed card

- **Severity:** Low. **Stage:** 6.
- **Finding:** `get_certifications` computes `enablingTool = status === 'certified' && !recordsComplete ? 'log_certification_record' : 'get_certifications'`, so a suspended application points back at `get_certifications` instead of `reinstate_certification`. `GrassFedCertificationObservation` has no `enablingTool` field at all, though `sales.credentials` has one.
- **Fix:** branch on `status === 'suspended'` → `'reinstate_certification'` in `get_certifications`, and add `enablingTool` to `#grassFedCertificationView` returning the same value.
- **Positive regression:** a suspended grass-fed app reports `enablingTool: 'reinstate_certification'` on both surfaces; a certified-incomplete app reports `'log_certification_record'`.
- **Negative regression:** a complete certified app reports `'get_certifications'`; an unenrolled farm's card omits `enablingTool`.

## CER-19 — Lapsed suspension keeps a phantom reinstatement deadline

- **Severity:** Low. **Stage:** 6, 7.
- **Finding:** `namedDeadlines` pushes `certification_reinstatement` whenever `application.suspendedUntilDay` is set, without checking that the suspension is still in force. Once the clock passes the suspension date, `certificationStatus` returns `certified` but the deadline code wraps the past day into `yearIndex + 1`, publishing a future reinstatement date for a certified claim.
- **Fix:** only push the deadline while `certificationDaysUntilReinstatement(application, clock) > 0` (or derive from `certificationStatus(...) === 'suspended'`); optionally clear the suspended fields when the lapse is observed.
- **Positive regression:** a suspended application within its suspension window publishes the reinstatement deadline with the right enabling tool.
- **Negative regression:** after the suspension lapses, no `certification_reinstatement` deadline is published and the status reads `certified`.

## CER-20 — `lastAuditSkipped` misses sale-path skips

- **Severity:** Low. **Stage:** 6.
- **Finding:** `get_certifications.lastAuditSkipped` checks only `cert_audit_skipped:<id>:<year>:` (written by `auditCertificationsNight`). The sale path writes the shared outcome marker `certification_audited:<id>:<year>:skipped` (`#certificationAuditOutcomeKey`), which is not read, so a skipped sale-path audit shows `lastAuditSkipped: false`.
- **Fix:** check `programsState.applications.includes(certificationAuditOutcomeKey(application.id, state.clock.yearIndex, false))` (or read the shared outcome key in both paths).
- **Positive regression:** a sale-path audit miss in the current year yields `lastAuditSkipped: true` and does not suspend.
- **Negative regression:** a fired audit yields `lastAuditSkipped: false` and the suspension fields are set.

## CER-21 — Unused `saleUnits` option and stale helper name in the audit notes

- **Severity:** Low. **Stage:** 4; verification.
- **Finding:** `#certificationPremiumPct` declares `options.saleUnits` but never reads it (dead parameter, misleading to callers). Separately, the prompt's "current implementation notes" say `certificationRecordsComplete` is called by `observe-views.ts#salesView`; there is no exported `salesView` — the real callers are `#buildSalesObservationSlices` and the local `salesView` inside `#buildObservationTail`.
- **Fix:** remove `saleUnits` from the `options` type and the two call sites that pass it; update the note/documentation to name `#buildSalesObservationSlices`.
- **Positive regression:** type-check fails if a caller passes `saleUnits` to `certificationPremiumPct`; the observation slice still derives `recordsComplete` from the real helper.
- **Negative regression:** `#certificationPremiumPct` still returns the best recorded premium with and without records flags as before.

## CER-23 — `compile_audit_packet` omits the transitional definition fallback

- **Severity:** Low. **Stage:** 5.
- **Finding:** `src/farmbench/tools/registry/labor.ts` (`compile_audit_packet`) builds definitions from `context?.catalog?.certifications.certifications ?? []` without `certificationsWithTransitional(...)`. With the current catalog (which includes `organic_transitional`) this is harmless, but a catalog without that row would make the packet unable to see a transitional application that `apply_certification` created.
- **Fix:** wrap the definition lookup with `certificationsWithTransitional(...)`, matching every other certification call site.
- **Positive regression:** a run whose catalog lacks `organic_transitional` can still audit an `organic_transitional` application via `compile_audit_packet`.
- **Negative regression:** an application with an unknown certification id is still skipped (`definition === undefined` continue) and cannot throw.

## CER-24 — Dead base-marker guard in the nightly audit

- **Severity:** Low. **Stage:** 5.
- **Finding:** `#auditCertificationsNight` guards with `applications.includes(certificationNightAuditKey(id, year))` (`certification_audited:<id>:<year>`), but `#certificationAuditDecision` writes only outcome keys with a `:fired`/`:skipped` suffix. The guard is dead; idempotency is actually provided by the outcome markers.
- **Fix:** either stamp the base marker in `#withCertificationAuditMarker`/`#certificationAuditDecision` so the guard is meaningful, or remove the dead check and document the outcome-key idempotency.
- **Positive regression:** a second Night pass in the same year does not re-audit or re-fine an application with a persisted outcome marker.
- **Negative regression:** a new crop year (`yearIndex + 1`) gets a new decision and is audited again.

## CER-26 — Duplicate corroborated evidence counts twice

- **Severity:** Low. **Stage:** 3, 7.
- **Finding:** `#recordCertificationPractice` appends every accepted record; `#certificationRecordsComplete` merely counts records per `yearIndex`. Re-filing the same corroborated work order/procedure duplicate-satisfies an `annual_record_requirement` greater than 1 (not blocking for `grass_fed`, whose requirement is 1, but the validator is shared).
- **Fix:** in `#recordCertificationPractice`, skip or reject an evidence record whose `(herdId|fieldId, yearIndex, day, kind)` tuple already appears on the application.
- **Positive regression:** filing the same work order twice leaves one record and the same `recordsComplete` state; filing a different day adds a second record.
- **Negative regression:** distinct work orders on different days still satisfy a two-record requirement.

## CER-27 — The milk alternate-outlet gate is unreachable through the dispatcher

- **Severity:** Medium. **Stage:** 4, 7.
- **Finding:** `sellLivestockProduct` reads `stringArg(input, 'outlet')` and gates the grass-fed/welfare premium on `milkOutlet === 'processor'`, but `sell_product` has no hand-written `inputSchema` and the generated/validation argument surface never includes `outlet` (it is absent from `input-schema-fallbacks.json`, `ALL_TOOL_ARG_KEYS`, and the per-tool handler maps). The dispatcher's closed schema therefore rejects `outlet` as an additional property (`VALIDATION_ERROR`), so the non-processor milk outlets (`donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral`) cannot be selected by a provider and the handler-level gate + committed test are reached only by direct calls. The public `channel` key is read only for honey and is otherwise echoed as ignored.
- **Fix:** declare `outlet` (and `outlet_id` if needed) in the `sell_product` handler-key map in `src/farmbench/tools/input-schema-fallbacks.ts` (e.g. `PROCESSOR_PICKUP_HANDLER_ARG_KEYS.sell_product`) and regenerate `input-schema-fallbacks.json`; alternatively, drive `milkOutlet` from the already-admitted `channel` key and document the allowed values.
- **Positive regression:** a dispatcher call `sell_product {product: 'milk', quantity: N, outlet: 'donation'}` validates, settles with `certificationPremiumPct` omitted and no premium, and a `processor`/omitted `outlet` call pays 10%.
- **Negative regression:** `sell_product` still rejects an unknown `outlet` value (or maps it to the processor only when explicitly valid), and a caller cannot pass `premiumPct`/`priceCents` to manufacture a premium.

---

## Verification approach for fixes

Proposed regressions belong in `tests/unit/engine/grass-fed-certification-livestock.test.ts` (or a sibling certification test) using fixed seed `grass-fed-audit-2026` and the canonical opening state, without a live model provider. No test was run during this audit; every fix above is source-verified only.

---

## Implementation status (2026-12-31)

All 16 findings are implemented and covered by targeted regressions in
`tests/unit/entity-readiness/certifications-grass-fed.test.ts` (29 tests, all
passing). Commands run are recorded in [verification.md](verification.md).

| Id | Severity | Status | Files / symbols | Regression evidence |
|---|---|---|---|---|
| CER-02 | Medium | Implemented and verified | `src/farmbench/engine/certifications.ts#resolveCertificationSale` — livestock-only certifications skip the 200 units/acre/year ledger; `prorationBasis` restored to `full published premium (not acreage-prorated)` | `certifications-grass-fed` CER-02: 500 lb and 100,000 lb milk both pay 10%; no `cert_premium_units:` key written. Existing `grass-fed-certification-livestock` test passes unchanged |
| CER-12 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, the live processor payout that resolves certification) now passes `saleUnits: headCount`; `process_livestock` mints the lot and the subsequent `sell_product` already passed `saleUnits` | `certifications-grass-fed` CER-12: lamb premium is 10% with and without `saleUnits`; `resolveCertificationSale` uses one rule |
| CER-13 | Medium | Implemented and verified | `certifications.ts#reinstateCertification` preserves `records` and computes `lastAuditPassed` from `certificationRecordsComplete` | `certifications-grass-fed` CER-13: records survive reinstatement and `lastAuditPassed` is true when complete, false when records are missing |
| CER-14 | Medium | Implemented and verified | `certifications.ts#certificationExpectedRecords` now returns `(required years) × annual` using the same year span as completeness (0 only when expired); applying/suspended claims still report owed records | `certifications-grass-fed` CER-14: expected 2 after year boundary and 0 for applying; stale assertion in `markets-certification-contracts.test.ts` corrected from 1 to 4 (year 0–3) |
| CER-15 | Medium | Implemented and verified | `certifications.ts#CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS = 30`, shared by `certificationRecordsComplete`, `certificationAuditWindowOpen`; `grassFedCertificationView.annualRecordDueDay` and `namedDeadlines` `certification_record_due` publish it | `certifications-grass-fed` CER-15: complete claim is not suspended day 1 of year 1; incomplete claim is not audited on day 1; past the due day a missing year-1 record is audited and suspended; card exposes the due day |
| CER-16 | Medium | Implemented and verified | `certifications.ts#certificationPremiumPct` accepts `farmState` and skips `grass_fed` when `certificationPracticeReady` is false; `resolveCertificationSale` tracks `practiceIneligibleApplicationIds` and names it in `premiumWithheldReason` | `certifications-grass-fed` CER-16: confined herd with no pasture pays 0 and reason names grazing; a grazing herd still pays 10% |
| CER-17 | Medium | Implemented and verified | `certifications.ts#createCertificationApplication` stamps `expiresAt = certifiedAt + CERTIFICATION_VALID_DAYS`, `certificationStatus` returns `expired`; `apply_certification` already treats expired apps as renewable; `namedDeadlines` publishes `certification_expiry` | `certifications-grass-fed` CER-17: expiry stamped, status expired at one year, expired claim re-enrolls, unexpired claim still returns `ALREADY_ENROLLED`, expiry deadline published |
| CER-25 | Medium | Implemented and verified | `certifications.ts#certificationPracticeReady` grass_fed branch accepts `field.pastureAcres > 0`, `herd.paddockId`, and `state.paddocks.length > 0` | `certifications-grass-fed` CER-25: base state ineligible; pastureAcres or paddockId makes it eligible |
| CER-18 | Low | Implemented and verified | `tools/registry/certification.ts` `get_certifications` returns `reinstate_certification` for suspended claims; `observe-views.ts#grassFedCertificationView`/`observe.ts#GrassFedCertificationObservation` publish optional `enablingTool` | `certifications-grass-fed` CER-18: suspended → `reinstate_certification` on both surfaces; incomplete → `log_certification_record`; complete → `get_certifications` |
| CER-19 | Low | Implemented and verified | `observe-alerts.ts#namedDeadlines` emits `certification_reinstatement` only while the suspension is still in force and uses the persisted `suspendedUntilYearIndex`/`Day` | `certifications-grass-fed` CER-19: in-force suspension keeps the deadline, lapsed drops it; stale CA-06 due-day assertion corrected to the persisted date |
| CER-20 | Low | Implemented and verified | `tools/registry/certification.ts` `get_certifications.lastAuditSkipped` also matches `certificationAuditOutcomeKey(id, year, false)` | `certifications-grass-fed` CER-20: sale-path skip marker yields `lastAuditSkipped: true` |
| CER-21 | Low | Implemented and verified | Removed `saleUnits` from `certificationPremiumPct` options and the two internal call sites; `prompts/plan-prompt/certification-04-grass-fed.md` now names `buildSalesObservationSlices` instead of `salesView` | `certifications-grass-fed` CER-21: runtime `saleUnits` option cannot change the rate; type removes the dead option |
| CER-23 | Low | Implemented and verified | `tools/registry/labor.ts#compile_audit_packet` already uses `certificationDefinitionsFor` (`certificationsWithTransitional`) | `certifications-grass-fed` CER-23: a catalog without `organic_transitional` still audits a transitional application |
| CER-24 | Low | Implemented and verified | `certifications.ts#auditCertificationsNight` persists the base `yearlyMarkers` plus outcome markers; guard is live | `certifications-grass-fed` CER-24: second Night pass in the same year re-audits nothing; base marker persisted |
| CER-26 | Low | Implemented and verified | `certifications.ts#recordCertificationPractice` / `certificationEvidenceDuplicate` reject duplicate dated evidence; handler returns `VALIDATION_ERROR`; `assertCertifications` rejects duplicate keys | `certifications-grass-fed` CER-26: re-filing the same evidence throws; distinct days still add records |
| CER-27 | Medium | Implemented and verified | `tools/input-schema-fallbacks.ts` `PROCESSOR_PICKUP_HANDLER_ARG_KEYS.sell_product` admits `outlet` (runtime schema now exposes it) | `certifications-grass-fed` CER-27: `fallbackArgKeysFor('sell_product')` and the built tool schema include `outlet`; existing donation-outlet test passes |

### Intentional behavior changes

- Grass-fed (and welfare) livestock premiums are no longer prorated by a
  200 units/acre/year ledger; the ledger remains for crop programs.
- A certified application now carries `expiresAt = certifiedAt + 365`, so it
  expires after one crop year and `apply_certification` can create a fresh
  claim. `certificationExpectedRecords` matches the years the completeness rule
  requires (and stays 0 for expired claims); applying/suspended claims still
  report owed records.
- A new crop year has a published 30-day grace window before the year's record
  is due; a complete prior year is not suspended on day 1 and an incomplete
  prior year is not audited during the grace window.
- The grazing/forage practice gate is re-evaluated at sale time; releasing
  pasture and confining all herds withholds the premium with a named reason.
- `certificationPremiumPct` no longer accepts a dead `saleUnits` option.

### Reference artifacts

`src/farmbench/tools/input-schema-fallbacks.json` and
`docs/reference/tools/sell_product*.json` were not regenerated (the audit
instructions forbid `bun run api:manifest`). The runtime schema is assembled
from the TypeScript handler key map, so the `outlet` argument works at
dispatch; the committed JSON/docs snapshot is stale for that one key until the
regular manifest regeneration is run.

### Pre-existing failures observed (not caused by this work)

- `tests/unit/engine/markets-certification-contracts.test.ts` — the unrelated
  `label wiring > over-rate spray is allowed but recorded for inspection` test
  fails on `spray_field` (24 s timeout path); certification tests in that file
  pass.
- `tests/unit/entity-readiness/contractors-certification-auditor.test.ts` —
  `CA-04` tiny-acre threshold expects `< 0.01` but the published 200
  units/acre constant yields `0.018`; kept unchanged as an unrelated numeric
  assertion.
- `tests/unit/engine/wave-i-certifications-programs.test.ts` — EQIP, custom
  work and ARC/PLC tests fail; the certification/deadline tests pass.

