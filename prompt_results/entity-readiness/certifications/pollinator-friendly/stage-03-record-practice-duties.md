# Stage 03 — Record and practice duties

**Verdict: Not functional on the crop path (`source-verified`).**
`log_certification_record` validates and persists evidence, and `certificationRecordsComplete` is the single completeness authority, but a tool-created crop work order can never corroborate a field record. The field branch of `certificationEvidenceCorroborated` requires `order.dueDay === evidence.day && order.dueYearIndex === evidence.yearIndex`, and no tool sets those fields on crop work orders. **PF-01 (Critical).**

## Public surface and schema

- Tool: `log_certification_record`, `domain: 'certification'`, `phase: 'M/A/E'`, order 76, `src/farmbench/tools/registry/certification.ts#certificationToolEntries`.
- Schema: `applicationId` / `application_id` / `id`, `fieldId` / `field_id`, `herdId` / `herd_id`, `kind` / `recordKind` / `record_kind`, `day` (integer 1–365), `yearIndex` / `year_index` (integer >= 0). `additionalProperties: false`.
- Provider-visible, no `available` predicate beyond phase.

## Trace

| Step | Symbol | Behaviour | Evidence |
|---|---|---|---|
| 1. Evidence shape | `registry/certification.ts` (`invoke`) | `evidence` built only when `(fieldId or herdId)` and `kind` are non-empty; otherwise `VALIDATION_ERROR` (“requires fieldId or herdId, kind, day and yearIndex evidence”). **CER-05 resolved.** | `source-verified` |
| 2. Existence | same handler | `fieldId` must match `state.fields`; `herdId` must match `state.livestock`; else `VALIDATION_ERROR`. | `source-verified` |
| 3. Corroboration | `certificationEvidenceCorroborated` (`src/farmbench/engine/certifications.ts:557`) | Rejects future days and missing/invalid evidence. Herd branch: any `herd.procedures` matching `day` and `yearIndex`. Field branch: a `complete` work order on the field with `dueDay === evidence.day && dueYearIndex === evidence.yearIndex`. | `source-verified` |
| 4. Mutation | `recordCertificationPractice` (`certifications.ts:985`) | Appends the record to `application.records[]`, increments `recordCount`, persists `extendedSystems.certifications`. | `source-verified` |
| 5. Completeness | `certificationRecordsComplete` (`certifications.ts:614`) | Requires derived status `certified`, `annual_record_requirement > 0`, at least one evidence-bearing record for **every** year from `startedAt.yearIndex` to the current year. `pollinator_friendly` requires 1 record/year. | `source-verified` |
| 6. Result read | same handler | Returns `OK` with `recordCount`, `recordsComplete`, `evidenceFiled`. | `source-verified` |
| 7. Auction/audit use | `resolveCertificationSale` (`certifications.ts:1133`), `auditCertificationsNight` (`certifications.ts:839`) | Both consume `certificationRecordsComplete`; sale withholds the premium, Night may suspend. | `source-verified` |

## Why the crop field path is unreachable (PF-01)

- `createWorkOrder` defaults `dueDay: input.dueDay ?? null` (`src/farmbench/engine/scheduler/work-orders.ts`).
- `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) — the shared creator used by `plant_field`, `spray_field`, `harvest_field`, etc. — never passes `dueDay` or `dueYearIndex` to `createWorkOrder` (the only `dueDay` use in that file is a status read at line 2647).
- `buildStartingState` starts with `workOrders: []`.
- The scheduler only anchors `dueYearIndex` once an order has a non-null `dueDay` and is overdue (`src/farmbench/engine/scheduler/work-orders.ts` around lines 1655–1680).
- Therefore no tool-created crop work order has a `dueDay`/`dueYearIndex` pair that can equal a valid evidence day/year. `certificationEvidenceCorroborated` returns `false` for all field evidence; a crop-only farm can never satisfy `certificationRecordsComplete`, so:
  - the 6% premium is always withheld at every eligible outlet;
  - the annual seeded audit (15%) treats the claim as incomplete and can suspend it.
- The herd branch remains reachable but is not crop-scoped: any husbandry procedure dated to the evidence day satisfies the record, even for a crop-only certification. This is a wrong-domain workaround, not a fix.

**Recovery today:** none for a crops-only farm. A mixed farm can file a herd-dated record, but that record does not represent the required habitat/low-drift work.

## Missing-record consequence

- On any sale: `resolveCertificationSale` returns `premiumPct = 0`, `premiumWithheldReason` naming the incomplete application id, `recordsIncompleteApplicationIds`, and appends a `CERTIFICATION_PREMIUM_WITHHELD` notice (`certifications.ts:1290`). Non-destructive (the sale proceeds at the base price).
- `sell_spot` and `settle_elevator` include `enablingTool: 'log_certification_record'` in the response; `sell_direct` includes `premiumWithheldReason` but no `enablingTool`.
- At Night, `auditCertificationsNight` ignores complete claims and, for incomplete claims once per application-year, runs `certificationAuditDecision`; a fired draw calls `suspendCertification` (`certifications.ts:1023`) and `settleCertificationFraudFines`. The suspension window is set to 365 days (`suspendedUntilDay`/`suspendedUntilYearIndex`).
- Recovery surfaces: `reinstate_certification` (`src/farmbench/tools/registry/compliance.ts:1053`, phase `M/A/E`) lifts a suspension for another fee (`fee_cents_per_acre * acres`), and the `certification_reinstatement` named deadline is published in observation (`observe-alerts.ts:979`).

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Exposed | `log_certification_record` provider-visible, order 76, phase `M/A/E` | `source-verified` | Pass |
| Exposed | Schema admits `applicationId`, `fieldId`, `herdId`, `kind`, `day`, `yearIndex` and snake aliases | `source-verified` | Pass |
| Reachable | Valid **field** evidence can be corroborated | `source-verified` | **Fail — PF-01** |
| Reachable | Valid **herd** evidence can be corroborated | `source-verified` | Pass (cross-domain caveat) |
| Executed | Handler validates, corroborates, appends record and recomputes completeness | `source-verified` | Pass |
| Effective | `certificationRecordsComplete` reads persisted `records[]`, not caller labels | `source-verified` | Pass |
| Consequence | Incomplete records → withheld premium + notice; non-destructive | `source-verified` | Pass |
| Consequence | Missed record → Night audit may suspend (not advisory) | `source-verified` | Pass |
| Observable | Sale response names withheld reason and (spot/elevator) next tool | `source-verified` | Pass with PF-04 caveat |
| Recovery | `reinstate_certification` restores status | `source-verified` | Pass, but PF-02 loses records |

## Findings originating here

- **PF-01 (Critical)** — field evidence corroboration is unreachable for tool-created crop work orders.
- **PF-02 (High)** — `reinstateCertification` rebuilds the application without `records`, dropping compliance evidence on the recovery path.
- **PF-03 (Medium)** — habitat practice can be self-attested by a free-text `file_log_entry`.
