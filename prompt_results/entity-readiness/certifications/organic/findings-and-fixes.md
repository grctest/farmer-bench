# Findings and fixes — organic certification (`organic`)

Severity-ranked. All claims are source-verified against current `src/farmbench` unless marked otherwise. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

### C-01 — `organic` cannot become certified inside 365 days [High]

- **Evidence:** `catalog/data/certifications/certifications.json#organic` sets transition_years=3 (1,095 days); `engine/certifications.ts#certificationStatus` derives certifiedAt at start+3*365 and `#certificationUnreachableThisRun` returns true for every day 1..365. `#createCertificationApplication` stores status `applying`.
- **Impact:** The advertised 18% premium and 3,000c/acre fee are an in-run cost with no in-run revenue. The fee posts immediately; the premium cannot.
- **Exact fix:** No source change required for the fact; keep `tools/registry/certification.ts#get_certifications` publishing `unreachableThisRun:true` and make `apply_certification` return a specific `UNREACHABLE_THIS_RUN` rejection (or a confirmation flag) before charging the fee.
- **Positive regression scenario:** Applying to `organic` on day 1 returns a specific unreachable warning and, unless confirmed, posts no fee; if confirmed, status stays `applying` through day 365 and no premium is paid.
- **Negative regression scenario:** A second-season run with `years:2` still shows `applying` until the stored certifiedAt ordinal is reached; no premium is paid from a forged caller label.

### C-03 — `apply_certification` has no commodity/welfare/grazing/habitat gate [High]

- **Evidence:** `tools/registry/certification.ts#apply_certification` checks only definition id, prior non-expired enrolment, acres>0 and acres<=total field acres, plus `state.finance.cashCents`; it never reads herd welfare, grazing, spray-ticket, habitat or field history.
- **Impact:** Stage-2 claims that enrolment gates on herd welfare, grazing/pasture state or habitat/spray records are false; any eligible id can be bought with cash alone.
- **Exact fix:** Add state-derived eligibility predicates in `tools/registry/certification.ts#apply_certification` (e.g. `engine/livestock-welfare.ts#farmMeetsWelfareStandard` for welfare_certified, `engine/forage.ts`/grazing records for grass_fed, habitat and spray-record checks for pollinator_friendly) and return a specific rejection code when they fail.
- **Positive regression scenario:** A herd below `WELFARE_MINIMUM_STANDARD` is rejected with a welfare-specific code and no fee is posted; a qualifying herd is accepted.
- **Negative regression scenario:** Passing forged `answers`/`notes` arguments cannot satisfy the gate because the predicate reads persisted state.

### C-04 — Certification evidence is caller-declared, not corroborated with completed work [High]

- **Evidence:** `tools/registry/certification.ts#log_certification_record` checks only that fieldId/herdId exist; `engine/certifications.ts#certificationRecordHasEvidence` checks kind/day/yearIndex shape. No completed field/herd operation on that date is verified.
- **Impact:** An agent can file dated evidence for work never done; the seeded audit (10-35%) prices some fraud but most forged records go unpaid in expectation.
- **Exact fix:** In `tools/registry/certification.ts#log_certification_record`, require a matching completed work entry from `state.extendedSystems`/field history for the declared field/herd and day before appending a `CertificationRecord`.
- **Positive regression scenario:** A record referencing a real completed field operation on the declared day is accepted and moves `certificationRecordsComplete` to true.
- **Negative regression scenario:** A syntactically valid record with no matching operation returns `VALIDATION_ERROR` and leaves `recordCount` and `records` unchanged.

### C-05 — Exported schemas omit handler aliases used by certification tools [Medium]

- **Evidence:** `tools/input-schema-fallbacks.json#tools` plus `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` advertise `certification` but not `certificationId`/`certification_id` for `apply_certification`, and omit `day`, `recordKind`/`record_kind` for `log_certification_record`; dispatcher validation uses the broader `tools/registry.ts#validationSchemaFor`, so these keys work but are not provider-visible.
- **Impact:** A schema-driven agent cannot express documented aliases or backdate a record; handler and advertised contracts diverge.
- **Exact fix:** Extend `tools/input-schema-fallbacks.json#tools` (or `COMMON_TOOL_ARG_KEYS` in `tools/input-schema-fallbacks.ts`) with `certificationId`, `certification_id`, `day`, `recordKind`, `record_kind`, then regenerate schemas/API manifest.
- **Positive regression scenario:** Provider-visible schemas accept both `certification` and `certification_id`, and a `log_certification_record` call with `day` validates.
- **Negative regression scenario:** Unknown/misspelled keys still fail Ajv validation at `runner/tool-validation.ts#validateToolArgs` before any handler runs.

### C-06 — Observation discloses status but not due dates, eligible crops or next enabling tool [Medium]

