# Stage 3 - Record and practice duties

**Question.** Do welfare records survive audit through
`certificationRecordsComplete`, does `recordWelfareReputation` move processor
standing, and does a missing record produce a specific, non-destructive
consequence with an actionable next tool?

**Verdict: PARTIAL.** Records are persisted, corroborated at filing, read by the
seeded audit and by sale resolution, and processor standing moves at
`send_to_processing`. But reinstatement destroys the records, field evidence is
corroborated against a dead `day` branch and a work order's due day rather than
its completion day, and the annual-year arithmetic is misreported in the sales
slice.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Exposed | `log_certification_record` schema admits applicationId/application_id/id, fieldId/field_id, herdId/herd_id, kind/recordKind/record_kind, day, yearIndex/year_index | source-verified (`certification.ts` L264-282) | PASS |
| Reachable | Handler needs an existing enrolled application and corroborated farm work on or before the declared day | source-verified (`certification.ts` L321-346) | PASS |
| Executed | `recordCertificationPractice` appends one dated record and increments `recordCount` | source-verified (`certifications.ts` L891-926; tool L348) | PASS |
| Effective | `certificationRecordsComplete` is consulted by the sale premium, the Night audit and observation | source-verified (L594; callers at L773, L1155, `observe-views.ts` L1633, `labour-management.ts` L416/L464) | PASS |
| Effective | A welfare record must be welfare/herd work, not any field operation | source-verified: `kind` is free text and records accept `fieldId` or `herdId`; no category check | PARTIAL (`WEL-07`) |
| Observable | Missing-record consequence is specific and names the next tool | source-verified: `CERTIFICATION_PREMIUM_WITHHELD` notice plus `premiumWithheldReason` and `enablingTool: log_certification_record` in sale data | PASS |
| Non-destructive | Audit suspension/fine are posted, the sale still proceeds at base price | source-verified (`resolveCertificationSale` L1154-1211) | PASS |
| Durable | Records survive the Night audit and snapshots | source-verified for audit; **not** for reinstatement (`reinstateCertification` L987-1014 drops `records`) | PARTIAL (`WEL-02`) |
| Processor standing | `recordWelfareReputation` is called with a state-derived welfare score and the result is read back | source-verified (`markets.ts` L1915-1925; `reputation.ts` L423) | PASS (only at `send_to_processing`, `WEL-05`) |
| Repeatable | One record per year is required for each year from application start | source-verified (`certificationRecordsComplete` L615-623) | PASS |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 3.1 | `log_certification_record {applicationId, herdId, kind, day, yearIndex}` | order 76; `M/A/E`; always available; hand-written schema | `certification.ts` L283 | builds evidence only if field/herd + kind exist; refuses unknown field/herd; `certificationEvidenceCorroborated`; `recordCertificationPractice` | none | appends `CertificationRecord{fieldId?,herdId,day,yearIndex,kind}` to the application and raises `recordCount`; `assertCertifications` bounds records at 2,000 and checks dates/ids | returns `recordCount` and `recordsComplete`; `salesView` publishes the same completeness | none | `certifications.ts#recordCertificationPractice` L891; `certificationRecordHasEvidence` L355; `certificationEvidenceCorroborated` L533 | source-verified |
| 3.2 | same, bare evidence-free call | same | same | `evidence === undefined` -> `VALIDATION_ERROR` with a reason | none | unchanged | data only | none | `certification.ts` L310-320 | source-verified |
| 3.3 | same, herd evidence for `H-001` on the day of a routine procedure | same | same | `herd.procedures` contains a record on that year/day -> corroborated | procedure written by `manage_livestock` routine husbandry (`routine-husbandry.ts#applyRoutineProcedure` L220) | procedure list capped at 20 per herd | none specific | procedure cost posts veterinary/cash | `certificationEvidenceCorroborated` L545-557 | source-verified |
| 3.4 | same, field evidence | same | same | matches `field.fieldHistory` entries only if they carry `day` (they do not), otherwise a completed work order whose **dueDay** equals the declared day | work orders are created/completed by the scheduler | work orders persist; `FieldHistoryEntry` is `{cropId, yearIndex, yieldPerAcre?}` | none | none | `certifications.ts` L558-574; `state/field-state.ts#FieldHistoryEntry` L433 | source-verified (`WEL-07`) |
| 3.5 | Night audit (no agent call): `settlementSweepsNight` -> `auditCertificationsNight` | runs every Night when applications exist; receives catalog definitions and `ctx.seed` | `lending-night.ts` L132-144 | for each active claim with incomplete records, once per application-year (`certification_audited:<id>:<year>`), draws `certificationAuditFires`; on fire suspends, records a `certification_fraud` violation and marks it inspected | finance Night pass | persists `lastAuditYearIndex`, `lastAuditPassed:false`, suspension fields, a violation row, a fine posting, and the audit/skip markers in `programsState.applications`; `assertCertifications` and `assertProgramsState` validate | status `suspended`; `certification_reinstatement` deadline; get_certifications shows lastAudit fields | `fines` debit 50,000c per caught claim; cash and/or `accounts_payable` credit | `certifications.ts#auditCertificationsNight` L748; `settleCertificationFraudFines` L666 | source-verified |
| 3.6 | Sale-time audit: any covered sale calls `resolveCertificationSale` | inside `sellLivestockProduct`, `send_to_processing`, etc. | sale handlers | same seeded draw for each active covered claim with incomplete records; on fire suspend + violation + fine | none (synchronous) | same persisted fields | sale data carries `certificationFraudCaught`, suspended ids and withheld reason | same fine | `certifications.ts#resolveCertificationSale` L1039 | source-verified |
| 3.7 | `recordWelfareReputation(state, herdId, welfareScore)` | called from `send_to_processing` after settlement | `markets.ts` L1915 | adjusts `processor:<id>` and `processor` reputation by `+1..3` above 50 or `-1..` below | none | reputation graph persists in state | result publishes before/after standing and delta | payout was already priced with the pre-sale standing | `reputation.ts#recordWelfareReputation` L423; `recordProcessorStanding` L307 | source-verified |
| 3.8 | `reinstate_certification` | order 77.5; `M/A/E`; compliance domain | `compliance.ts` L1042 | requires derived status `suspended`; charges fee; `reinstateCertification` rebuilds the application **without `records`** and sets `lastAuditPassed:true` | none | `recordCount` retained, `records` gone; invariant still passes because it only checks `recordCount >= 0` | returns status `certified`, `daysUntilReinstatement: 0` | fee posted marketing/cash | `certifications.ts#reinstateCertification` L974; `compliance.ts` L1146-1186 | source-verified (`WEL-02`) |

