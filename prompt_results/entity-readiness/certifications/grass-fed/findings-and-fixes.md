# Findings and fixes - `grass_fed` certification

Source-first findings from the current working tree (HEAD `4c62961`, 2026-12-16, plus uncommitted modifications). No test, probe or provider call was run. Severity follows the prompt rubric: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

Counts: **1 Critical, 3 High, 9 Medium, 8 Low** (21 total; `CER-02`, `CER-07`, `CER-13` preserve prior open ids).

| Id | Severity | Title |
|---|---|---|
| GFA-01 | Critical | Zero-rounded certification fee reaches the ledger and throws `HARNESS_ERROR` |
| GFA-02 | High | Per-acre fee with an uncapped livestock premium: 1 cent buys the full 10% |
| GFA-03 | High | Record audit accepts any corroborated work: no grass-fed practice check |
| GFA-04 | High | New-year record requirement has no grace or alert and can suspend a compliant claim |
| GFA-05 | Medium | Grass-fed enrolment gate ignores assigned pasture and paddock grazing |
| GFA-06 | Medium | Field-history corroboration is dead and work orders corroborate on due day |
| GFA-07 | Medium | Sale and Night audits can suspend and fine the same seeded event twice |
| GFA-08 | Medium | One caught claim zeroes every certification premium on the sale |
| GFA-09 | Medium | `compile_audit_packet` is a second audit authority with inconsistent consequences |
| GFA-10 | Medium | Processed dairy/meat goods bypass certification at every outlet |
| CER-07 | Medium | Certified applications never expire or renew |
| CER-02 | Medium | Shared acreage-over-sale-units proration is dimensionally wrong |
| CER-13 | Medium | Species-level coverage: no herd-level grazing check at sale |
| GFA-11 | Low | `answers` advertised but always rejected; `notes` silently ignored |
| GFA-12 | Low | Observation omits enrolled acres, fee paid, next audit and enabling tool |
| GFA-13 | Low | Reinstatement deadline is emitted for the current day |
| GFA-14 | Low | Sale paths read raw catalog definitions; enrolment adds the transitional fallback |
| GFA-15 | Low | `observe-views` reads the certification JSON directly, not the run catalog |
| GFA-16 | Low | `get_nmp_status` certification row is permanent and uses stored status |
| GFA-17 | Low | `outlet` is read by `sellLivestockProduct` but not advertised for `sell_product` |
| GFA-18 | Low | `lastAuditPassed` is written false on a missed draw |

---

## GFA-01 - Critical - Zero-rounded certification fee reaches the ledger and throws `HARNESS_ERROR`

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#createCertificationApplication` (fee computed at lines 861-866, only `feeCents < 0` rejected); `src/farmbench/tools/registry/certification.ts` `apply_certification` (acres validation lines 137-152, ledger post lines 198-214); `src/farmbench/engine/certifications.ts#certificationReinstatementFeeCents` (lines 955-967); `src/farmbench/tools/registry/compliance.ts` `reinstate_certification` (fee lines 1105-1145); `src/farmbench/engine/ledger.ts#validatePostingEntries` (line 677 requires positive amounts).

**Claim check:** `apply_certification` accepts any `acres > 0`. `feeCents = Math.round(1200 * acres)` is 0 for `acres < 0.0004167`, and `createCertificationApplication` admits 0. The handler then calls `postLedgerEntry` with two 0-cent legs, which throws `TypeError('ledger entry amount must be a positive safe integer')`. The dispatcher classifies a `TypeError` as `HARNESS_ERROR` (`src/farmbench/tools/tool-codes.ts#classifyToolError`), appends a harness fault, and the provider day resolves to `agent_failure`/`harness_error`, which is non-rankable. This is a valid agent call producing a harness crash, not a specific domain rejection.

