# Findings and fixes — `welfare_certified`

Severity ranking: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation reports a bare-counter recordsComplete that contradicts the sale gate |
| CER-09 | High | Welfare certified 8% premium cannot fire in a 365-day run |
| CER-10 | High | recordWelfareReputation is defined but has no callers |
| CER-02 | Medium | Advertised flat premium is prorated by enrolled acres / sale units |
| CER-04 | Medium | get_programs does not expose certifications despite prompt claim |
| CER-05 | Medium | Evidence-free record call increments a counter but is reported OK |
| CER-03 | Low | Engine header comment still claims certifications never block a sale |
| CER-06 | Low | ORGANIC_TRANSITIONAL_DEFINITION is shadowed by the catalog row |

### CER-01 — Observation reports a bare-counter recordsComplete that contradicts the sale gate (High)

- **Evidence:** observe-views.ts:905-934 (`buildSalesObservationSlices`, reached from `buildObservationTail` at 3093 -> observe.ts:2286) computes `recordsComplete = application.recordCount >= annual_record_requirement` (line 916). The sale authority `certificationRecordsComplete` (certifications.ts:443-474) requires dated, corroborated evidence per certified year; `resolveCertificationSale` withholds the premium when it fails (certifications.ts:945-1013).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Replace the counter comparison at observe-views.ts:916 with `certificationRecordsComplete(application, definition, clock)`, pass `clock` into `buildSalesObservationSlices`, and keep `expectedRecords` from `certificationExpectedRecords`.
- **Positive regression:** File one corroborated record for a 2-record program; observation says `recordsComplete:false`, sale withholds premium, enablingTool `log_certification_record`.
- **Negative regression:** Increment `recordCount` with an evidence-free `log_certification_record`; observation must still say `recordsComplete:false` and the sale must pay 0 premium.

### CER-09 — Welfare certified 8% premium cannot fire in a 365-day run (High)

- **Evidence:** certifications.json:66 transition_years 1; certifications.ts:89-94/176-181; clock.ts:76-77. No `certified` status within horizon, hence `activeCertifications` (194-217) returns empty and `resolveCertificationSale` pays 0.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** If in-year reachability is intended, change `welfare_certified.transition_years` to 0 in the catalog and regenerate the catalog hash/goldens; otherwise correct the prompt and `get_certifications` messaging to mark it unreachableThisRun.
- **Positive regression:** With transition_years 0, enrol on day 1, file one corroborated herd record, sell an eligible crop and observe an 8% premium.
- **Negative regression:** With current catalog, `apply_certification` without confirm returns CONFIRM_REQUIRED; with confirm the fee posts but every in-year sale resolves 0 premium.

### CER-10 — recordWelfareReputation is defined but has no callers (High)

- **Evidence:** `recordWelfareReputation` (reputation.ts:325-335) adjusts processor standing via `recordProcessorStanding` but grep across `src/` finds no caller. The only live `recordProcessorStanding` call is an ecosystem clawback at tools/registry/programs.ts:990. Welfare standing therefore never moves from certification work.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Call `recordWelfareReputation(state, herdId, welfareScoreForHerd(state, herdId))` from the certification practice/audit seam (certifications.ts:737-772 or auditCertificationsNight:592-694) with a state-derived welfare score.
- **Positive regression:** A herd meeting the welfare standard increases processor standing by +1 through the certification path.
- **Negative regression:** A below-standard herd decreases standing by `max(1, round((50-score)/10))` and the sale price multiplier reflects it.

### CER-02 — Advertised flat premium is prorated by enrolled acres / sale units (Medium)

- **Evidence:** certifications.ts:258-263 computes `definition.premium_pct * min(1, application.acres / saleUnits)`; `resolveCertificationSale` passes `saleUnits` from every sale handler (e.g. markets.ts:617). The published basis is returned as `prorationBasis` (927-930) but not stated in the catalog description or `get_certifications`.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Publish the proration formula in `get_certifications` data and in the catalog `description`, and assert `premium_pct` is the ceiling only when `saleUnits <= enrolledAcres`.
- **Positive regression:** Sale of 10 units against 40 enrolled acres pays the full published premium.
- **Negative regression:** Sale of 400 units against 40 enrolled acres pays one-tenth of the published premium, with `prorationBasis` disclosing why.

### CER-04 — get_programs does not expose certifications despite prompt claim (Medium)

- **Evidence:** `get_programs` (tools/registry/observe.ts:1216+) returns FSA/CRP applications and funds only. Certifications are exposed solely by `get_certifications` (tools/registry/certification.ts:338-439).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Either add a certification summary to `get_programs` or correct the tool catalog/audit prompt to name `get_certifications` as the only certification status surface.
- **Positive regression:** `get_certifications` returns the definition with premium/audit/record terms.
- **Negative regression:** Assert `get_programs` output contains no certification id and the enablingTool points to `get_certifications`.

### CER-05 — Evidence-free record call increments a counter but is reported OK (Medium)

- **Evidence:** `log_certification_record` builds `evidence` only when field/herd + kind are present (certification.ts:254-263); with no evidence it still calls `recordCertificationPractice` (294-299), which increments `recordCount` without appending a record (certifications.ts:737-772). The handler returns `code:'OK'` (319).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Reject the evidence-free call with `VALIDATION_ERROR` and `enablingTool: 'log_certification_record'` at certification.ts:254-263, or stop returning a misleading `recordCount`/`recordsComplete` pair in the result.
- **Positive regression:** Evidence-free call returns VALIDATION_ERROR with no state change.
- **Negative regression:** Corroborated evidence call returns OK, recordCount increments and `certificationRecordsComplete` advances.

### CER-03 — Engine header comment still claims certifications never block a sale (Low)

- **Evidence:** certifications.ts:1-9 states 'Nothing here blocks a sale ... the premium is paid, and a seeded audit can catch a claim that lacks records.' Current `resolveCertificationSale` gates the premium on `requireRecords: true` (945-975) and withholds it (1006-1029).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Rewrite the module docblock at certifications.ts:1-9 to describe the 'withhold premium on incomplete records / suspend on failed audit' reality.
- **Positive regression:** Docblock and implementation agree in a documentation test.
- **Negative regression:** N/A (documentation-only drift; regression is a grep/lint assertion).

### CER-06 — ORGANIC_TRANSITIONAL_DEFINITION is shadowed by the catalog row (Low)

- **Evidence:** `certificationsWithTransitional` short-circuits when the catalog already has `organic_transitional` (certifications.ts:164-173); the catalog does (certifications.json:34-61). The engine definition's `crop_ids:['*']` (certifications.ts:38) therefore never applies; the catalog's explicit crop list governs.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Either remove the redundant engine definition and import the catalog row in docs/tests, or make the engine definition the single authority and delete the catalog duplicate (with a catalog-regeneration step).
- **Positive regression:** All 15 crop rows in the catalog definition are eligible; a non-listed crop is refused.
- **Negative regression:** Assert a caller cannot obtain `'*'` coverage from the dead engine definition.

## Notes on non-findings

- Scope guardrails were respected: crops, sprayers, labour, buyers and programs were read only where this entity's loop directly depends on them.
- No source, test, config, catalog, `lat.md/` or golden/reference artifact was modified.
