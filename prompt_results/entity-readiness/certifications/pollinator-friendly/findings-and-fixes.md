# Findings and fixes - pollinator friendly (`pollinator_friendly`)

Worked example for every number: seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No test, probe or provider was run; every finding is source-verified unless marked otherwise.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | CER-02, PF-N5 |
| Medium | 8 | PF-N2, PF-N6, PF-N7, PF-N8, PF-N9, PF-N10, PF-N11, PF-N15 |
| Low | 6 | PF-N4, PF-N12, PF-N13, PF-N14, CER-07, CER-16 |

## Previously reported and resolved (verified in current source; not re-reported)

- **PF-N1** - resolved: `certificationPracticeReady` requires a low-drift ticket or habitat work through `certificationLowDriftTicketRecorded`/`certificationHabitatWorkRecorded` with `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15` (`certifications.ts:371-433,506-515`).
- **CER-01** - resolved: the sales credentials slice publishes `recordsComplete` from `certificationRecordsComplete` and an enabling tool (`observe-views.ts:1631-1657`).
- **CER-05** - resolved: `log_certification_record` refuses evidence-free calls and uncorroborated evidence (`certification.ts:300-346`).
- **CER-04 / CER-06** - resolved per the prompt notes; the Night audit and suspension are live (`lending-night.ts:132-144`).

---

## CER-02 - Premium proration mixes acres with sale units and resets per sale

- **Severity:** High (preserved id)
- **Status:** Open, re-verified in current source
- **Evidence:** `certificationPremiumPct` computes `premium_pct * min(1, application.acres / saleUnits)` (`src/farmbench/engine/certifications.ts:327-330`). Every caller passes the lot quantity in its product unit as `saleUnits` (`markets-tool-sell-spot.ts:399`, `market-channels.ts:1185`, `logistics.ts:1874`, `registry-livestock-sales.ts:927`, `markets-specialty.ts:1767-1769`, `markets.ts:862`). There is no cumulative cap, and `prorationBasis` is returned by `resolveCertificationSale` (`certifications.ts:1085-1099`) but published only by the forage sale (`markets.ts:895`).
- **Consequence:** on the worked example (40 acres, 2,200 bu, 1,150 c/bu) one honest sale earns 6% x 40/2,200 = 0.109% (~2,760 cents) against a 40,000-cent fee, while 55 sales of 40 bu earn the full 6% (~151,800 cents). Enrolling 1 acre for 1,000 cents and selling 1 bu at a time earns the full 6% on everything.
- **Fix:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` and `#resolveCertificationSale` - replace the per-sale `acres/saleUnits` ratio with a crop-year premium budget keyed to the application (e.g., persist `certification_premium_paid:<applicationId>:<yearIndex>` on `programsState.applications`, cap the cumulative premium at `premium_pct x enrolled acres` converted through a real acre basis, and derive the per-sale rate from the remaining budget). Also surface `appliedPremiumCents`, `prorationBasis` and `enrolledAcres` in every sale result (the fields already exist on `CertificationSaleOutcome`).
- **Positive regression:** enrol 1 acre, sell 100 bu in 100 calls of 1 bu; the sum of premiums must not exceed the one-acre budget, and one 100-bu sale must pay the same total as 100 split sales.
- **Negative regression:** a non-covered crop and a suspended application each pay exactly 0 at every outlet, and a second application cannot share the first one's budget.

## PF-N5 - Habitat practice gate accepts an uncorroborated free-text log entry

- **Severity:** High
- **Status:** Open
- **Evidence:** `certificationHabitatWorkRecorded` accepts `state.extendedSystems.operationsLog` entries when `entry.filedByAgent` is true and `entry.action.toLowerCase().includes('habitat')` (`src/farmbench/engine/certifications.ts:420-432`). `file_log_entry` writes any 1-64 character action with no cost, work-order binding or corroboration (`src/farmbench/tools/registry/records.ts:20-53`; `src/farmbench/engine/operations-log.ts:199-248`). Machine-filed entries from completed work orders are explicitly excluded because `autoLogEntryForWorkOrder` sets `filedByAgent: false` (`operations-log.ts:92-113`). The ecosystem route also bottoms out in the same log (`ecosystem-markets.ts:300-311`), and the first habitat test treats any covered crop stand as habitat (`certifications.ts:491-498`). This contradicts the published claim "Enrolment is state-gated ... never on caller answers" (`certification.ts:88`).
- **Fix:** `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` - remove the free-text branch or require `entry.workOrderId` bound to a completed habitat-bearing order (an allowlist of operations such as a cover-mix planting or a beneficial release), and require the entry's day/year to be in the current certification year. Prefer a verified ecosystem habitat record (`status: verified`) over a pending one.
- **Positive regression:** `file_log_entry {action: 'habitat', targetId: 'F-001'}` on a soybean stand with no completed work leaves `apply_certification` at `FIELD_PRACTICE_INELIGIBLE`.
- **Negative regression:** a completed cover-mix planting on `F-001` (or a verified eco-biodiversity record on an eligible field) makes `certificationPracticeReady` ready.

