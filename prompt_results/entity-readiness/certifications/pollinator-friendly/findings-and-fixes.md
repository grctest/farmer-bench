# Findings and fixes — `pollinator_friendly` certification

All findings are **source-verified** against current `src/farmbench` (and the cited catalog JSON). This is a source-only audit: no dispatcher probe, no `bun test`, no check chain, no live model provider. Fix symbols are exact current locations. Severity: Critical (core-loop blocker / state corruption / money mint), High (advertised capability dead / materially misleading / economically exploitable / major compliance gap), Medium (partial mechanic / hidden state / material friction), Low (localized drift).

---

## PF-01 — Critical: a 2-year transition makes the entity unreachable in a 365-day run

**Where.** `src/farmbench/catalog/data/certifications/certifications.json:112-131` (`transition_years: 2`); `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun:176-181`; `#certificationStatus:69-95`; `#createCertificationApplication:696-734`; `src/farmbench/tools/registry/certification.ts#apply_certification:122-142`; `#get_certifications:366-369,396-399`.

**Impact.** At any reachable day `d`, `730 > 365 - d`, so the definition is flagged unreachable and `CONFIRM_REQUIRED` is returned before any fee. With `confirm:true` the fee is charged but `certifiedAt` is `d+730`, outside the run: status stays `applying`, `activeCertifications` is empty, and `resolveCertificationSale` returns `premiumPct:0` at every outlet. The prompt's guardrail "This certification is in-year reachable" is contradicted by source; the core loop cannot complete and the 6% premium is never observable.

**Fix.** Either add an engine-only one-season pollinator profile alongside `ORGANIC_TRANSITIONAL_DEFINITION` (`certifications.ts:29-41,163-173`) and append it through `certificationsWithTransitional`, or set `transition_years: 0` in the catalog row with a reduced premium/stricter `annual_record_requirement`, and keep `apply_certification`'s `CONFIRM_REQUIRED` branch authoritative for the true multi-year definition.

- **Positive regression:** on day 1 with a covered field, `apply_certification{pollinator_friendly}` reaches `certified`, `certificationRecordsComplete` can become true after one filed record, and a covered sale earns 6% with complete records.
- **Negative regression:** the unmodified 2-year definition remains `unreachableThisRun:true` on every day of year 0 and its premium is zero at all six sale callers.

---

## PF-02 — High: the "habitat/spray records" enrolment gate is only a crop-presence check

**Where.** `certifications.ts#certificationPracticeReady:312-379`, pollinator branch `355-371`; `tools/registry/certification.ts#apply_certification:143-150`.

**Impact.** The pollinator branch accepts any covered crop stand or covered field-history entry plus generic acreage. It does not read spray tickets, drift/low-drift practice, habitat acreage, apiary notices or dated field work. The catalog description's "Forage and low-drift practice records" (`certifications.json:129`) and the prompt's "gates on the documented habitat/spray records" are materially misleading: a farm with a covered crop but no habitat or spray practice can enrol and pay the fee. Caller `answers`/`notes` are ignored (good for forgery resistance, but they are inert).

**Fix.** Extend `certificationPracticeReady`'s pollinator branch in `certifications.ts` to require persisted evidence (e.g. a dated low-drift spray ticket from `engine/spray-ticket-terms.ts`/`engine/application-constraints.ts`, or a habitat/cover crop field-history entry) via a new state-derived predicate, and surface the specific reason string already returned by `apply_certification:147-149`. Do not read caller `answers`/`notes`.

- **Positive regression:** a field with a recorded low-drift practice or habitat work passes; a rejected farm sees a habitat-specific `reason` and posts no fee.
- **Negative regression:** a covered crop with no habitat/spray evidence fails with `FIELD_PRACTICE_INELIGIBLE` and unchanged state.

---

## PF-03 — Medium: filed records are day-agnostic and habitat/spray duties are not modelled

**Where.** `certifications.ts#certificationEvidenceCorroborated:388-425` (field history matched by `yearIndex` only at `418-420`; work orders matched by field and `status==='complete'` with no day or year at `421-423`); `#certificationRecordHasEvidence:286-301` (checks `day` shape only); `tools/registry/certification.ts#log_certification_record:254-263`.

