# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/plan-prompt/certification-05-local-csa.md`. Evidence class for every finding below is **source-verified**; no runtime probe was run.

Prior findings re-checked on the current source and **not re-reported as open**: CER-01 (sales observation now derives `recordsComplete` from `certificationRecordsComplete`), CER-04/CER-06 (nightly audit and suspension are live; `ORGANIC_TRANSITIONAL_DEFINITION` is present alongside the catalog), CER-05 (`log_certification_record` rejects evidence-free calls). CER-02 and CER-12 remain open and are re-derived below.

| Id | Severity | Finding |
|---|---|---|
| CER-02 | High | Unit-blind 200-unit/acre/year cap silently prorates the 12% premium at lb-priced outlets and the cap/proration is not published at `sell_direct` |
| LC-01 | High | `reinstateCertification` discards persisted dated `records` |
| LC-02 | Medium | Observation/status omit enrolled `acres` and record due date; suspended claims return wrong enabling tools |
| LC-03 | Medium | Annual audit is evaluated on the first incomplete Night/sale, before the annual record is actually due |
| CER-12 | Low | Outlet resolver accepts a bare boolean instead of the catalog certification id |
| LC-04 | Low | `CERTIFICATION_PREMIUM_WITHHELD` notice maps its enabling tool to `apply_certification` |
| LC-05 | Low | `assign_task(records_filing)` increments `recordCount` without dated evidence |
| LC-06 | Low | Documentation/comment drift for `local_csa` terms and the records gate |

---

### CER-02 — High — Unit-blind annual premium cap silently prorates `local_csa` and is hidden at the primary outlet

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/certifications.ts#CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` (line 337), the cap block in `#resolveCertificationSale` (near line 1320), the `sell_direct` call site in `src/farmbench/tools/registry/market-channels.ts` (line 1280), `src/farmbench/catalog/data/markets/markets.json` (`food_hub.unit_by_crop.sunflower = "lb"`, line 171 area), `src/farmbench/catalog/data/crops/sunflower.json` (`yield_ceiling 2200 lb/ac`).
- **Reality:** `resolveCertificationSale` caps the premium at `application.acres * 200` **sale units** per crop year and prorates `paidPct = basePaidPct * eligibleUnits / saleUnits`. Sale units are crop-dependent: bushels for most crops, pounds for sunflower (`channelSaleUnit` resolves `unit_by_crop.sunflower = "lb"`). A 40-acre sunflower claim earns the 12% premium on at most 8,000 lb of a ~88,000 lb ceiling crop — an effective ≈1.1% premium at the catalog ceiling, not the advertised 12%. In addition, `sell_direct` (the only `local_csa` outlet) does not return `enrolledAcres`, `saleUnits` or `prorationBasis`; `get_certifications` and the observation view show `premiumPct: 12` with no cap disclosure. `prorationBasis` is published only by `sell_forage` (`src/farmbench/tools/registry/markets.ts`, line 1355).
- **Fix:** (1) normalize the eligible-volume cap to a unit-independent measure (e.g. cap premium cents, or convert the sale to bushel/cents-equivalent before applying `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`) so a lb-quoted crop gets the same economics as a bushel-quoted one; (2) return `enrolledAcres`, `certificationSaleUnits` and `certificationProrationBasis` from every `resolveCertificationSale` caller, especially `sell_direct`; (3) add the cap terms to `get_certifications.availablePrograms[]`, the observation `availablePrograms`, and the `local_csa` catalog description.
- **Regression scenarios:**
  - *Positive:* a 40-acre `local_csa` sunflower sale through `food_hub` pays the full advertised 12% up to the intended annual bound and the result reports the bound and the eligible units.
  - *Negative:* splitting the same volume across many small `sell_direct` calls cannot exceed the annual bound, and a lb-denominated crop cannot be unfairly reduced by a bushel-sized constant.

---

### LC-01 — High — `reinstateCertification` discards persisted dated `records`

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/certifications.ts#reinstateCertification` (line 1068); caller `src/farmbench/tools/registry/compliance.ts#reinstate_certification.invoke` (line 1157).
- **Reality:** the `restored` object rebuilt for the reinstated application copies `id`, `certificationId`, `status`, `startedAt`, `certifiedAt`, `expiresAt`, `acres`, `feeCents`, `recordCount` and `lastAuditYearIndex`, but **omits `records`**. The result therefore keeps `recordCount > 0` while `records` becomes `undefined`; `certificationRecordsComplete` (which requires `certificationRecordHasEvidence` rows for every year from `startedAt.yearIndex`) can never pass again for the elapsed years unless the agent re-files corroborated evidence for those dates. `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts`, line 971) permits the absent array, so the loss is silent.
- **Fix:** preserve the evidence array in `reinstateCertification`:
  `...(application.records === undefined ? {} : { records: application.records })` in `restored`.