## PF-N2 - Field-history corroboration can never match, and record kind is not checked

- **Severity:** Medium (expanded from the prior Low)
- **Status:** Open
- **Evidence:** `certificationEvidenceCorroborated` reads `(entry as { day?: number }).day` from `FieldHistoryEntry` (`src/farmbench/engine/certifications.ts:563-566`), but `FieldHistoryEntry` is `{cropId, yearIndex, yieldPerAcre?}` with no `day` (`src/farmbench/engine/state/field-state.ts:432-437`). The committed test `tests/unit/admin-fixes-certification.test.ts:152-178` asserts a history entry with no day corroborates evidence day 1 - a contradiction with current source (committed-artifact). The work-order branch matches only field and due date, never `order.operation` against `record.kind` (`certifications.ts:567-573`).
- **Fix:** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` - either add `day` to `FieldHistoryEntry` and write it at harvest-history creation (`src/farmbench/engine/field-history.ts`), or delete the history branch and document work-order-only corroboration; and match `order.operation` to an allowlist derived from `record.kind`.
- **Positive regression:** a year-0 history row carrying day 10 corroborates a record with day 10.
- **Negative regression:** a record with day 11, or a record whose kind has no matching completed operation, is refused without mutation.

## PF-N6 - Low-drift predicate trusts caller-declared ticket fields

- **Severity:** Medium
- **Status:** Open
- **Evidence:** `certificationLowDriftTicketRecorded` accepts a completed `spray_field` order when `effect.bufferM >= 15`, `effect.stopRule` exists and `effect.readBack?.confirmed === true` (`src/farmbench/engine/certifications.ts:373-397`). Those values are copied verbatim from caller input at booking (`src/farmbench/engine/spray-ticket-terms.ts:526-587`; `tools/registry-work-orders.ts:2298`), and `bufferM` is never compared with the state-derived setback or the actual distance to a sensitive neighbour. `readBack` is a caller boolean (`spray-ticket-terms.ts:477-519`).
- **Fix:** `certificationLowDriftTicketRecorded` plus `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` - persist the engine-derived setback and sensitive distance at completion, require the ticket buffer to be at least that derived setback, and require a persisted read-back day/operator instead of a bare boolean.
- **Positive regression:** a spray with `bufferM: 15` on a field 5 m from a sensitive neighbour (derived setback above 15) does not count.
- **Negative regression:** a spray whose buffer meets the derived setback with a persisted read-back does count.

## PF-N7 - Habitat/spray practice duty is not persisted past enrolment

- **Severity:** Medium
- **Status:** Open
- **Evidence:** `certificationPracticeReady` runs only from `apply_certification` (and the grass-fed observation card) (`src/farmbench/tools/registry/certification.ts:180`; `observe-views.ts:1200`). `certificationRecordsComplete` counts any evidenced record and never inspects `record.kind` or re-checks habitat/low-drift (`src/farmbench/engine/certifications.ts:594-625`).
- **Fix:** `certificationRecordsComplete` (or a new `certificationPracticeSatisfiedForYear`) - for category `pollinator`, require at least one current-year record whose kind is in a habitat/spray allowlist and whose underlying work proves the practice; have the Night audit use the same helper.
- **Positive regression:** a year-1 record of kind "note" does not keep the premium.
- **Negative regression:** a year-1 record backed by a habitat order or low-drift pass does.

## PF-N8 - Pollinator readiness is hidden and the enabling tool is wrong while suspended

- **Severity:** Medium
- **Status:** Open
- **Evidence:** The sales credentials slice publishes status, record counts, crop ids and premium terms, but not enrolled acres, practice readiness, due date or payment day (`src/farmbench/engine/observe-views.ts:1622-1659`). There is a welfare card and a grass-fed card, but none for pollinator (`observe.ts:4089-4090,4353-4355`). `get_programs` never reads certifications (`src/farmbench/tools/registry/observe.ts:1304-1410`). `get_certifications` sets `enablingTool` to `get_certifications` for any non-certified status, so a suspended claim never names `reinstate_certification` (`src/farmbench/tools/registry/certification.ts:486-496`).
- **Fix:** `src/farmbench/engine/observe-views.ts` - add `pollinatorCertificationView` (status, acres, practice readiness, low-drift/habitat booleans, record due, proration rule, enabling tool) and include it in `buildObservation`; `certification.ts` - order the enabling tool as suspended -> `reinstate_certification`, expired -> `apply_certification`, certified and incomplete -> `log_certification_record`; add a certification block to `get_programs` or state in the description that `get_certifications` is the only read.
- **Positive regression:** a suspended pollinator claim's credentials row names `reinstate_certification`.
- **Negative regression:** a farm with no pollinator application gets no pollinator card.

## PF-N9 - Record writer is uncapped and the counter can grow without records

- **Severity:** Medium
- **Status:** Open
- **Evidence:** `recordCertificationPractice` appends duplicate records with no dedupe or cap (`src/farmbench/engine/certifications.ts:891-926`); the invariant throws once `records.length > 2000` (`src/farmbench/engine/state/invariants-extra.ts:930-936`), so the 2,001st legal filing becomes a Night-close harness `TypeError`. `assign_task records_filing` calls the writer with no evidence and increments `recordCount` (`src/farmbench/tools/registry/labor.ts:1431-1462`), and the invariant never reconciles `recordCount` with `records.length` (`invariants-extra.ts:921-922`).
- **Fix:** `recordCertificationPractice` - dedupe identical `{fieldId, herdId, kind, day, yearIndex}` records and refuse at a published `MAX_CERTIFICATION_RECORDS` with a specific code; `labor.ts` - make `records_filing` file real evidence or stop incrementing `recordCount`; `assertCertifications` - require `recordCount >= records.length` consistency.
- **Positive regression:** filing the same evidence twice leaves one record and one count.
- **Negative regression:** the 2,001st filing returns a tool rejection and the state stays valid.

## PF-N10 - NAV books the certification fee as a positive asset and a negative asset

- **Severity:** Medium (re-derived; same class as LCSA-05)
- **Status:** Open
- **Evidence:** `collectRawSums` adds `feeCents` when certified and subtracts it when suspended (`src/farmbench/engine/scoring.ts:861-870`). Holding NAV prices the bucket at par; forced NAV prices positive values at 0 but keeps negatives (`scoring.ts:943-946`; haircuts `1072-1075`). `navAssetTotalCents` includes the negative value (`scoring.ts:1378-1402`). The committed test `CA-10` asserts +15,000 certified and -15,000 suspended (`tests/unit/entity-readiness/contractors-certification-auditor.test.ts:660-690`).
- **Fix:** `src/farmbench/engine/scoring.ts#collectRawSums` - either drop the fee from NAV (it is a sunk expense already posted to cash) or split it into a non-negative prepaid asset with an amortization schedule plus a separate suspension penalty (the fine). Never include a negative value in the asset total.
- **Positive regression:** a certified application changes NAV by only the unamortized prepaid amount, and a suspension changes NAV by only the fine.
- **Negative regression:** a farm with no certifications contributes exactly 0 in both bases.

