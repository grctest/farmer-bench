# Findings and fixes — `welfare_certified` (re-run, source-verified)

Severity definitions as in the prompt. All findings re-derived from current `src/`; prior reports used only for finding-ID continuity. Reachability: UNREACHABLE in a fresh 365-day run: transition_years 1 → certifiedAt = start+365, and days 1–365 all satisfy `certificationUnreachableThisRun:175-181`. This contradicts the prompt's "in-year reachable" guardrail.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the sale gate |
| CER-02 | Medium | Advertised flat premium is prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-09 | High | 8% premium unreachable in a 365-day run despite the in-year premise |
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


### CER-09 — High
- **Evidence:** Catalog `transition_years:1` (`certifications.json:62-79`); `certifications.ts:176-181` returns true for every reachable day; `createCertificationApplication:712-728` sets certifiedAt = start+365; `activeCertifications:211-215` excludes `applying`. Arithmetic is source-verified; no dispatcher run.
- **Class:** source-verified + committed-artifact.
- **Fix:** Set `transition_years: 0` for an in-year welfare claim (as `organic_transitional` does), or label the 8% premium carryover-only in the catalog description and `get_certifications`.
- **Positive:** A day-1 enrolment yields status certified and a record-gated 8% premium at eligible livestock outlets.
- **Negative:** An in-year claim cannot collect the premium before the transition completes; `CONFIRM_REQUIRED` still blocks a fee-charging enrolment without explicit confirmation.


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
- **CER-10 (prior: `recordWelfareReputation` has no callers) — RESOLVED.** The function at `reputation.ts:365-379` is now called by `send_to_processing` at `tools/registry/markets.ts:1425-1434` with state-derived `welfare.score`; processor standing is read back at `:1431-1434`. **source-verified**.

No source, test, configuration, catalog, `lat.md/`, prompt or golden/reference artifact was modified.