**Fix:** In `apply_certification`, after the acreage bound, compute the fee with the same rounding as the engine and return a domain rejection when it is below one cent:
```ts
const roundedFeeCents = Math.round(definition.fee_cents_per_acre * acresValue);
if (roundedFeeCents < 1) {
  return { state, code: 'VALIDATION_ERROR', data: {
    acres: acresValue,
    reason: 'certification fee rounds to zero cents',
    minimumAcres: definition.fee_cents_per_acre > 0 ? 1 / definition.fee_cents_per_acre : 0,
    enablingTool: 'apply_certification',
  }};
}
```
Also make `createCertificationApplication` reject `feeCents < 1` (not just negative) so no zero-fee application can ever persist, and have `certificationReinstatementFeeCents` throw a typed domain error that the reinstatement handler converts to `VALIDATION_ERROR` instead of letting it reach the dispatcher.

**Positive regression:** `apply_certification {certification: 'grass_fed', acres: 0.0004}` returns `VALIDATION_ERROR` with `minimumAcres`, leaves `extendedSystems.certifications`, cash and ledger unchanged, and records no harness fault (`session.harnessErrors.length === 0`).

**Negative regression:** `apply_certification {certification: 'grass_fed', acres: 0.01}` posts a 12-cent fee, persists one certified application with `feeCents: 12`, and `finance.cashCents` falls by exactly 12.

---

## GFA-02 - High - Per-acre fee with an uncapped livestock premium: 1 cent buys the full 10%

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` lines 322-331 (`const saleUnits = isLivestockProductCertification(definition) ? undefined : options?.saleUnits;`); `src/farmbench/catalog/data/certifications/certifications.json` lines 87-99 (`fee_cents_per_acre: 1200`, `product_ids`); `src/farmbench/tools/registry/certification.ts` acres selection lines 137-152.

**Claim check:** For livestock-product programs the premium is the flat published 10%, independent of sale volume and enrolled acres, while the fee is `1,200 × caller-chosen acres`. `acres = 0.001` posts a 1-cent fee and confers the same 10% on unlimited milk, wool, cull-cow and lamb sales. The holding-basis NAV bucket then credits that 1 cent back, so the fee is not even a net score cost. `#certificationPremiumPct`'s own `prorationBasis` string says "livestock product premium is not acreage-prorated", so the asymmetry is explicit rather than accidental, but the fee remains purely nominal.

**Fix:** Make the fee and the benefit share one acreage basis. In `apply_certification`, for livestock-product definitions derive a minimum enrolled acreage from state and refuse below it:
```ts
const minimumAcres = Math.max(1, grazeablePastureAcres(state.fields),
  state.livestock.length > 0 ? totalAcres * herdShare : 0);
if (acresValue < minimumAcres - 1e-9) return { state, code: 'VALIDATION_ERROR',
  data: { acres: acresValue, minimumAcres, reason: 'enrolled acreage must cover the grazed land base' } };
```
Optionally also pass an `eligibleSaleAcres` into `certificationPremiumPct` and cap the livestock rate at `min(1, application.acres / eligibleSaleAcres)` instead of skipping proration entirely. Either change removes the 1-cent enrolment.

**Positive regression:** A farm with 40 pasture acres calling `apply_certification {certification:'grass_fed', acres: 1}` gets `VALIDATION_ERROR` naming `minimumAcres: 40`.

**Negative regression:** The same farm enrolling 40 acres pays 48,000 cents and the milk sale still reports `certificationPremiumPct: 10`.

---

## GFA-03 - High - Record audit accepts any corroborated work: no grass-fed practice check

**Evidence:** source-verified. (The species-level diet limitation is disclosed in the catalog description; the audit blindness is not.)

**Where:** `src/farmbench/engine/certifications.ts#certificationRecordHasEvidence` lines 355-369, `#certificationEvidenceCorroborated` lines 533-575, `#certificationRecordsComplete` lines 594-625; `src/farmbench/tools/registry/certification.ts` `log_certification_record` lines 283-346; the only practice gate is `#certificationPracticeReady` at enrolment.