## PF-N11 - Three cash crop outlets bypass sale resolution

- **Severity:** Medium
- **Status:** Open
- **Evidence:** Forward-contract delivery calls `sellSpotLot` directly (`src/farmbench/engine/marketing-contracts.ts:1279-1304`); Night limit-order fills do too (`src/farmbench/engine/market-system.ts:1785-1800`); negotiated sales do too (`src/farmbench/tools/registry/advanced-systems.ts:780-798`). None calls `resolveCertificationSale`, so no premium is paid and no records/audit gate applies there.
- **Fix:** call `resolveCertificationSale` before `sellSpotLot` in those three paths (using the contract/lot crop id and quantity), or publish `certificationExcluded: true` with a documented reason and state it in the `pollinator_friendly` catalog description.
- **Positive regression:** a forward delivery of a certified crop reports the same premium or withheld reason as the equivalent spot sale.
- **Negative regression:** a suspended claim receives no premium at any of the three outlets.

## PF-N15 - Sale audit and Night audit can fine the same claim twice in one day

- **Severity:** Medium
- **Status:** Open
- **Evidence:** `auditCertificationsNight` guards with `certification_audited:<appId>:<yearIndex>` (`src/farmbench/engine/certifications.ts:776-782`), but `resolveCertificationSale` writes no marker (`certifications.ts:1154-1180`). Both call `certificationAuditFires` with the same seed, day, year and application id (`630-649`), so after a sale-caught suspension and same-day reinstatement the Night draw is deterministic and catches again: a second suspension and a second 50,000-cent fine (`settleCertificationFraudFines`, `666-730`).
- **Fix:** write the shared yearly marker (or a `certification_audited_day:<id>:<day>` once-key) from `resolveCertificationSale`, and have both audit paths check it before drawing.
- **Positive regression:** after a sale-caught suspension and same-day reinstatement, the Night audit skips and no second fine posts.
- **Negative regression:** a claim not caught by a sale is still audited at Night.

## PF-N4 - Enrolment payload omits the record obligation and advertises unread args

