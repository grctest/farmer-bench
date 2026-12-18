# Stage 3 - Record and practice duties (`organic`)

**Stage verdict: Partial.** `log_certification_record` now requires real, corroborated dated evidence, and `certificationRecordsComplete` reads the persisted records rather than a counter - the sale gate cannot be satisfied by a bare counter. But the annual requirement can be satisfied by re-filing the same work, the delegated `records_filing` chore only bumps a counter that no gate reads, the published `expectedRecords` disagrees with the completeness rule across transition years, and a paid reinstatement discards the dated records.

- Fixed scenario: standard opening; records need completed field/herd work on or before the declared day.
- Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `log_certification_record` is exposed in M/A/E | `source-verified` | `registry/certification.ts:255-282`; registry assembly | one entry, no availability gate |
| Missing evidence is rejected with a specific reason | `source-verified` | handler lines 300-320 | `VALIDATION_ERROR` `requires fieldId or herdId, kind, day and yearIndex evidence` |
| Unknown field/herd is rejected | `source-verified` | lines 321-335 | `VALIDATION_ERROR` `fieldId/herdId must reference existing farm work` |
| Evidence must be corroborated by completed work on the declared date | `source-verified` | lines 336-346; `#certificationEvidenceCorroborated` (533-575) | field history row or completed work order with matching `dueDay`/`dueYearIndex`; herd procedure with matching date; future dates rejected |
| Accepted records are appended to persisted state | `source-verified` | lines 347-379; `#recordCertificationPractice` (891-926) | `records[]` grows, `recordCount` increments, `recordsComplete` recomputed |
| Completeness reads dated records per year, not the counter | `source-verified` | `#certificationRecordsComplete` (594-625) | requires `certified` status, annual > 0, at least one evidence record, then >= annual records for each year from `startedAt.yearIndex` to `clock.yearIndex` |
| Completeness is impossible for `organic` in a 365-day run | `source-verified` | `#certificationStatus` returns `applying` until ordinal 1096; `#certificationRecordsComplete` line 599 returns false | consistent with no in-year premium; records can still be filed |
| Duplicate evidence counts repeatedly | `source-verified` | `#recordCertificationPractice` has no uniqueness check; `#certificationRecordsComplete` counts rows per year | filing the same work order N times satisfies N records |
| The `records_filing` chore files no evidence | `source-verified` | `tools/registry/labor.ts:1441-1461` calls `recordCertificationPractice(state, id)` with no evidence | increments `recordCount` only; no `records[]` entry, so completeness is unchanged |
| `expectedRecords` disagrees with completeness for transition years | `source-verified` | `#certificationExpectedRecords` (337-352) vs `#certificationRecordsComplete` | at certification of the 3-year organic claim: expected 1, required 4 (years 0-3) |
| Reinstatement drops records | `source-verified` | `#reinstateCertification` (974-1015) | rebuilt application keeps `recordCount` but not `records` |
| Records are bounded and shape-validated | `source-verified` | `state/invariants-extra.ts#assertCertifications` lines 930-952 | max 2,000; day 1..365; yearIndex >= 0; kind non-empty; field or herd id |
| Suspension preserves records | `source-verified` | `#suspendCertification` (929-952) | spreads the application, only status/audit/suspension fields change |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | `log_certification_record` (order 76, `M/A/E`), closed schema: `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` (integer 1..365), `yearIndex`/`year_index` (integer >= 0). No `required`. |
| Registration and availability predicate | `certificationToolEntries` -> `TOOL_REGISTRY`; always visible in M/A/E; no domain prerequisite. |
| Handler | `registry/certification.ts` lines 283-387. |
| Engine mutation | `recordCertificationPractice` appends `CertificationRecord` and increments `recordCount`; `certificationEvidenceCorroborated` is the gate. |
| Scheduler / Night caller | Night audit and sale audit call `certificationRecordsComplete` (stage 5); the delegated `records_filing` chore in `assign_task` calls `recordCertificationPractice` without evidence. |
| Persisted state and invariants | `extendedSystems.certifications.applications[].records[]` and `recordCount`; `assertCertifications` bounds records at 2,000 and validates each shape. |
| Observation / alert | Sale result `recordsComplete` + `recordCount`; `get_certifications` per application; sales credentials row `recordsComplete`, `recordCount`, `expectedRecords`, `enablingTool`; inspection packet row. |
| Ledger / NAV settlement | No cash at filing; premium is withheld at sale when incomplete (`resolveCertificationSale`). No NAV bucket reads records. |
| Exact source symbols | `certificationToolEntries` (`log_certification_record`); `recordCertificationPractice`; `certificationRecordHasEvidence`; `certificationEvidenceCorroborated`; `certificationRecordsComplete`; `certificationExpectedRecords`; `reinstateCertification`; `assign_task` handler in `registry/labor.ts`. |
| Evidence class | `source-verified`. |

## Findings in this stage

- **CER-24 (Medium)** - duplicate dated evidence satisfies `annual_record_requirement`: one completed operation re-filed N times counts as N records.
- **CER-29 (Medium)** - the `records_filing` delegated chore increments `recordCount` without writing evidence; no audit or sale gate reads `recordCount`, so the chore is cosmetic and can mislead an agent into believing records were filed.
- **CER-30 (Medium, multi-year only)** - `certificationExpectedRecords` understates the records `certificationRecordsComplete` demands for transition years (1 vs 4 at organic certification).
- **CER-11 (High)** - `reinstate_certification` rebuilds the application without `records`, destroying filed evidence while keeping `recordCount`; the next audit can re-suspend a claim the agent had documented.
- **CER-41 (Low)** - two same-category applications double the record duties (see stage 2).

## What would verify it (not run)

Fixed-seed sequence: plant/complete one field operation on day D; file it once -> `OK`, `recordsComplete` unchanged while applying; file the identical evidence again -> second record appended (demonstrating CER-24); run `assign_task {kind:'records_filing', targetId:<application>}` -> `recordCount` +1 and `recordsComplete` unchanged (demonstrating CER-29). Positive regression for a fix: two distinct completed operations on different days count two; negative: the same operation filed twice counts one.