**Claim check:** A record is valid with any non-empty free-text `kind` and any dated completed field/herd work. The referenced herd need not be a species covered by the program (a layer flock corroborates a grass-fed record), and the referenced field operation need not be grazing (a corn planting work order corroborates a `kind: 'grazing'` record). `certificationRecordsComplete` counts only `certificationRecordHasEvidence`, so once the audit is satisfied the premium pays on milk from confined herds. Enrolment itself can be satisfied by a forage stand with no grazing animal at all (`#certificationPracticeReady` lines 471-489).

**Fix:** Add a state-derived practice predicate and use it in both the tool and the completeness gate:
```ts
export function certificationPracticeMatches(definition, state, record): boolean {
  if (definition.category !== 'grass_fed') return true;
  // herd evidence: covered species AND on pasture on the record day
  if (record.herdId) {
    const herd = state.livestock.find(h => h.id === record.herdId);
    return herd !== undefined && GRASS_FED_SPECIES.has(herd.speciesId) &&
      (herd.paddockId !== undefined || herd.housing === 'range');
  }
  // field evidence: pasture assigned or forage stand, plus kind mapped to the order's operation
  const field = state.fields.find(f => f.id === record.fieldId);
  return field !== undefined && ((field.pastureAcres ?? 0) > 0 || isForageCropId(marketCrop(field.cropStand?.cropId ?? '')));
}
```
Constrain `kind` to a closed vocabulary and match it to the referenced work order's operation (`graze_paddock`, `rotate_pasture`, `assign_pasture`, forage harvest). Call it from `log_certification_record` before `recordCertificationPractice`, and from `certificationRecordsComplete` so a legacy invalid record cannot count.

**Positive regression:** A grass-fed record citing a completed corn planting order, or a layer-flock hoof trim, is rejected with `VALIDATION_ERROR` and a reason naming the required grazing operation.

**Negative regression:** A record citing a completed `rotate_pasture`/`graze_paddock` order (or a field with assigned pasture) on the declared day is accepted, counts toward `recordsComplete`, and the milk sale pays 10%.

---

## GFA-04 - High - New-year record requirement has no grace or alert and can suspend a compliant claim

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#certificationRecordsComplete` lines 615-623 (requires `annual` records for **every calendar year** from `startedAt.yearIndex` to `clock.yearIndex`); `#certificationExpectedRecords` lines 337-352 (counts **anniversary** years); `#auditCertificationsNight` lines 776-783 (first incomplete Night of the year draws once); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (no annual-record deadline).

**Claim check:** An application enrolled in year 0 with its year-0 record is incomplete at year 1 day 1, because the loop already demands a year-1 record. `certificationExpectedRecords` still reports 1 at that moment, and no alert or deadline names the requirement. On the first Night of year 1 the 20% audit can fire, suspend for 365 days and post a 50,000-cent fine, before the agent has had a day-1 field or herd operation to corroborate a year-1 record. The same mismatch appears in `get_certifications` (expected 1, `recordsComplete` false) and in the sales slice.

**Fix:** Give the annual requirement an explicit, shared deadline basis. Simplest: count records over rolling 365-day windows from `startedAt` in both `#certificationRecordsComplete` and `#certificationExpectedRecords`; or keep calendar years but add a grace window:
```ts
const newYearGraceDays = 30;
const yearsElapsed = clock.yearIndex - application.startedAt.yearIndex;
const currentYearComplete = clock.day > newYearGraceDays
  ? recordsFor(clock.yearIndex) >= annual
  : true;
```
and add a `certification_records_due` deadline in `namedDeadlines` (due day 1 or grace end, `enablingTool: 'log_certification_record'`) plus an observation alert. Do not let `#auditCertificationsNight` draw against a year whose grace has not elapsed.