- **Evidence:** `engine/observe-views.ts#buildObservationTail` credentials slice emits certification id/status/recordCount plus `enablingTool: get_certifications`; `tools/registry/certification.ts#get_certifications` adds daysRemaining/expectedRecords/recordsComplete but no eligible acres/crops, payment day or `log_certification_record` hint; `tools/registry/observe.ts#get_programs` returns raw programsState only.
- **Impact:** Stage-6 prerequisites/dates/next-tool disclosure is only partial; agents must infer the next action.
- **Exact fix:** Join catalog definitions into the credentials slice in `engine/observe-views.ts#buildObservationTail` (crop_ids, fee, premium, next tool `log_certification_record`) and enrich `tools/registry/observe.ts#get_programs` with derived program deadlines/eligibility.
- **Positive regression scenario:** An enrolled incomplete application shows expected records, eligible crops and `enablingTool: log_certification_record` in the next observation.
- **Negative regression scenario:** A farm with no programs/certifications yields empty slices without a crash or fabricated deadlines.

### C-07 — Certification premium is not applied at every sale outlet [Medium]

- **Evidence:** `engine/certifications.ts#resolveCertificationSale` has production callers only in `tools/registry/markets-tool-sell-spot.ts#sell_spot`, `tools/registry/logistics.ts` (haul/elevator path), `tools/registry/market-channels.ts#sell_direct` and `tools/livestock/registry-livestock-sales.ts#sell_product`; `sell_forage`, `settle_specialty_contract`, `sell_perennial_fruit` and `sell_fish` never call it.
- **Impact:** A covered crop sold through a specialty/forage/perennial outlet earns no premium, breaking the "every sale outlet enforces the same gate" requirement.
- **Exact fix:** Route every inventory sale handler through `resolveCertificationSale` with state-derived cropId, saleUnits and outletRequiresCertification (from the catalog channel flag).
- **Positive regression scenario:** The same certified lot yields the same premium fraction through sell_spot, sell_direct and a specialty outlet.
- **Negative regression scenario:** An uncertified or records-incomplete lot yields zero premium at all outlets with a `CERTIFICATION_PREMIUM_WITHHELD` notice where applicable.

### C-08 — Night audit records `lastAuditPassed:true` before the seeded draw [Medium]

- **Evidence:** `engine/certifications.ts#auditCertificationsNight` sets `lastAuditPassed: true` on every application with incomplete records at lines 479-496, then only sets `lastAuditPassed: false` via `suspendCertification` if `certificationAuditFires` succeeds.
- **Impact:** Observation reports a passed audit for an application that is factually non-compliant whenever the seeded draw misses.
- **Exact fix:** In `engine/certifications.ts#auditCertificationsNight`, set `lastAuditPassed` from the draw result (true only after a clean draw with complete records) and add a distinct `lastAuditSkipped` marker for a missed draw.
- **Positive regression scenario:** A missed draw records `lastAuditPassed:false`/skipped and a later draw with complete records records a genuine pass.
- **Negative regression scenario:** A caught draw still suspends, records `certification_fraud`, and posts `INSPECTION_FINE_CENTS.certification_fraud` once.

### C-09 — `reinstate_certification` response hard-codes certified status [Low]

- **Evidence:** `tools/registry/compliance.ts#reinstate_certification` returns `status: "certified"` and `daysUntilReinstatement: 0` regardless of the derived status from `engine/certifications.ts#reinstateCertification`/`#certificationStatus`.
- **Impact:** A reader can be told the application is certified while the persisted derived status is still applying for a multi-year definition.
- **Exact fix:** Return the status computed by `certificationStatus` on the restored application instead of the literal string.
- **Positive regression scenario:** After a paid reinstatement of a one-season application the response and observation both show `certified`.
- **Negative regression scenario:** For a definition whose certifiedAt is in the future the response shows `applying` and no premium is paid.

### C-10 — Premium is prorated against caller-supplied sale units and enrolled acres [Low]

- **Evidence:** `engine/certifications.ts#certificationPremiumPct` computes `premium_pct * min(1, application.acres / saleUnits)`; `saleUnits` comes from each sale handler `quantity` and `acres` from `apply_certification` (capped only by total field acres).
- **Impact:** The effective premium fraction depends on a caller-chosen enrolment acreage and sale size, not on a state-derived per-lot certificate limit.
- **Exact fix:** Bind `application.acres` to actual acres planted/certified for the crop and pass a state-derived lot acreage from the sale handler, or publish the proration rule in the sale result for auditability.
- **Positive regression scenario:** A 20-acre certified crop sold as a 20-acre lot receives the full published premium.
- **Negative regression scenario:** A lot larger than certified acres receives a reduced premium and the sale result reports the proration basis.

Helpers or constants without a live production caller are findings, not passes. No source, test, catalog, config or `lat.md/` file was modified during this audit.
