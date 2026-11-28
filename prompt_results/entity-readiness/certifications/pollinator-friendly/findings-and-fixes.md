# Findings and fixes — `pollinator_friendly` certification

Verdict: **Partially functional**. The entity is now in-year reachable and the premium gate is live at all six outlets; remaining findings are practice-evidence, record-corroboration and observation-drift gaps. Source-only; no runtime probe.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

---

## PF-N1 — Medium: pollinator enrolment gate is crop/habitat presence, not the documented spray-practice evidence

**Where.** `certifications.ts#certificationPracticeReady:355-371` accepts any covered crop stand or field-history entry; `catalog/data/certifications/certifications.json:129` advertises 'Forage and low-drift practice records'. `apply_certification` calls it at `tools/registry/certification.ts:143`.

**Impact.** A farm with a covered crop and no low-drift spray ticket, habitat acreage or apiary notice can enrol and pay the fee. Caller `answers`/`notes` are ignored (correct for forgery resistance, but the advertised practice evidence is not read).

**Fix.** Extend the pollinator branch of `certificationPracticeReady` with a state-derived predicate over persisted low-drift spray tickets (`engine/spray-ticket-terms.ts`) or habitat/cover work, and surface the existing `reason` string.

- **Positive regression:** A field with a recorded low-drift practice or habitat work passes enrolment with the published fee.
- **Negative regression:** A covered crop with no practice evidence returns `FIELD_PRACTICE_INELIGIBLE` and posts no fee.

**Evidence class:** source-verified.

---

## PF-N2 — Medium: record corroboration is day-agnostic for field work

**Where.** `certifications.ts#certificationEvidenceCorroborated:388-425` matches `fieldHistory` by `yearIndex` only (`:418-420`) and work orders by field plus `status==='complete'` with no day or year (`:421-423`). `log_certification_record` calls it at `certification.ts:280-293`.

**Impact.** A syntactically valid record can declare any day 1..365 and be corroborated by unrelated work in the same year; the 15% audit draw (`certifications.json:116`) leaves most such claims unpunished.

**Fix.** Require `entry.day === evidence.day && entry.yearIndex === evidence.yearIndex` for field history, and an order stamped with the declared day/year for the work-order branch.

- **Positive regression:** A record citing completed work on the declared day is accepted and moves `certificationRecordsComplete` to true.
- **Negative regression:** The same syntax with no same-day work returns `VALIDATION_ERROR` with no `recordCount`/`records` change.

**Evidence class:** source-verified.

---

## PF-N3 — Medium: observation's `recordsComplete` uses a different rule from the engine authority

**Where.** `observe-views.ts:926-940` computes `recordsComplete = application.recordCount >= annual_record_requirement`; the authoritative `certifications.ts#certificationRecordsComplete:443-474` requires dated evidence in every year since `startedAt` after corroboration.

**Impact.** An agent reading only the daily observation can believe records are complete (bare counters pass the observation test) while all six sale callers pay 0% premium. This is hidden-state friction at the decision point.

**Fix.** Import and call `certificationRecordsComplete(application, definition, clock)` in `buildObservationView`, using the catalog definition already available at `observe-views.ts:923`.

- **Positive regression:** Observation and `get_certifications` report the same `recordsComplete` for a certified-but-evidence-light application.
- **Negative regression:** A bare-counter application has `recordsComplete:false` in observation and earns zero premium at sale.

**Evidence class:** source-verified.

---

## PF-N4 — Low: enrolment success payload omits the record obligation it creates

**Where.** `tools/registry/certification.ts#apply_certification:192-204` returns fee, transition years, days remaining and premium only; `get_certifications:356-405` does publish `annualRecordRequirement` and `expectedRecords`.

**Impact.** The obligation is discoverable but only via a second tool call, so an agent accepting enrolment does not see how many dated records the sale gate will demand.

**Fix.** Add `annualRecordRequirement` and `expectedRecords` to the `apply_certification` success payload from the same definition/application already in scope.

- **Positive regression:** The enrolment response states the exact count and years of records owed.
- **Negative regression:** An application with a missing required year still yields `recordsComplete:false` and 0% premium.

**Evidence class:** source-verified.

---

## Now-fixed items (recently resolved — not current findings)

- **PF-01 (prior report) — RESOLVED.** The catalog row now has `transition_years: 0` (`certifications.json:115`), so `certificationUnreachableThisRun` (`:176-181`) is false at every reachable day and `createCertificationApplication` sets `status:'certified'` immediately (`:718-722`). The former Critical 2-year-unreachable finding is removed.
- **Prior PF-04 (hidden per-year requirement) — RESOLVED.** `get_certifications` now publishes `annualRecordRequirement` and `expectedRecords` (`tools/registry/certification.ts:356-405`), so the per-year duty is disclosed; only the enrolment payload gap remains (reissued as PF-N4/Low).
- **Prior PF-05 (no certification slice in compact observation) — RESOLVED.** `credentials.certifications` is now emitted with status, `recordsComplete`, crops and `enablingTool` (`observe.ts:1538-1572`, `observe-views.ts:918-1016`); no payment-day field exists because the premium is sale-time, not a dated payment.
- **Prior PF-06 (stale prior findings) — RESOLVED** by this rewrite; current findings cite only symbols present in the current tree.

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.
