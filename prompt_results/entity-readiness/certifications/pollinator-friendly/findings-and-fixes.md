# Findings and fixes — `pollinator_friendly` (re-run, source-verified)

Severity definitions as in the prompt. All findings re-derived from current `src/`; prior reports used only for finding-ID continuity. Reachability: REACHABLE: transition_years 0 → certified at enrolment.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the sale gate |
| CER-02 | Medium | Advertised flat premium is prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| PF-N1 | Medium | Enrolment gate reads crop presence, not the documented spray/habitat practice |
| PF-N2 | Medium | Record corroboration is day-agnostic for field work |
| PF-N4 | Low | Enrolment success payload omits the record obligation |
| CER-03 | Low | Engine header comment still says certifications never block a sale |

---

### CER-01 — High
- **Evidence:** `observe-views.ts#salesView:642-666` computes `recordsComplete = application.recordCount >= (definition?.annual_record_requirement ?? 0)` at 650-651 and derives `enablingTool` from it at 662-664; the authoritative gate `certifications.ts#certificationRecordsComplete:443-474` requires dated, corroborated records for every certified year. Emitted by `buildSalesObservationSlices` (`observe-views.ts:320,732`) into `buildObservation` (`observe.ts:2888,3293`).
- **Class:** source-verified.
- **Fix:** In `observe-views.ts#salesView`, call `certificationRecordsComplete(application, definition, clock)` (definition and clock are already in scope) and use it for `recordsComplete` and `enablingTool`.
- **Positive:** Observation and `get_certifications` agree: a bare-count application reports `recordsComplete:false`.
- **Negative:** A certified application with no dated evidence never reports complete and earns 0% premium at sale.


### CER-02 — Medium
- **Evidence:** `certifications.ts#certificationPremiumPct:258-263` scales by `min(1, application.acres / saleUnits)`; every sale caller supplies `saleUnits` (`markets.ts:637`, `market-channels.ts:922`, `markets-tool-sell-spot.ts:336`, `markets-specialty.ts:1710`, `logistics.ts:1708`, `livestock/registry-livestock-sales.ts:717`); only `markets.ts:665` publishes `prorationBasis`.
- **Class:** source-verified.
- **Fix:** Publish `enrolledAcres`, `saleUnits` and `prorationBasis` from `CertificationSaleOutcome` in every sale result, or pay the published flat rate when no saleUnits are supplied.
- **Positive:** The sale result states the effective rate and its basis.
- **Negative:** A caller-supplied premium argument never overrides the engine-derived rate.


### CER-05 — Medium
- **Evidence:** `log_certification_record` accepts input with no fieldId/herdId/kind (`certification.ts:254-263`) and still calls `recordCertificationPractice` (`certifications.ts:737-772`), which increments `recordCount` at 758-760 while filing no dated record; success data still reports the authoritative `recordsComplete` (`certification.ts:306-313`).
- **Class:** source-verified.
- **Fix:** Return `VALIDATION_ERROR` when evidence is absent, or stop incrementing `recordCount` when no dated record is filed.
- **Positive:** A record with field/herd, kind, day and yearIndex persists and can satisfy the gate.
- **Negative:** An evidence-free call returns `VALIDATION_ERROR` with no counter/record change.


### PF-N1 — Medium
- **Evidence:** `certifications.ts#certificationPracticeReady:355-371` reduces the pollinator branch to covered-crop presence; catalog description "Forage and low-drift practice records" (`certifications.json:120-141`); `apply_certification:143-150` calls it. Caller `answers`/`notes` are correctly ignored.
- **Class:** source-verified + committed-artifact.
- **Fix:** Extend the pollinator branch with a state-derived predicate over persisted low-drift spray tickets or habitat/cover work and surface the existing `reason`.
- **Positive:** A field with recorded low-drift or habitat practice passes enrolment with the published fee.
- **Negative:** A covered crop with no practice evidence returns `FIELD_PRACTICE_INELIGIBLE` and posts no fee.


### PF-N2 — Medium
- **Evidence:** `certifications.ts#certificationEvidenceCorroborated:388-425` matches fieldHistory by yearIndex only (417-420) and work orders by field + `status === complete` with no day/year (421-423); `log_certification_record` calls it at `certification.ts:280-293`.
- **Class:** source-verified.
- **Fix:** Require `entry.day === evidence.day && entry.yearIndex === evidence.yearIndex` for field history and a same-day/year work-order stamp for the order branch.
- **Positive:** A record citing completed work on the declared day is accepted and moves `certificationRecordsComplete`.
- **Negative:** The same syntax with no same-day work returns `VALIDATION_ERROR` with no counter/record change.


### PF-N4 — Low
- **Evidence:** `certification.ts#apply_certification:192-204` returns fee, transition years, days remaining and premium only; `get_certifications:356-405` publishes `annualRecordRequirement` and `expectedRecords`.
- **Class:** source-verified.
- **Fix:** Add `annualRecordRequirement` and `expectedRecords` to the enrolment success payload from the definition/application already in scope.
- **Positive:** The enrolment response states the exact count/years of records owed.
- **Negative:** A missing required year still yields `recordsComplete:false` and 0% premium.


### CER-03 — Low
- **Evidence:** `certifications.ts:5-9` says "Nothing here blocks a sale"; `resolveCertificationSale:1006-1029` withholds the premium and posts `CERTIFICATION_PREMIUM_WITHHELD`, and `auditCertificationsNight:592-694` suspends and fines.
- **Class:** source-verified.
- **Fix:** Reword the header to "no sale is blocked; the premium is withheld and fraud is priced".
- **Positive:** Comment matches behavior.
- **Negative:** n/a — documentation-only.


## Now-resolved / reclassified (do not report as current findings)

- **CER-04 — resolved.** `get_programs` (`tools/registry/observe.ts:1270-1295`) returns FSA/CRP data only; `get_certifications` (`tools/registry/certification.ts:340-439`) exposes all six programs with terms, status, record duty and enabling tool, so no capability is lost. **source-verified**.
- **CER-06 — resolved.** `certificationsWithTransitional:163-173` appends `ORGANIC_TRANSITIONAL_DEFINITION` only when the catalog id is absent; the catalog already carries the row (`certifications.json:33-61`), so there is exactly one definition and no shadow registration. **source-verified + committed-artifact**.
- **`recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` are live, not advisory.** Callers: `certification.ts:294-313`, `certifications.ts:630-635,985-990,660,252-257`; nightly audit at `finance/lending-night.ts:130-142`. **source-verified**.
- **FSA/CRP boundary out of scope but live.** `fsaEligibility:168`, `arcPaymentCents:241`, `crpEnrollmentEffects:513`, `allocateExtendedPrograms:463` and `postFsaArcPlc:1219` (called at `lending-night.ts:127`) are program-prompt concerns; no certification finding is based on them. **source-verified**.
- **Prior PF-01 (2-year unreachable) — RESOLVED.** Catalog row now has `transition_years:0` (`certifications.json:120-141`), so `certificationUnreachableThisRun:175-181` is false and `createCertificationApplication:718-722` sets certified status immediately. **source-verified + committed-artifact**.
- **Prior PF-04 (hidden per-year requirement) — RESOLVED.** `get_certifications:356-405` publishes `annualRecordRequirement` and `expectedRecords`; only the enrolment-payload gap remains (PF-N4). **source-verified**.
- **Prior PF-05 (no certification slice in compact observation) — RESOLVED.** `observe-views.ts:642-666` emits the sales credentials slice; no dated payment day exists because the premium is sale-time. **source-verified**.

No source, test, configuration, catalog, `lat.md/`, prompt or golden/reference artifact was modified.