- **Severity:** Low (preserved id)
- **Status:** Open
- **Evidence:** The success payload carries `annualRecordRequirement` and `expectedRecords` but not the consequence (premium withheld without records) or the practice predicate (`src/farmbench/tools/registry/certification.ts:232-251`). The schema declares `answers` (documented unsupported) and `notes` (never read or echoed) (`certification.ts:89-102`; `input-schema-fallbacks.ts:548-559`).
- **Fix:** add `recordObligation: {requiredPerYear, premiumWithheldWithoutRecords: true, practicePredicates, enablingTool: 'log_certification_record'}` to the result; remove `notes` from the schema or echo it in `ignoredArgs`.
- **Positive regression:** an enrolment result names the record duty and both practice routes.
- **Negative regression:** other certification outputs are unchanged except for the additive fields.

## PF-N12 - Expected records disagrees with completeness at the year boundary

- **Severity:** Low
- **Status:** Open
- **Evidence:** `certificationExpectedRecords` returns `max(1, floor((clock-start)/365) - transition_years + 1) * annual` (`src/farmbench/engine/certifications.ts:337-352`), while `certificationRecordsComplete` requires `annual` records in every year from `startedAt.yearIndex` to `clock.yearIndex` (`594-625`). Enrolled day 200, at year 1 day 1 the readout says 1 expected but 2 are required.
- **Fix:** `certificationExpectedRecords` - derive from `(clock.yearIndex - startedAt.yearIndex + 1) * annual` when certified, or share one helper with `certificationRecordsComplete`.
- **Positive regression:** enrolled day 200, at year 1 day 1 both surfaces report 2.
- **Negative regression:** at day 200 year 0 both report 1.

## PF-N13 - `lastAuditPassed` can never be earned

- **Severity:** Low
- **Status:** Open
- **Evidence:** Complete records skip the audit (`src/farmbench/engine/certifications.ts:773-775`), and incomplete claims are always stamped `lastAuditPassed: false` (`791-801`). The only `true` writer is `reinstateCertification` (`1007`), and it is published by `get_certifications` (`certification.ts:474`).
- **Fix:** `auditCertificationsNight` - stamp `lastAuditPassed: true` when records are complete at audit time, or remove the field from the readout since it cannot be earned.
- **Positive regression:** a complete-records claim reports a pass after the Night pass.
- **Negative regression:** a caught claim reports false.

## PF-N14 - Audit schedule overstates the once-per-year Night audit

- **Severity:** Low
- **Status:** Open
- **Evidence:** `seededAuditSchedule` lists every day of the year on which the 15% draw fires (~55 days) as a scheduled audit day (`src/farmbench/tools/registry/certification.ts:42-74`), but the Night audit is consumed by the yearly marker (`certifications.ts:776-782`), and a sale audit can only fire on a day with a sale.
- **Fix:** publish `nextAuditOpportunity` (the first firing day not already consumed) and `effectiveOncePerYear: true`, or label each day as a draw opportunity rather than an audit.
- **Positive regression:** a claim audited on day 50 shows the next opportunity in the following year.
- **Negative regression:** a claim with complete records shows no opportunity.

## CER-07 - Certified applications never expire or renew

- **Severity:** Low (preserved id)
- **Status:** Open
- **Evidence:** `CertificationApplicationState.expiresAt` exists (`src/farmbench/engine/state/compliance-state.ts:25`) and is read by `certificationStatus`/`certificationStatusFromState` (`certifications.ts:93-98,127-131`) and the expiry deadline (`observe-alerts.ts:759-771`), but no production code writes it. `reinstateCertification` only preserves it (`certifications.ts:998-1000`).
- **Fix:** either write `expiresAt` at certification from a published catalog term and add a renewal verb, or remove the field, the `expired` branch and the `certification_expiry` deadline and document the certification as durable.
- **Positive regression:** a claim past its term shows a renewal deadline and a renewal tool.
- **Negative regression:** a fresh claim shows no expiry deadline.

## CER-16 - No fixed-seed pollinator premium test

- **Severity:** Low (evidence debt)
- **Status:** Open
- **Evidence:** The only committed pollinator test asserts apiary-standing neutrality (`tests/unit/entity-readiness/contractors-certification-auditor.test.ts:631-658`); no test enrolls `pollinator_friendly`, satisfies the practice predicate, files a record and asserts the premium, and none asserts a non-covered crop or suspended claim pays zero.
- **Fix:** add `tests/unit/entity-readiness/pollinator-friendly-premium.test.ts` on seed `'1'`, `realism_v1`, `standard`: plant soybean on `F-001`, record habitat, enroll, file a year record, sell at spot and assert the premium; then assert zero for a non-covered crop and for a suspended claim.
- **Positive regression:** the certified covered sale reports a positive `certificationPremiumPct` equal to the documented proration.
- **Negative regression:** an uncertified, non-covered or suspended sale reports no premium.