**Positive regression:** Year 1 day 1 after a complete year 0: `recordsComplete` stays true through the grace, `expectedRecords` is 2, a `certification_records_due` deadline appears, and Night records no audit draw.

**Negative regression:** After the grace with no year-1 record: `recordsComplete` false, the deadline/alert fires, and the Night audit may suspend as today.

---

## GFA-05 - Medium - Grass-fed enrolment gate ignores assigned pasture and paddock grazing

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#certificationPracticeReady` lines 471-489; contrast `src/farmbench/engine/observe-views.ts#grassFedCertificationView` lines 1178-1190 (`paddockId !== undefined || housing === 'range'`, `grazeablePastureAcres`); writers `src/farmbench/tools/registry/housing.ts#invokeAssignPasture` lines 1027-1070 (writes `pastureAcres`, `forageKgHa`) and `#invokeRotatePasture` lines 618+ (writes `paddockId`).

**Claim check:** The gate accepts only `herd.housing === 'range'`, a non-empty `extendedSystems.forage.fields`, or a `cropStand` of `alfalfa`/`cover_mix`. Assigning pasture and rotating a herd onto a paddock - the actual grazing workflow - leave `housing` at `confined` unless the caller separately passes a housing id, and the pasture field has no `cropStand` by construction. The observation card therefore reports the farm as grazing while `eligibility.ready` is false.

**Fix:** Extract one shared predicate (e.g. `hasGrazingEvidence(state)` in `engine/certifications.ts` or `engine/housing-grazing.ts`) that includes `state.fields.some(f => (f.pastureAcres ?? 0) > 0)` and `state.livestock.some(h => h.paddockId !== undefined)` as well as the existing three checks, and use it in both `certificationPracticeReady` and `grassFedCertificationView`.

**Positive regression:** `assign_pasture {fieldId:'F-001', acres:20}` then `apply_certification {certification:'grass_fed', acres:20}` succeeds.

**Negative regression:** A farm with no pasture, paddock, forage stand, forage harvest state or range housing still returns `FIELD_PRACTICE_INELIGIBLE` with the grazing reason.

---

## GFA-06 - Medium - Field-history corroboration is dead and work orders corroborate on due day

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` lines 563-573; `src/farmbench/engine/state/field-state.ts#FieldHistoryEntry` lines 433-437.

**Claim check:** `FieldHistoryEntry` is `{cropId, yearIndex, yieldPerAcre?}` with no `day`, so `(entry as { day?: number }).day` is always `undefined` and never equals `evidence.day` (1..365). Field history - the record of what actually happened - can never corroborate. The work-order branch compares `order.dueDay`/`dueYearIndex`, not the day the order completed, so a late-completed operation corroborates a record back-dated to its due day while a record dated on the real completion day fails.

**Fix:** In `#certificationEvidenceCorroborated`, replace the cast with an explicit typed check; either add `day` (and an order id) to `FieldHistoryEntry` at its writer and read it, or delete the branch. For work orders, use the completion clock (`clockAtTick(order.lastProgressTick)` or a persisted `completedDay/completedYearIndex`) instead of `dueDay/dueYearIndex`.

**Positive regression:** A planting completed on year 0 day 120 is corroborated by a record dated day 120 (and by its field-history row once `day` is stamped).

**Negative regression:** A record dated the order's due day 110, when the order completed on day 120, is rejected.

---

## GFA-07 - Medium - Sale and Night audits can suspend and fine the same seeded event twice

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#certificationNightAuditKey` lines 651-657 and `#auditCertificationsNight` lines 776-783 (yearly marker written only here); `#resolveCertificationSale` lines 1154-1180 (draws and fines without writing the marker); `src/farmbench/tools/registry/compliance.ts` `reinstate_certification`.