- **Regression scenarios:**
  - *Positive:* apply for `local_csa`, file a dated record, force a suspension, call `reinstate_certification` → `records` still holds the filed evidence and `certificationRecordsComplete` remains true.
  - *Negative:* without the fix, after reinstatement `recordCount > 0` but `certificationRecordsComplete` is false and the application's `records` is undefined.

---

### LC-02 — Medium — Observation/status omit enrolled `acres` and record due date and return wrong next tools for suspended claims

- **Evidence:** source-verified.
- **Where:** `src/farmbench/tools/registry/certification.ts#get_certifications.invoke` (line 441 `enablingTool`), `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (credential `enablingTool`, line 2458), `src/farmbench/engine/observe-alerts.ts` (certification deadline loop lines 960–990; transition alert guarded to `organic_transitional` at line 1277).
- **Reality:** (a) `get_certifications` returns `enablingTool: 'get_certifications'` whenever the status is not certified-with-incomplete-records, i.e. it self-loops for `suspended` and `expired` claims; the observation credential slice returns `log_certification_record` for a suspended claim. The actual recovery tool is `reinstate_certification` (for `suspended`) or `apply_certification` (for `expired`). (b) Neither `get_certifications.certifications[]` nor `buildSalesObservationSlices.credentials.certifications[]` publishes `acres`, although the fee and premium cap both scale from it. (c) No annual-record due date is projected for `local_csa`: the deadline wall only adds `certification_expiry` (not set for `local_csa`) and `certification_reinstatement` (after a suspension), and the `transition_completion` row is explicitly limited to `organic_transitional`. `get_certifications` exposes `expectedRecords` but no due day.
- **Fix:** (1) branch `enablingTool` by derived status: `suspended → reinstate_certification`, `expired → apply_certification`, `certified && !recordsComplete → log_certification_record`, otherwise `get_certifications`; (2) add `acres` to both certification projections; (3) add a `recordDueDay` (e.g. day 365 of the current crop year) to the certification projections and a matching row in the deadline wall for every active certification with incomplete records.
- **Regression scenarios:**
  - *Positive:* a suspended `local_csa` application returns `enablingTool: 'reinstate_certification'` and the deadline wall shows the annual record due day and enrolled acres.
  - *Negative:* a suspended claim never advertises `get_certifications` or `log_certification_record` as the next enabler, and no certification projection omits `acres`.

---

### LC-03 — Medium — Annual audit can evaluate on the first incomplete Night/sale instead of at a due date

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/certifications.ts#certificationRecordsComplete` (line 614), `#auditCertificationsNight` (line 839), `#resolveCertificationSale` (line 1133), `#certificationAuditDecision` (line 697); Night caller `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (line 181); sale callers such as `src/farmbench/tools/registry/market-channels.ts#sell_direct` (line 1280).
- **Reality:** a freshly certified `local_csa` application has no record for the current year, so `certificationRecordsComplete` returns false immediately. Both the Night audit and every sale compute the seeded annual draw (`certificationAuditDecision`) for that incomplete application and persist the fired/skipped outcome. An agent enrolling in the evening or selling before filing its first record is therefore exposed to a 10% suspension and a 50,000-cent fraud fine on the first incomplete Night/sale, even though the published `annual_record_requirement` is one record per year and no due date has passed. The agent has no due-date surface to know this.
- **Fix:** gate the audit evaluation (in `auditCertificationsNight` and the `resolveCertificationSale` loop) behind a record window/due day (e.g. only after day 365 of the crop year or a published grace day), or treat an enrollment-year gap before the due day as non-fraud; publish that due day (see LC-02).
- **Regression scenarios:**
  - *Positive:* enrolling on day 1 and filing one corroborated record before the due day incurs no audit draw; an unfiled application past the due day is evaluated once and suspended on a fired draw.
  - *Negative:* a day-1 sale does not suspend an application whose first annual record is not yet due.

---