**Impact.** A syntactically valid record can declare any day 1..365 with work that occurred on a different day or year; the seeded audit prices only a 15% draw (`certifications.json:116`), so most forged dates go unpunished. `recordCertificationPractice` also increments `recordCount` for bare counter calls without appending evidence (`certifications.ts:757-767`), which can make `recordCount` disagree with `records.length` in observation.

**Fix.** In `certifications.ts#certificationEvidenceCorroborated`, require a matching dated `fieldHistory` entry (`entry.yearIndex === evidence.yearIndex && entry.day === evidence.day`) or a completed work order stamped on the declared day/year; in `recordCertificationPractice`, either require evidence for the counter increment or document and expose `evidenceRecordCount` separately.

- **Positive regression:** a record citing a completed field operation on the declared day is accepted and moves `certificationRecordsComplete` to true.
- **Negative regression:** the same syntax with no same-day work returns `VALIDATION_ERROR` with no `recordCount`/`records` change.

---

## PF-04 — Medium: `certificationRecordsComplete` requires records for every calendar year since enrolment

**Where.** `certifications.ts#certificationRecordsComplete:464-472` (loop `startedAt.yearIndex..clock.yearIndex`); `#certificationExpectedRecords:268-284`.

**Impact.** Combined with PF-01, a multi-year claim would need a record in each intervening year even though the transition itself produces no certified status. For a hypothetical year-2 certification this is a defensible anti-fraud rule, but the tool never discloses the per-year requirement in the enrolment response (`certification.ts:192-204` publishes only `premiumPct`, `daysRemaining`, `transitionYears`), creating hidden state for the agent.

**Fix.** Include `annualRecordRequirement` and `expectedRecordsByYear` in the `apply_certification` success payload and in `get_certifications` for not-yet-certified applications, or compute expected records from `certificationExpectedRecords` without the certified-status early return.

- **Positive regression:** an enrolled application reports the exact number and years of records it will owe.
- **Negative regression:** an application with missing records in any required year remains `recordsComplete:false` and earns zero premium.

---

## PF-05 — Low: compact observation does not render certification status or next tool

**Where.** `engine/observe.ts#buildObservation:2420-2460` (no certification slice); `tools/registry/certification.ts#get_certifications:371-435` holds the detail. There is no calendar "payment day" in source at all.

**Impact.** An agent relying only on the daily observation cannot see the certification's status, eligible acres/crops or the `log_certification_record` hint; it must make a separate tool call. Payment-day disclosure demanded by the prompt is not applicable to the implemented sale-time price adjustment.

**Fix.** Add a compact `certifications` slice to `buildObservation` (application id, derived status, `daysRemaining`, `recordsComplete`, `enablingTool`) sourced from the same `certificationStatusFromState`/`get_certifications` helper, with no new state.

- **Positive regression:** the daily observation of a certified-but-incomplete application names `log_certification_record`.
- **Negative regression:** a farm with no applications emits an empty slice and is byte-identical apart from that field.

---

## PF-06 — Low: stale prior findings resolved in current source

**Where.** Prior report `prompt_results/entity-readiness/certifications/pollinator-friendly/findings-and-fixes.md` (historical) claimed (C-03) no habitat/practice gate, (C-04) no evidence corroboration, (C-08) `lastAuditPassed:true` before the draw. Current source: `certificationPracticeReady` is called at `certification.ts:143`, `certificationEvidenceCorroborated` at `certification.ts:282`, and `auditCertificationsNight` sets `lastAuditPassed:false` at `certifications.ts:644` before the draw. The prior C-02 horizon finding remains valid and is reissued as PF-01 with the current catalog row.

**Impact.** None on runtime; it is a documentation staleness risk if an auditor treats the dated artifacts as current.

**Fix.** When regenerating that folder, mark historical finding IDs resolved where current source disproves them; do not carry them forward as current defects.

- **Positive regression:** each surviving finding cites a current source symbol that exists.
- **Negative regression:** no finding cites a symbol removed or rewritten since the dated report.

---

No source, test, catalog, config or `lat.md/` file was modified during this audit.