**Claim check:** The sale audit and the Night audit use the identical seeded coordinate `(seed, events, day, night-phase, certification, applicationId)`. If a sale on day X catches fraud, the claim is suspended and fined. `reinstate_certification` can lift the suspension the same day for a fee. Night then sees a certified, record-incomplete application, finds no `certification_audited:<id>:<year>` marker (the sale never wrote one), draws the same firing value, and suspends and fines again - two violations and 100,000 cents of fines for one day's draw.

**Fix:** Centralize the audit in one helper, e.g. `auditCertificationOnce(state, application, definition, clock, seed, recordViolation)` that writes `certificationNightAuditKey` (rename to `certificationAuditedKey`) and is called by both `#auditCertificationsNight` and `#resolveCertificationSale`; both paths must skip an application whose marker for the current year exists.

**Positive regression:** A sale on day 50 catches fraud, the agent reinstates, and Night on day 50 posts no second suspension or fine (one violation, one 50,000-cent fine).

**Negative regression:** A fresh incomplete application with no marker is still audited once by Night.

---

## GFA-08 - Medium - One caught claim zeroes every certification premium on the sale

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#resolveCertificationSale` lines 1151-1181 (`fraudCaught` is farm-wide; `const paidPct = fraudCaught ? 0 : premiumPct`).

**Claim check:** The audit loop covers every active claim that covers the product. One caught claim (for example an incomplete welfare application on a milk sale) sets `fraudCaught` and zeroes the grass-fed premium even when the grass-fed application's own records are complete and it was not suspended.

**Fix:** Track caught application ids and compute the paid rate from the surviving claims instead of a global boolean, e.g. `paidPct = max over active claims not in caughtIds of rateFor(claim)`; keep the caught claims suspended and report each claim's withheld reason separately.

**Positive regression:** grass_fed records complete, welfare records incomplete and caught: the sale still pays 10% from grass_fed, welfare is suspended and its withheld reason is reported.

**Negative regression:** grass_fed incomplete and caught: the grass-fed premium is 0 and the claim is suspended.

---

## GFA-09 - Medium - `compile_audit_packet` is a second audit authority with inconsistent consequences

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/labor.ts` `compile_audit_packet` lines 1863-1933; `src/farmbench/engine/labour-management.ts#applyCertificationInspection` lines 442-505 (line 470 pushes a missed draw into `passedApplicationIds`; only suspension is written, no violation or fine).

**Claim check:** The tool defaults `enforceInspection` to true, so a bare call mutates certification state. When the seeded draw fires it suspends without recording a violation or posting the 50,000-cent fine the Night and sale paths charge. When the draw misses it reports the application in `passedApplicationIds` and emits `AUDIT_PASSED` with the message "inspection passed: filed farm keeps its premium", although no pass occurred. It also passes raw catalog definitions (not `certificationsWithTransitional`) and reads the stored `application.status` in the packet.

**Fix:** Route the enforced path through the same `auditCertificationOnce` helper as GFA-07 (marker, violation, fine, derived status), and on a miss put the id only in `auditDrawMissedApplicationIds`, emit `AUDIT_SKIPPED`, and leave the claim certified. Default `enforceInspection` to false for a read-shaped tool, or rename it to an explicit audit action.

**Positive regression:** `compile_audit_packet {enforceInspection:true}` on an incomplete claim with a firing draw produces the same suspension, violation and 50,000-cent fine as Night, with an `AUDIT_FAILED` notice.

**Negative regression:** A missed draw produces no suspension, no `AUDIT_PASSED` notice, an `AUDIT_SKIPPED` notice, and the claim stays certified.

---

