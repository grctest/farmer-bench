# Findings and fixes — `local_csa` (re-run, source-verified)

Severity definitions as in the prompt. All findings re-derived from current `src/`; prior reports used only for finding-ID continuity. Reachability: REACHABLE: transition_years 0 → certified at enrolment.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the sale gate |
| CER-02 | Medium | Advertised flat premium is prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-12 | Low | Outlet resolver receives a boolean instead of the catalog certification id |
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


### CER-12 — Low
- **Evidence:** `market-channels.ts:916-926` passes `outletRequiresCertification: channel.requires_certification !== undefined`; engine supports `outletCertification` string (`certifications.ts:894-895`) and `certificationOutletMatches:433-440` compares to `definition.id`, but no caller supplies it. Mitigation: only one channel declares `requires_certification` and it is `local_csa` (`markets.json:161`), so no current mispayment.
- **Class:** source-verified + committed-artifact.
- **Fix:** Pass `outletCertification: channel.requires_certification` (string) to `resolveCertificationSale` in `sell_direct`.
- **Positive:** The 12% premium fires only where `requires_certification === "local_csa"`.
- **Negative:** A claim for a different program cannot earn the premium at that outlet even if the access gate is weakened.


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
- **CER-12 downgraded Medium → Low (retained as residual drift).** The exact-id buyer-access gate in `market-channels.ts` and the single matching catalog outlet uphold the practical restriction; only the resolver argument remains imprecise. **source-verified**.

No source, test, configuration, catalog, `lat.md/`, prompt or golden/reference artifact was modified.
