# Stage 3 - Record and practice duties

Verdict: **Partially functional**. Records survive audit and gate the premium, but the grass-fed duty is generic and one corroboration path is dead.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `log_certification_record` is registered once, phase M/A/E | source-verified | `src/farmbench/tools/registry/certification.ts:254-280` |
| Evidence-free calls are refused with a specific reason | source-verified | `certification.ts:308-318` (`VALIDATION_ERROR`, reason names field/herd, kind, day, yearIndex) |
| Field/herd ids must exist | source-verified | `certification.ts:319-333` |
| Evidence must be corroborated by completed work on or before the declared day | source-verified | `certification.ts:334-344`; engine `src/farmbench/engine/certifications.ts:473-515` (`certificationEvidenceCorroborated`) |
| Herd evidence corroborates against a dated husbandry procedure | source-verified | `certifications.ts:485-497` |
| Field evidence corroborates against field history **or** a completed work order | source-verified, with dead branch | `certifications.ts:498-514` |
| Field-history branch can never match: `FieldHistoryEntry` has no `day` field | source-verified | `src/farmbench/engine/state/field-state.ts:438-442` (`cropId`, `yearIndex`, optional `yieldPerAcre`); comparison `certifications.ts:503-506` compares `day === evidence.day` where `day` is always `undefined` |
| Work-order branch can match: completed order on the field with the same due day/year | source-verified | `certifications.ts:507-513`; `dueDay`/`dueYearIndex` exist on `WorkOrderState` (`src/farmbench/engine/scheduler/work-orders.ts:480`) |
| Records persist on the application and survive the tick | source-verified | `recordCertificationPractice` (`certifications.ts:830-865`); bounded array invariant (`invariants-extra.ts:913-936`, max 2000) |
| Audit completeness: certified status + at least one evidenced record per year since enrolment, meeting the annual requirement | source-verified | `certificationRecordsComplete` (`certifications.ts:533-564`) |
| Missing records withhold the premium, post a notice and feed the audit | source-verified | `resolveCertificationSale` (`certifications.ts:1073-1123`), Night audit (`:711-763`) |
| No pasture/grazing-specific record predicate exists | source-verified | the whole record vocabulary is free-text `kind` (`certification.ts:272-275`); no `pasture`/`grazing` check in `certifications.ts` |

## Complete trace

- **Public tool/action and schema**: `log_certification_record`, `domain: certification`, `action: log_certification_record`, `phase: 'M/A/E'` - `certification.ts:256-280`. Properties: application aliases, field/herd aliases, kind aliases, `day` (1..365), `yearIndex`/`year_index` (>=0).
- **Registration/availability**: `src/farmbench/tools/registry.ts:173`; no state predicate.
- **Handler**: `certification.ts:281-385`; success returns `recordCount`, `recordsComplete`, `evidenceFiled` (:365-377).
- **Engine mutation**: `recordCertificationPractice` (`certifications.ts:830-865`) appends to `records` and increments `recordCount`.
- **Scheduler/Night caller**: `auditCertificationsNight` (`certifications.ts:687-788`) reads `certificationRecordsComplete` each Night and may suspend.
- **Persisted state and invariants**: `CertificationApplicationState.records` (`compliance-state.ts:30-31`), `assertCertifications` (`invariants-extra.ts:913-936`).
- **Observation/alert**: `recordsComplete` and `enablingTool` in the sales slice (`src/farmbench/engine/observe-views.ts:1198-1216`); `get_certifications` reports `recordCount`, `expectedRecords`, `recordsComplete` (`certification.ts:455-465`).
- **Ledger/NAV settlement**: none directly; the gate affects the sale premium (stage 4).

## Findings

- **GF-03 (Medium)**: dead field-history corroboration branch. Fix: either give history rows the completion day (persist `day` on `FieldHistoryEntry` at harvest) or delete the branch and document work orders/herd procedures as the only evidence. Positive regression: a record dated to a harvest day is accepted and one dated to a non-work day is rejected. Negative regression: a future-dated record is still rejected (`certifications.ts:478-484`).
- **GF-04 (Medium)**: the "pasture and grazing records" duty is not modeled; any corroborated spray or herd procedure satisfies it. Fix: for `category === 'grass_fed'`, require records whose corroborating work is grazing/forage (paddock rotation, forage harvest) or whose `kind` is drawn from a published grass-fed vocabulary. Positive regression: a corn spray record alone leaves `certificationRecordsComplete` false. Negative regression: a corroborated grazing record still passes.
