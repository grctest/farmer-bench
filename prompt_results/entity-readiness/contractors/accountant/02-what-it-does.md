# 02 — What it actually does versus what it only records

## Scope

Determine whether an accountant consultation mutates a real
tax/depreciation/cash-flow outcome or only records a consultation and a note.
Verify the reply delivers a usable filing, a §179/bonus/MACRS election and a
lender-bound cash-flow projection; that the artifact is consumed by the loan
package gate and NAV; and that no path leaves the fee charged with no advice.

## Evidence matrix

| Item | Tool / symbol | Consumed by | Real effect | Check | Evidence |
|---|---|---|---|---|---|
| Fee debit | `requestConsultation` → `postLedgerEntry` | `finance.cashCents`, `computeNav`, `scoreFarmRun` | cash and NAV drop by 20,000¢ immediately | pass | source-verified |
| Consultation record | `withConsultations` | `manage_consultation status`, `consultationAlerts` | pending record with arrival day | pass | source-verified |
| Delayed reply | `advanceConsultationNight` | Night finance composer (night-gated) | writes `confidence`, `suggestion`, `deliverable` | pass | source-verified |
| Projection artifact | `ConsultationDeliverable.documentKey` | `resolveProjectionArtifact` → `file_lender_package` → `lenderPackageStatus` → `operatingLineLimit` | package completeness, line limit/spread | pass | source-verified |
| Projection content | `buildCashFlowReport(state.ledger)` | only `postingCount` & `netCents` used; not persisted | **no consumer** | ACC-05 | source-verified |
| Tax filing deliverable | `${TAX_FILED_PREFIX}${year}:...` in `programsState.applications` | `file_tax_return`, `postYearEndTaxExtension`, `postUnderpaymentPenalty`, `lenderDocumentEvidence` | blocks real filing, never settles tax; wrong state | ACC-01 | source-verified |
| Tax election deliverable | `${TAX_ELECTION_PREFIX}${year}:${class}` | `recordedTaxElectionAssetClass`, `applyTaxElection` | locks default class; blocks real election | ACC-02 | source-verified |
| `verifiedProjectionDocumentKeys` | helper | tests only | not a live consumer | ACC-08 | source-verified |
| Suggestion/confidence | `ConsultationRecord.suggestion`/`confidence` | displayed; `consultEnablingTool` | display only (except ACC-04 bad map) | partial | source-verified |

## Detail

The full loop is:

1. `manage_consultation action=request` validates the specialist/topic/brief,
   checks the US$ balance, calls `addInfoDays` for `arrival` (request day + 5)
   and posts one balanced ledger entry:
   debit `professional_fees` 20,000¢ / credit `cash` 20,000¢.
   `finance.cashCents` is set from `accountBalanceCents(ledger, 'cash')`.
2. `advanceConsultationNight`, called from
   `src/farmbench/engine/finance-system.ts#createFinanceSystem` during the
   night phase, resolves any request with `suggestion === undefined &&
   now >= arrival`. It draws from the isolated
   `consult.reliability` stream (`uniform(seed, 'consult.reliability',
   clock.day, 'reply:' + request.id, 0)`), derives `confidence` from
   `accuracy * briefQuality - bias ± 0.1`, chooses a `suggestion`, and for
   `accountant`/`finance` computes `cashFlow = buildCashFlowReport(ledger)`
   and `quality = confidence * grounding`.
3. A `cash_flow_projection` deliverable is written with
   `documentKey = lender_doc:cash_flow_projection:<consultId>`. On reply it is
   appended to `programsState.applications`; on
   `file_lender_package` with that `projectionArtifactId`,
   `resolveProjectionArtifact` re-derives it from the persisted record and
   stamps a year-scoped key `lender_doc:<year>:cash_flow_projection:<id>`.
   `lenderFiledDocuments(applications, year)` then reports
   `cash_flow_projection` present only when the year-stamped key is there.
   The package gate (`lenderPackageStatus`) and `operatingLineLimit` read that.
4. For `quality >= MIN_PROJECTION_QUALITY (0.5)` the handler also appends
   `tax_election:<year>:<class>` and
   `tax_filed:<year>:<income>:<deductions>:<prepaidApplied>` to
   `programsState.applications`.

Step 4 is the defect: those are the authoritative prefixes used by
`set_tax_election` and `file_tax_return`. The consultation writes them
without validating an election, without applying prepayments or pending
capital gains, without posting tax due, and without setting
`finance.taxLastFiled`. The downstream consequence is ACC-01/ACC-02: a real
`file_tax_return` is then refused with `ALREADY_FILED`; a real
`set_tax_election` is refused with `ALREADY_ELECTED`; the observation reports
`filedThisYear: false`; and `taxAuditNight` skips its audit.

There is no path that charges the fee and silently drops the record: the
request itself rejects arrivals that would cross the year boundary
(`arrival.yearIndex > clock.yearIndex`), and pending records are never pruned
by `pruneResolvedForRetention`.

The projection is "usable" only as a document key: the report's actual
projected cash figures are discarded (ACC-05).

## Status

**Partially functional** (source-verified; not runtime-probed).

- Live: fee, record, delayed reply, lender-package artifact admission.
- Broken: the tax filing/election deliverables impersonate the tax
  authorities and corrupt year-end tax state (ACC-01, ACC-02).
- Hollow: projection content and election decision (ACC-05, ACC-02).

## Findings

- ACC-01 (Critical), ACC-02 (High), ACC-05 (Medium), ACC-08 (Low).
