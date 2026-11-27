# Stage 3 — Record and practice duties (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Records must persist through `certificationRecordsComplete` | `certifications.ts#certificationRecordsComplete:442-474`; `recordCertificationPractice:736-772` | source-verified | Present |
| Habitation/spray records are the filed duty | `tools/registry/certification.ts#log_certification_record:209-335`; `certifications.ts#certificationRecordHasEvidence:286-301` | source-verified | Generic dated field/herd evidence only |
| Missing record has a specific, non-destructive consequence with an actionable tool | `certifications.ts#resolveCertificationSale:1006-1029` (`CERTIFICATION_PREMIUM_WITHHELD`); `tools/registry/certification.ts:418-427` (`enablingTool:'log_certification_record'`) | source-verified | Present |
| Corroboration ties a record to completed work on the declared day | `certifications.ts#certificationEvidenceCorroborated:388-425` | source-verified | **Year-only / day-agnostic** (`PF-03`) |

## Complete trace

- **Exposed:** the only public record tool is `log_certification_record` (`certification.ts:209-335`); the prompt-named `recordCertificationPractice` is an engine helper (`certifications.ts:736-772`) with live callers in `log_certification_record` (`certification.ts:295`) and `tools/registry/labor.ts:1427`. It is not dead.
- **Reachable:** `log_certification_record` is `phase:'M/A/E'`, accepts `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` (1..365) and `yearIndex`. A bare counter with no field/herd evidence is accepted and increments `recordCount` but appends nothing to `records` (`certifications.ts:757-767`), so it cannot satisfy `certificationRecordsComplete`.
- **Executed:** the handler refuses a nonexistent field/herd id (`VALIDATION_ERROR`, `certification.ts:264-279`) and refuses evidence that fails `certificationEvidenceCorroborated` (`280-293`). It then calls `recordCertificationPractice`, recomputes `recordsComplete` and returns `recordCount`, `recordsComplete`, `evidenceFiled`.
- **Effective:** `certificationRecordsComplete` requires status `certified`, a positive integer `annual_record_requirement`, at least one evidence-bearing record, and `annual` valid records for **every** year from `startedAt.yearIndex` through `clock.yearIndex` (`certifications.ts:448-473`). For this catalog row `annual = 1`. Because the entity is certified only from ~day 731 (PF-01), no in-year application ever satisfies the status precondition.
- **Corroboration gap (source-verified):** `certificationEvidenceCorroborated` rejects future-dated evidence and requires an existing field/herd, then accepts a field record if `fieldHistory` has *any* entry in the declared year, or if *any* work order on that field is `complete` (`certifications.ts:413-424`). It never compares `evidence.day` to the history/work-order day and never checks year on the work-order branch. A syntactically valid record can therefore claim a habitat or spray practice on a day with no work (`PF-03`).
- **Audit consequence:** `auditCertificationsNight` (`certifications.ts:592-694`, called from `engine/finance/lending-night.ts:132`) and `resolveCertificationSale` (`979-1005`) draw `certificationAuditFires` (15% for this row) only for active certified claims with incomplete records; a caught claim is suspended (`suspendCertification:774-797`), a fraud violation recorded and `INSPECTION_FINE_CENTS.certification_fraud` posted once (`settleCertificationFraudFines:510-574`). These are source-verified consequential mutations.
- **Observable and recoverable:** a withheld premium emits `CERTIFICATION_PREMIUM_WITHHELD` with the incomplete application ids (`certifications.ts:1014-1029`); `get_certifications` names `log_certification_record` as the next tool when certified-but-incomplete (`certification.ts:418-427`). Both are specific and non-destructive.

## Verdict

**Partially functional.** Records persist, audits and suspension mutate state, and withheld premiums are explicit and recoverable. The "habitat/spray record" duty is only generic dated field/herd evidence, and its day-level corroboration is absent. For a one-season run the duty is unreachable because status never becomes `certified`.
