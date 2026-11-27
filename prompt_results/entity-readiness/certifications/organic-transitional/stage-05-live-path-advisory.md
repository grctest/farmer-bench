# Stage 5 — Expiry and repeatability / Live path versus advisory: Partially functional

Scope: single entity audit of `organic_transitional`. `organic_transitional` — Transitional Organic, transition_years 0, audit 35%, premium 9%, fee 1,500¢/acre, annual_record_requirement 2 (certifications.json:34-61; engine twin ORGANIC_TRANSITIONAL_DEFINITION at certifications.ts:29-41 is shadowed — CER-06) Persona/setup: Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

## Evidence matrix

| Claim | Evidence (file:symbol / line) | Evidence class | Gate | Status |
|---|---|---|---|---|
| recordCertificationPractice live from tool | certification.ts:294-299 | source-verified | Executed | PASS |
| certificationAuditFires seeded | certifications.ts:477-496 | source-verified | Executed | PASS |
| Night audit live | auditCertificationsNight:592-694 called by finance/lending-night.ts:132 | source-verified | Executed | PASS |
| Suspension changes status, not just notice | certifications.ts:775-797 + certificationStatus:69-95 | source-verified | Effective | PASS |
| Entity-specific reputation/practice helper | no entity-specific reputation helper; audit + records + suspension are the live path | source-verified | Effective | PASS |

## Complete trace

- **Public tool / action & schema:** Certification tools `apply_certification`, `log_certification_record`, `get_certifications` (certification.ts:43-439); sale tools carry no premium argument (premium is state-derived).
- **Registration & availability predicate:** One entry per tool in `certificationToolEntries`; phase M/A/E (reads `*`); domain `certification`; no placeholder/shadow registration (certification.ts:42-440).
- **Handler:** `apply_certification` (66-206), `log_certification_record` (237-334), `get_certifications` (347-437); sale handlers call `resolveCertificationSale` (see stage 4).
- **Engine mutation:** certifications.ts#createCertificationApplication (697-734), #recordCertificationPractice (737-772), #suspendCertification (775-797), #auditCertificationsNight (592-694), #resolveCertificationSale (884-1048).
- **Scheduler / Night caller:** `auditCertificationsNight` called from finance/lending-night.ts:132; no certification system in `CANONICAL_SYSTEM_ORDER` (tick.ts:26-43).
- **Persisted state & invariants:** `CertificationState` on `extendedSystems.certifications`; status derived from clock by `certificationStatus` (69-95) / `certificationStatusFromState` (104-130); night markers in `programsState.applications` (605-615).
- **Observation / alert:** `get_certifications` (certification.ts:338-439); `buildObservation` credentials slice (observe.ts:1521-1545) built at observe-views.ts:905-934; notice `CERTIFICATION_PREMIUM_WITHHELD` (certifications.ts:1014-1029).
- **Ledger / NAV settlement:** Fee posts debit `marketing` / credit `cash` (certification.ts:158-174); fraud fine posts debit `fines` / credit `cash`+`accounts_payable` (certifications.ts:510-574); premium rides the paid price into cash at every sale path.
- **Exact source symbols:** certifications.ts#certificationStatus, #certificationUnreachableThisRun, #certificationCoversCrop, #certificationPremiumPct, #certificationRecordsComplete, #resolveCertificationSale, #certificationPracticeReady, #certificationEvidenceCorroborated, #certificationAuditFires, #auditCertificationsNight, #recordCertificationPractice, #ORGANIC_TRANSITIONAL_DEFINITION; certification.ts#certificationToolEntries; observe.ts#buildObservation; observe-views.ts#buildSalesObservationSlices; tick.ts#runTick.
- **Evidence class:** All rows source-verified by direct read; committed-artifact used for catalog terms; no runtime probe was executed.

## Findings implicated at this stage

(no stage-specific finding; see findings-and-fixes.md for cross-cutting items). Full severity, exact-symbol fixes and regression scenarios are in `findings-and-fixes.md`.

## Verdict

**Partially functional**. **source-verified** = direct read of current `src/` or `lat.md/`; **committed-artifact** = shipped catalog/design doc read as dated evidence; **runtime-probed** = NOT claimed anywhere in this pack (no dispatcher, `bun test`, provider, or full check chain was run); **historical** = prior audit/report only, used at most for finding-ID continuity. No dispatcher path was executed for this stage; source-derived mechanics are reported as such and no runtime success is claimed.