## GFA-10 - Medium - Processed dairy/meat goods bypass certification at every outlet

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/markets.ts` `sell_product` finished-good branch lines 927-961 (returns before `sellLivestockProduct`); `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`.

**Claim check:** Milk or cull meat processed into a `processed_*` finished good never passes through `resolveCertificationSale`; the finished-good sale pays the register price with no grass-fed stage. The raw lot's premium was never paid either (premium is paid only at sale), so on-farm processing forfeits the badge entirely with no notice.

**Fix:** Stamp the source certification application (and its coverage) on the finished lot in `processValueAddedBatch`, and in the finished-good branch call `resolveCertificationSale` with the source application's coverage before pricing, or at minimum return an explicit `certificationForfeited: 'processed_on_farm'` field and a notice so the agent knows the premium is lost.

**Positive regression:** Milk from a certified grass-fed dairy processed into cheese and sold yields the 10% premium (or a disclosed forfeiture notice, if the product policy is raw-only).

**Negative regression:** Non-certified raw milk yields no premium either way.

---

## CER-07 - Medium (preserved id) - Certified applications never expire or renew

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#createCertificationApplication` lines 852-888 (no `expiresAt`), `#certificationStatus` lines 93-98 (expiry branch unreachable without it), `#reinstateCertification` 974-1015, `apply_certification` duplicate check lines 122-136.

**Claim check:** No writer sets `expiresAt`; `certificationStatus` can never return `expired`; re-enrolment is blocked forever; the NAV bucket keeps the fee asset forever. The annual record requirement gates the premium but not the status or the fee.

**Fix:** Set `expiresAt = certifiedAt + 365` (or a catalog term) when the application is created, renew it when the year's record is filed (or mark it expired when the record deadline passes), and let `apply_certification` accept a new application after expiry. Keep the suspension bounds.

**Positive regression:** At year 1 day 366 with no year-1 record the status is `expired`, the premium stops, and a new application is accepted.

**Negative regression:** With a year-1 record filed, the status stays `certified` across the boundary and no renewal fee is charged twice.

---

## CER-02 - Medium (preserved id) - Shared acreage-over-sale-units proration is dimensionally wrong

**Evidence:** source-verified; `grass_fed` is exempt because livestock premiums ignore sale units.

**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` lines 324-331.

**Claim check:** `premium_pct * min(1, application.acres / saleUnits)` compares acres to bushels, pounds or bunches. The effective total premium becomes `pct × acres × unitPrice`, so the cap depends on the sale unit's price and magnitude rather than the production from the enrolled acres. A 40-acre enrolment selling 10 bu gets the full rate on 10 bu, while 400 bu gets one tenth of the rate.

**Fix:** Prorate by a share with consistent units - `enrolledShare = application.acres / totalProductiveAcres` (or expected production from enrolled acres, converting bushels to acres with the crop's expected yield) - and pay `premium_pct * enrolledShare` on every sale, publishing that basis in `prorationBasis`.

**Positive regression:** 40 enrolled acres of a 40-acre farm pays the full rate on every sale; 20 of 40 acres pays half, and the basis string names the share.

**Negative regression:** A 4-bushel sale on 40 enrolled acres does not earn ten times the intended per-acre premium.

---

## CER-13 - Medium (preserved id) - Species-level coverage: no herd-level grazing check at sale

**Evidence:** source-verified; the diet limitation is disclosed in the catalog description ("Per-animal diet is not tracked, so coverage is species-level").

**Where:** `src/farmbench/engine/certifications.ts#certificationCoversCrop` lines 234-243; `#resolveCertificationSale` (no herd or lot argument); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` lines 921-932.

**Claim check:** Once the farm-level application is certified and its records complete, milk from a confined dairy herd pays the same 10% as milk from a pasture herd. The only outlet distinction is processor versus alternate outlet. This is disclosed as a scope limit, but it means the badge does not follow the animals.

**Fix:** Pass the source herd ids (available from lot lineage in `sellLivestockProduct`) into `resolveCertificationSale` and require at least one covered herd on pasture (`paddockId` or `housing === 'range'`) for the livestock premium; otherwise pay the rate but publish `grassFedHerdEligible: false` and a reason. A stricter variant withholds the premium for non-grazing herds.

**Positive regression:** A dairy herd with `paddockId` set gets 10%.