## The seeded audit is real

`certificationAuditFires` draws
`uniform(seed, 'events', day, rngPhaseCoordinate(yearIndex, 'night', 'certification', applicationId), 0)`
and compares it with `audit_probability_pct / 100` (20% for welfare). The
Night caller passes `ctx.seed` (the run seed), the same seed the tool context
exposes to `get_certifications`, so the advertised schedule and the Night draw
share one authority. A miss is recorded as `lastAuditPassed:false` and a
`cert_audit_skipped:` marker; it is never recorded as a pass.

## Findings

- `WEL-02` (High): reinstatement drops dated records while advertising an
  immediate premium restore.
- `WEL-06` (Medium): the sales slice computes `expectedRecords` from one
  year's annual requirement while `recordsComplete` requires every year.
- `WEL-07` (Medium): field evidence corroboration is dead for field history and
  compares a work order's due day, not its completion day. The committed test
  `tests/unit/admin-fixes-certification.test.ts` (C-04) expects a history entry
  without a day to corroborate; current source cannot satisfy it.
- `WEL-05` (Medium): processor-standing movement is only on
  `send_to_processing`.
- `WEL-15` (Low): `recordCertificationPractice` has no cap matching the 2,000
  record invariant.
- `WEL-16` (Low): duplicate records are accepted.
- `WEL-08` (Medium): a lapsed suspension leaves stored status stale (stage 7).
