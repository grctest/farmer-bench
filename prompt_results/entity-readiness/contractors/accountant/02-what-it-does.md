# Stage 2 — What it actually does versus what it only records

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 2.1 | A request persists one consultation record and one balanced fee posting (professional_fees debit / cash credit) | source-verified | `consultation.ts#requestConsultation` (507–547); `ledger.ts#postLedgerEntry` (150–266) |
| 2.2 | Night resolution writes a `cash_flow_projection` deliverable with `basisYearIndex`, `basisDay`, `documentKey` and `quality` for accountant+finance | source-verified | `consultation.ts#advanceConsultationNight` (644–661) |
| 2.3 | When quality ≥ 0.5 it also writes `tax_election` and `tax_return_filing` deliverables and appends all their keys to `programsState.applications` | source-verified | `#advanceConsultationNight` (662–686, 719–748) |
| 2.4 | The projection key is consumed by the lender package gate through `resolveProjectionArtifact` | source-verified | `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` (621–667); `consultation.ts#resolveProjectionArtifact` (1711–1732) |
| 2.5 | The projection deliverable carries no cash-flow figures — only a key, basis date and quality | source-verified | `ConsultationDeliverable` (205–211); `buildCashFlowReport` result is used only for `netCents`/`postingCount` in the suggestion and grounding (646–654, 687–692) |
| 2.6 | The `tax_election` key is authoritative to `recordedTaxElectionAssetClass` and blocks `set_tax_election` for the year | source-verified | `tax.ts#recordedTaxElectionAssetClass` (168–180), `#applyTaxElection` (336–344) |
| 2.7 | The `tax_filed` key is authoritative to the extension memo, the Night underpayment penalty and the `file_tax_return` already-filed lock | source-verified | `tax.ts#postYearEndTaxExtension` (714–744), `#postUnderpaymentPenalty` (816–894); `registry/finance-tax.ts#file_tax_return` (181–194) |
| 2.8 | No second settlement path pays the tax due from the accountant marker; `finance.taxLastFiled` is never set by it | source-verified | only `registry/finance-tax.ts#file_tax_return` writes `taxLastFiled` (332–337); `advanceConsultationNight` does not |
| 2.9 | Within a 365-day run every accepted request has an arrival in the same year and is resolved by a Night pass | source-verified | `requestConsultation` horizon check (478–494); `addInfoDays` (320–329); `finance-system.ts` line 184 |
| 2.10 | On shorter session spans (1/7/30/90 days) an accepted request can outlive the run with the fee charged and no reply | source-verified | `SESSION_SPAN_DAYS = [1,7,30,90,365]` (`job-limits.ts` line 14); the horizon check only rejects a year crossing, not a run-horizon crossing |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request` (stage 1 schema) → `requestConsultation`; the resolved artifacts are read back through `action=status` (registry 211–278), which returns `deliverable`, `taxDeliverables`, `secondOpinion`, `expiresYearIndex/Day` and confidence/suggestion.
- **Registration and availability predicate.** Same single `observe`/`M/A/E` registration; Night resolution is not a tool.
- **Handler.** `registry/consultation.ts` request branch (174–210); status branch (211–278).
- **Engine mutation.** `requestConsultation` (367–586); `advanceConsultationNight` (593–788). For the accountant the only record mutations are the consultation record and `programsState.applications`; no crop/livestock/machine/work-order mutation.
- **Scheduler/Night caller.** `finance-system.ts#createFinanceSystem` line 184, after `settlementSweepsNight` and before `covenantsNight`.
- **Persisted state and invariants.** `ConsultationRecord` (214–261) + `applications` strings; `assertConsultationState` validates only the `deliverable` field (kind cash_flow_projection, lender_doc prefix, quality range) and does not validate `taxDeliverables` (see ACC-L7).
- **Observation/alert.** Pending/ready cards via `consultationAlerts`; no artifact id or tax-deliverable key is surfaced (see ACC-L5).
- **Ledger/NAV settlement.** Fee only (stage 10); the projection itself posts nothing.
- **Exact source symbols.** `ConsultationDeliverable`, `ConsultationRecord`, `requestConsultation`, `advanceConsultationNight`, `resolveProjectionArtifact`, `verifiedProjectionDocumentKeys`, `recordedTaxElectionAssetClass`, `postUnderpaymentPenalty`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Effective: partial.** The projection is really consumed by the lender gate, but it is an opaque token and its freshness is unchecked (ACC-H2, ACC-M5). The tax deliverables are consumed by authoritative tax paths in ways that block real settlement and can charge penalties (ACC-H1, ACC-H3).
- **Settled: partial.** The fee settles; the "filing" does not settle the tax it claims to file.

## Findings

- [ACC-H1](findings-and-fixes.md#acc-h1), [ACC-H2](findings-and-fixes.md#acc-h2), [ACC-H3](findings-and-fixes.md#acc-h3), [ACC-M5](findings-and-fixes.md#acc-m5), [ACC-L7](findings-and-fixes.md#acc-l7).
- Horizon caveat (not ranked): a short session span can charge the fee with no reply; the benchmark horizon audited here is 365 days, where the arrival check keeps the reply in-year.
