# Stage 6 - Observation and alerts (`organic`)

**Stage verdict: Partial.** `get_certifications` is a real, readable status tool that publishes the organic terms, days remaining, eligible crops, audit probability/requirement, audit history and a seeded audit schedule. `buildObservation` publishes a generic certification row, but there is no organic-specific card, no transition-completion deadline for `organic`, no suspension deadline or reinstatement fee in the readout, and the sales row's `expectedRecords` is not the completeness authority. The compliance requirement list repeats a stored status and points an already-enrolled applying application at `apply_certification`.

- Fixed scenario: standard opening; `organic` enrolled on day 1.
- Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `get_certifications` is a readable status tool in every phase | `source-verified` | `registry/certification.ts` order 77, phase `*`, `readOnly: true` | yes |
| It publishes the organic terms and reachability | `source-verified` | lines 408-432 | transitionYears 3, premiumPct 18, premiumCarryoverOnly true, feeCentsPerAcre 3000, auditProbabilityPct 25, annualRecordRequirement 1, eligibleCrops 15, reachableThisRun false |
| It publishes per-application status, days remaining and records | `source-verified` | lines 433-497 | status, daysRemaining, premiumPct, unreachableThisRun, recordCount, expectedRecords, recordsComplete, lastAudit fields, auditSchedule, enablingTool |
| It omits the suspension deadline and reinstatement fee | `source-verified` | lines 433-497 compared with `compliance.ts:1084-1103,1170-1185` | no `suspendedUntilDay`, `daysUntilReinstatement` or fee in the readout |
| `enablingTool` is self-referential for an applying claim | `source-verified` | lines 486-496 | `certified && !recordsComplete` -> log, else `get_certifications`; an applying claim is told to call the same read |
| `buildObservation` carries a sales credential row | `source-verified` | `observe.ts:4353`; `observe-views.ts:1622-1658` | id, certificationId, name, status, recordCount, expectedRecords (`annual_record_requirement`), recordsComplete, cropIds, transitionYears, auditChancePct, feeCentsPerAcre, premiumPct, enablingTool |
| No organic-specific observation card exists | `source-verified` | `observe-views.ts` builds welfare (1102-1157) and grass-fed (1167-1245) cards only; `observe.ts:4354-4355` attaches those two | organic has no card; `certificationActivationNote` is never called for it |
| Transition-completion deadline is published only for `organic_transitional` | `source-verified` | `observe-alerts.ts:1044-1060` | `certificationId !== 'organic_transitional'` -> continue |
| Expiry and reinstatement deadlines are state-backed | `source-verified` | `observe-alerts.ts:759-782` | expiry only when `expiresAt` exists (never written); reinstatement at today's day when `suspendedUntilDay` is set |
| A separate annual certification "expiry" deadline is invented from `certifiedAt + 365` | `source-verified` | `registry/finance.ts:307-319` | points at `get_certifications`; no expiry mechanic exists |
| `get_nmp_status` publishes a certification requirement row | `source-verified` | `compliance.ts#complianceRequirements` lines 972-990 | kind `certification:<id>`, dueDay from `suspendedUntilDay ?? expiresAt.day ?? startedAt.day`, status `application.status`, enablingTool apply/log/reinstate |
| The row uses the stored status, not the derived one | `source-verified` | line 980 vs `#certificationStatus` | a lapsed suspension still reads `suspended`; an applying claim reads `applying` |
| An applying claim is pointed at `apply_certification` | `source-verified` | lines 981-986 | following it returns `ALREADY_ENROLLED` |
| A certified-produce opportunity exists only when certified | `source-verified` | `profit-opportunities.ts:678-685` | `certificationStatusFromState === 'certified'` and inventory > 0; organic cannot activate in-year |
| The exact seeded audit days are disclosed | `source-verified` | `registry/certification.ts#seededAuditSchedule` (42-74), attached at 480-485 | a 365-day list of days on which an audit would fire |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | `get_certifications` (order 77, `*`, read-only; generated read-only arg surface); `get_nmp_status` (compliance read); `get_observation` (observation). |
| Registration and availability predicate | `certificationToolEntries` and `complianceToolEntries` in `TOOL_REGISTRY`; no state gate; `get_certifications` callable in every phase including Night as a read. |
| Handler | `registry/certification.ts:400-505`; compliance requirement builder `engine/compliance.ts:972-990`; observation assembly `engine/observe.ts:4353-4355` + `engine/observe-views.ts:1622-1658`. |
| Engine mutation | None (all read-only). |
| Scheduler / Night caller | `seededAuditSchedule` is the only audit-related read; the actual audit is stage 5. |
| Persisted state and invariants | Reads `extendedSystems.certifications.applications`, `programsState.applications` (audit markers), `finance` for the deadline list. No writes. |
| Observation / alert | `get_certifications` data described above; sales credentials row; `certification_expiry` / `certification_reinstatement` deadlines; finance certification deadline; `get_nmp_status` row; `sell_certified_produce` opportunity. |
| Ledger / NAV settlement | None in this stage. |
| Exact source symbols | `certificationToolEntries` (`get_certifications`); `buildSalesObservationSlices`; `seededAuditSchedule`; `namedDeadlines`/`upcomingObligationItems` certification loops; `complianceRequirements`; `visibleProfitOpportunities`. |
| Evidence class | `source-verified`. |

## Findings in this stage

- **CER-28 (Medium)** - organic observation gaps: no organic card (while welfare and grass-fed have one), no transition-completion deadline (only `organic_transitional` gets one), `get_certifications` omits the suspension deadline/fee and gives a self-referential enabling tool for applying claims, and the sales row publishes `annual_record_requirement` as `expectedRecords` instead of `certificationExpectedRecords`.
- **CER-35 (Medium)** - the `get_nmp_status` certification requirement uses the stored status and points an applying application at `apply_certification` (`ALREADY_ENROLLED`), so the advertised next step is a dead end.
- **CER-07 (Medium)** - the finance deadline list invents an annual expiry from `certifiedAt + 365` although no expiry is ever enforced; together with the never-written `expiresAt`, the agent is warned about a renewal that does not exist.
- **CER-38 (Low)** - `get_certifications.auditSchedule` discloses the exact seeded audit days while the tool description says audits cannot be booked or scheduled; an agent can time sales around them.
- **CER-39 (Low)** - the `apply_certification` success payload drops the carryover disclosure that the confirm rejection carried (see stage 2).

## What would verify it (not run)

Fixed-seed read after enrolling organic: assert `get_certifications` reports daysRemaining 1095, `premiumCarryoverOnly: true`, 15 eligible crops, and no suspension fields; assert `get_observation` contains the credential row with the same status but no transition due date; assert `get_nmp_status` names an enabling tool that is not `apply_certification`. Negative: with no application, the organic program row still lists terms and the credential block is absent.