### CER-12 — Low — Outlet resolver accepts a bare boolean instead of the catalog certification id

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/certifications.ts#certificationOutletMatches` (line 603) returns `true` for `outlet === true`; `certificationPremiumPct` (line 275) and `resolveCertificationSale` (line 1133) accept `outletRequiresCertification?: boolean`.
- **Reality:** only `outletCertification` (a catalog id) is used by the production sale handlers (`sell_direct` passes `channel.requires_certification = "local_csa"`). However, an engine caller passing `outletRequiresCertification: true` unlocks `local_csa` at **any** outlet, so the outlet restriction is not type-enforced. `tests/unit/admin-fixes-certification.test.ts` (line 264) deliberately asserts the boolean path, so this is a retained legacy contract rather than a dead symbol.
- **Fix:** remove the boolean fallback; require `outletCertification === definition.id` in `certificationOutletMatches`, and drop the `outletRequiresCertification` options from `certificationPremiumPct`/`resolveCertificationSale`. Update the test to assert `false` for a bare boolean.
- **Regression scenarios:**
  - *Positive:* `outletCertification: 'local_csa'` pays the 12% premium; `'organic'` or `undefined` does not.
  - *Negative:* `outletRequiresCertification: true` no longer unlocks `local_csa` at a non-declaring outlet.

---

### LC-04 — Low — `CERTIFICATION_PREMIUM_WITHHELD` notice resolves to `apply_certification`

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/observe-alerts.ts` notice-to-tool map, `CERTIFICATION_PREMIUM_WITHHELD: 'apply_certification'` (line 5720); the notice is created in `src/farmbench/engine/certifications.ts#resolveCertificationSale` (lines ~1284–1300).
- **Reality:** the sale result correctly includes `enablingTool: 'log_certification_record'`, but the state notice read by the alert surface resolves to `apply_certification`, which cannot clear the withholding (a duplicate application returns `ALREADY_ENROLLED`, and a suspended claim must be reinstated).
- **Fix:** map `CERTIFICATION_PREMIUM_WITHHELD` to `log_certification_record` (or resolve dynamically to `reinstate_certification` when the application is suspended).
- **Regression scenarios:**
  - *Positive:* reading the withheld notice yields an enabling tool that actually restores eligibility.
  - *Negative:* the alert does not point at `apply_certification`.

---

### LC-05 — Low — `assign_task(records_filing)` increments `recordCount` without dated evidence

- **Evidence:** source-verified.
- **Where:** `src/farmbench/tools/registry/labor.ts` (`kind === 'records_filing'` branch, line ~1484) calls `recordCertificationPractice(state, target)` with no evidence argument; `recordCertificationPractice` (`src/farmbench/engine/certifications.ts`, line 985) always increments `recordCount` and only appends `records` when evidence is supplied.
- **Reality:** this is not the `log_certification_record` tool (which now rejects evidence-free input), but it is a live second writer of certification records. It increments the bare counter that the observation surfaces as `recordCount` while `certificationRecordsComplete` stays false and no dated evidence exists, so the two views disagree and the agent may believe progress was made.
- **Fix:** require a corroborated `fieldId`/`herdId`/`kind`/`day`/`yearIndex` in the `records_filing` task path (or stop calling `recordCertificationPractice` from it), and align `recordCount` with the evidence-bearing rows. Update `tests/unit/engine/labour-verification-apiary.test.ts` which currently expects an evidence-free filing to satisfy the audit packet.
- **Regression scenarios:**
  - *Positive:* a corroborated records-filing task appends evidence and makes `recordsComplete` true.
  - *Negative:* an evidence-free `records_filing` task leaves `recordCount` and `recordsComplete` unchanged.

---

### LC-06 — Low — Documentation/comment drift for `local_csa` terms and the records gate

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` comment (lines 268–272) says "Premium is paid on the claim, not on the records", while `resolveCertificationSale` passes `requireRecords: true` (lines 1226–1246) and withholds the premium without complete records; `lat.md/compliance-trade.md` and `lat.md/marketing-channels.md` never mention `local_csa`, `requires_certification`, or the annual premium cap; `get_certifications`'s description says "records filed" while the response omits `acres`.
- **Fix:** update the `certificationPremiumPct` comment to match the records gate; document the `local_csa` 12% outlet restriction and cap/basis in `lat.md/compliance-trade.md` and `lat.md/marketing-channels.md`; add `acres` per LC-02.
- **Regression scenarios:**
  - *Positive:* a doc-anchor check finds `local_csa`/`requires_certification` described in the compliance-trade page.
  - *Negative:* the comment no longer claims the premium is unpaid-by-records.

---

## Notes

- No money-minting path was found: the premium is engine-derived from persisted state, the annual cap is cumulative, and the fraud fine posts against `cash`/`accounts_payable` once.
- The three grain outlets that bypass `resolveCertificationSale` (`deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale`) cannot leak a `local_csa` premium because they never pass `outletCertification`, so the `local_csa` outlet restriction is not defeated by them. They remain an organic-family defect outside this entity.
- Every fix above has a proposed positive and negative regression scenario; runtime confirmation requires a fixed-seed dispatcher run (see README scenario).