**Negative regression:** A confined dairy herd with no paddock gets 0 (or a disclosed ineligible reason) instead of 10%.

---

## GFA-11 - Low - `answers` advertised but always rejected; `notes` silently ignored

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/certification.ts` `apply_certification` schema lines 89-101; `src/farmbench/tools/input-schema-fallbacks.ts` `AUDITED_TOOL_ARG_KEYS.apply_certification` lines 548-560; `COMMON_TOOL_ARG_KEYS` includes `notes` (line 1329).

**Claim check:** `answers` is declared in the tool schema, classified `unsupported`, and therefore always rejected by `unsupportedToolArgs`; `notes` is in the common surface, so the boundary treats it as honoured, but the handler never reads or echoes it.

**Fix:** Remove `answers` and `notes` from the `apply_certification` input schema (or honour `notes` by storing it on the application and echoing it, and reject `answers` explicitly in the handler with a reason).

**Positive regression:** A call with `notes: '...'` either persists/echoes the note or fails with `additionalProperties` at the boundary, never silently drops it.

**Negative regression:** `confirm: true` still works for an unreachable transition.

---

## GFA-12 - Low - Observation omits enrolled acres, fee paid, next audit and enabling tool

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/observe-views.ts#grassFedCertificationView` lines 1212-1244; `src/farmbench/engine/observe.ts#GrassFedCertificationObservation` lines 2576-2617; `src/farmbench/tools/registry/certification.ts#get_certifications` lines 408-503 (enabling tool lines 486-495); `src/farmbench/engine/observe-alerts.ts` (no withheld-outlet reason).

**Claim check:** Neither the card nor the read tool exposes `application.acres` or `application.feeCents`; the card has no `enablingTool` or next audit day; `get_certifications` returns `enablingTool: 'get_certifications'` for a certified complete application and `log_certification_record` for a suspended one with incomplete records, never `reinstate_certification`. Selling milk at an alternate outlet filters the program out before the withheld reason is computed, so no notice explains the missing 10%.

**Fix:** Add `acres`, `feeCentsPaid`, `nextAuditDay` (from `auditSchedule.nextDay`), and `enablingTool` (suspended -> `reinstate_certification`, incomplete -> `log_certification_record`, else `get_certifications`) to the card and the tool result; in `sellLivestockProduct`, when the processor gate excludes a livestock certification, attach a `certificationWithheldReason: 'non-processor outlet'` to the result.

**Positive regression:** A suspended grass-fed application's card and `get_certifications` row name `reinstate_certification`, show the enrolled acres and fee, and the next audit day.

**Negative regression:** A complete certified application names `get_certifications` and shows no suspension hint.

---

## GFA-13 - Low - Reinstatement deadline is emitted for the current day

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` lines 772-781.

**Claim check:** `push('certification:<id>:reinstatement', ..., yearIndex, day, ...)` passes the current clock as the due date, so `daysUntil` is always 0 and the deadline never shows the actual suspension end (`suspendedUntilYearIndex/Day`).

**Fix:** Pass `application.suspendedUntilYearIndex ?? yearIndex` and `application.suspendedUntilDay ?? day` as the due coordinates (and keep the enabling tool).

**Positive regression:** A suspension ending year 1 day 50 shows `daysUntil` 50 when read on year 0 day 365.

**Negative regression:** An application without suspension bounds emits no reinstatement deadline.

---

## GFA-14 - Low - Sale paths read raw catalog definitions; enrolment adds the transitional fallback

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 912-913; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 390-391; `src/farmbench/tools/registry/market-channels.ts` lines 556-557; contrast `src/farmbench/tools/registry/certification.ts#definitionsFrom` and `src/farmbench/engine/finance/lending-night.ts` (Night wraps in `certificationsWithTransitional`).

