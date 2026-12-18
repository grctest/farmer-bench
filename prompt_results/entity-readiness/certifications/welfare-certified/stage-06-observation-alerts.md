# Stage 6 - Observation and alerts

**Question.** Do status tools and `buildObservation` disclose the certification's
current status, due dates, eligible acres/crops, payment day and next enabling
tool?

**Verdict: PARTIAL.** The main reads exist and are state-derived, but the
welfare card omits the next enabling tool and any due/payment date, the sales
slice publishes the wrong scope and expected-record count, and the compliance
row reads the stored status rather than the derived one.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Exposed | `get_certifications` and `get_observation` are available in every phase | source-verified | PASS |
| Reachable | The welfare card appears when a herd or application exists (the opening has a herd) | source-verified (`observe-views.ts` L1124) | PASS |
| Executed | Card, sales slice and compliance row are built from persisted state each observation | source-verified | PASS |
| Effective | Status is the clock-derived status, not a stale stored label | source-verified in the card and sales slice (`certificationStatusFromState`); the compliance row uses the stored `application.status` | PARTIAL (`WEL-08`) |
| Effective | Scope shown to the agent matches what can pay | source-verified: the card lists `productIds`; the sales slice lists `cropIds` (feed crops) instead | PARTIAL (`WEL-06`) |
| Effective | Expected record count matches the completeness rule | source-verified: card uses `certificationExpectedRecords`; sales slice uses one year's requirement | PARTIAL (`WEL-06`) |
| Observable | Next enabling tool is named | source-verified: `get_certifications` and the sales slice name it; the welfare card does not | PARTIAL (`WEL-10`) |
| Observable | Alerts/deadlines exist for suspension and expiry | source-verified: `certification_reinstatement` deadline names `reinstate_certification`; expiry branch is dead (`CER-07`) | PARTIAL |
| Settled | Observation changes no state and posts nothing | source-verified (all views are pure reads) | PASS |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 6.1 | `get_certifications` | order 77; `*`; read-only | `certification.ts` L400 | none | none | reads applications and program markers | status, daysRemaining, premium, unreachable flag, recordCount, expectedRecords, recordsComplete, last audit, skipped flag, auditSchedule, enablingTool, active ids | none | `certification.ts` L433-503 | source-verified |
| 6.2 | `get_observation` -> `welfareCertification` | always when herds/application exist | `observe-views.ts#welfareCertificationView` L1102 | none | none | reads applications + `farmWelfare` | id/name/status/premium/fee/audit chance/annual requirement/transition/carryover/activation note/productIds/processorOutlets/recordsComplete/recordCount/expectedRecords/herds | none | `observe-views.ts` L1102-1157; `observe.ts` L2540 | source-verified |
| 6.3 | `get_observation` -> `sales.certifications[]` | part of the sales slice | `observe-views.ts#buildSalesObservationSlices` L1622-1659 | none | none | reads applications | id, certificationId, name, status, recordCount, expectedRecords (one year), recordsComplete, cropIds (feed crops), transitionYears, auditChancePct, fee, premium, enablingTool | none | `observe-views.ts` L1622 | source-verified (`WEL-06`) |
| 6.4 | `get_nmp_status` -> certification requirement row | compliance read | `compliance.ts#complianceRequirements` L972-990 | none | none | reads stored `application.status`, `suspendedUntilDay`, `expiresAt`, `startedAt` | kind `certification:<id>`, dueDay, status, enablingTool (`reinstate_certification` / `log_certification_record` / `apply_certification`), evidence text | none | `compliance.ts` L972-990 | source-verified (`WEL-08`) |
| 6.5 | Deadlines: `namedDeadlines` | part of observation/`get_notices` | `observe-alerts.ts` L759-782 | none | none | reads stored application fields | `certification_expiry` only if `expiresAt` (never written) and `certification_reinstatement` if `suspendedUntilDay` (due "today", tool `reinstate_certification`) | none | `observe-alerts.ts` L759-782 | source-verified |
| 6.6 | `get_upcoming_obligations` certification row | finance tool | `registry/finance.ts#upcomingNamedDeadlines` L307-319 | none | none | reads `certifiedAt` | `certification_expiry:<id>` at `certifiedAt + 365`, enabling `get_certifications` - a deadline nothing enforces | none | `registry/finance.ts` L307-319 | source-verified (`CER-07`) |
| 6.7 | Profit opportunity `sell_certified_produce` | observation lever + `get_profit_levers` | `profit-opportunities.ts` L678-685 | none | none | derived certified status + any inventory | label points at `sell_direct` | none | `profit-opportunities.ts` L379-384, L678 | source-verified |

## What is missing

- The welfare card has no `enablingTool` and no due date or payment day. Its
  `activationNote` explains the premium condition but does not tell the agent
  to file a record.
- No alert fires when records are incomplete; completeness is only a passive
  field in observation and in `get_certifications`.
- The sales slice's `cropIds` for welfare are the six feed crops that can never
  pay; the covered product ids are absent from that slice.
- The compliance row and reinstatement deadline read stored fields that are
  never cleared when a suspension lapses (`WEL-08`).

## Findings

- `WEL-06` (Medium): wrong scope and expected count in the sales slice.
- `WEL-08` (Medium): stored-versus-derived status divergence after a lapse.
- `WEL-10` (Low): welfare card lacks next enabling tool and due/payment dates.
- `WEL-11` (Low): audit schedule advertises days the Night pass will never audit.
- `CER-07` (Medium): an expiry deadline is advertised by finance although no
  expiry exists.