**Claim check:** If a catalog omits `organic_transitional`, enrolment still offers the engine fallback definition but sale-path resolution would not find the application's definition, so the premium and audit would silently not apply. The shipped catalog includes it, so this is latent drift, not a current grass-fed failure.

**Fix:** Use one `definitionsFrom(context)` helper (catalog plus `certificationsWithTransitional`) at every certification consumer, including the three sale paths and `compile_audit_packet`.

**Positive regression:** With a catalog lacking `organic_transitional`, an application enrolled under the fallback still resolves at sale and pays its 9%.

**Negative regression:** The shipped catalog's behavior and premium are unchanged.

---

## GFA-15 - Low - `observe-views` reads the certification JSON directly, not the run catalog

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/observe-views.ts` line 1 (`import certificationCatalog from '../catalog/data/certifications/certifications.json'`) used at lines 1106 and 1171.

**Claim check:** Observation reads the shipped JSON module while enrolment and audit read `context.catalog.certifications.certifications`. In a run with a modified catalog bundle the card could advertise terms different from those the tool enforces.

**Fix:** Resolve the certification definitions from the invocation context (or a single engine catalog authority) instead of importing the JSON.

**Positive regression:** A run whose catalog changes the grass-fed premium shows the changed premium on the card and pays it.

**Negative regression:** The default run shows 10% and 1,200 cents per acre unchanged.

---

## GFA-16 - Low - `get_nmp_status` certification row is permanent and uses stored status

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/compliance.ts#complianceRequirements` lines 972-990.

**Claim check:** Every application gets a row for the whole year even when records are complete; `status` is the stored label (which stays `suspended` after a suspension lapses) and `dueDay` is `startedAt.day` for a certified application, so the row can point at `reinstate_certification` when the derived status is already certified.

**Fix:** Use `#certificationStatus` (derived) and a real due day (`suspendedUntil*`, or the record deadline), and omit the row when `#certificationRecordsComplete` is true.

**Positive regression:** A complete certified application produces no certification requirement row.

**Negative regression:** A suspended application produces a row with `reinstate_certification` and the suspension end day.

---

## GFA-17 - Low - `outlet` is read by `sellLivestockProduct` but not advertised for `sell_product`

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 915-920 (`stringArg(input, 'outlet')`); `src/farmbench/tools/registry/markets.ts` `sell_product` entry lines 912-918 (no hand-written schema); `src/farmbench/tools/input-schema-fallbacks.ts` has no `sell_product` entry and no `outlet` key.

**Claim check:** The alternate milk outlets (`MILK_ALTERNATE_OUTLETS`) are only reachable by passing `outlet`, which a provider-facing agent cannot discover from the schema or description (dispatch may still tolerate it because the domain schema is open).

**Fix:** Declare `outlet` in the `sell_product` provider schema as an enum of `processor` plus `MILK_ALTERNATE_OUTLETS`, and describe that only the processor outlet pays livestock certification premiums.

**Positive regression:** A native caller can select `outlet: 'donation'` and receives the documented no-premium settlement.

**Negative regression:** An unknown outlet is rejected with `allowedOutlets` and no sale occurs.

---

## GFA-18 - Low - `lastAuditPassed` is written false on a missed draw

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight` lines 791-812.

**Claim check:** The audit only runs on applications with incomplete records, and it writes `lastAuditPassed: false` before the draw. A miss is therefore indistinguishable from a caught fraud in `lastAuditPassed` (only `lastAuditSkipped`/the skip marker distinguishes it), and a fully compliant application never records a pass because it is skipped entirely.

**Fix:** Write `lastAuditPassed: false` only when the draw fires; on a miss leave the field unchanged and record `lastAuditSkippedYearIndex`. Optionally record a pass when records are complete and the yearly audit slot is reached.

**Positive regression:** A missed draw leaves `lastAuditPassed` unchanged and sets a skipped marker.

**Negative regression:** A fired draw sets `lastAuditPassed: false` and suspends.
