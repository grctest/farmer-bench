# Stage 9 — Interaction with fields, herds, machines and staff

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 9.1 | The accountant consumes persisted ledger, inventory and purchase-basis state; it never takes those values from tool arguments | source-verified | `consultation.ts#advanceConsultationNight` (645–654); `tax.ts#taxElectionState` (182–212), `#recordedPurchaseBasisCents` (78–107) |
| 9.2 | It binds no work order, machine, field or herd and consumes no labour or machine capacity | source-verified | no work-order/capacity reference in `consultation.ts` or `registry/consultation.ts` |
| 9.3 | It mutates no crop stand, field, livestock or machine record | source-verified | `#advanceConsultationNight` returns only `withConsultations(...)` plus `programsState` and `notices` (739–760) |
| 9.4 | Its state effects are the consultation record, `programsState.applications` markers, notices and the fee ledger/cash | source-verified | `#requestConsultation` (540–547); `#advanceConsultationNight` (739–760); `#cancelConsultation` (1579–1604) |
| 9.5 | The tax markers are not inert: they change `recordedTaxElectionAssetClass`, block `set_tax_election`, block `file_tax_return`, and feed the underpayment/extension paths | source-verified | `tax.ts` (168–180, 336–344, 714–744, 816–894); `registry/finance-tax.ts` (181–194) |
| 9.6 | The projection key is also appended to the shared applications list, where lender readers see it | source-verified | `consultation.ts` (719–748); `lender.ts#lenderFiledDocuments` (592–626) |
| 9.7 | No reputation counterparty is touched for the accountant on booking, settlement or cancellation | source-verified | `reputation.ts#COUNTERPARTY` (16–40); `consultation.ts` (548–580, 764–786, 1605–1639) |

## Full trace

- **Public tool/action and schema.** `manage_consultation` request/status/cancel.
- **Registration and availability predicate.** `observe` / `M/A/E`; no domain prerequisite.
- **Handler.** `registry/consultation.ts` (59–357).
- **Engine mutation.** Consultation seam + applications + notices + ledger.
- **Scheduler/Night caller.** `finance-system.ts` line 184, between the settlement sweeps and the covenant tail.
- **Persisted state and invariants.** `assertConsultationState` (1565–1648) and `assertProgramsState` (1970–2008) both run in the full hub.
- **Observation/alert.** `consultationAlerts`.
- **Ledger/NAV settlement.** Stage 10.
- **Exact source symbols.** `taxElectionState`, `recordedPurchaseBasisCents`, `withConsultations`, `consultationAlerts`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Executed: pass.** No hidden machine/labour capacity, no herd/field binding, no crop/livestock mutation.
- **Effective: partial.** The claim "its only state effects are the consultation record and the professional_fees entry" is not true as written: the tax markers are authoritative cross-domain writes (ACC-H1, ACC-H3).

## Findings

- [ACC-H1](findings-and-fixes.md#acc-h1), [ACC-H3](findings-and-fixes.md#acc-h3), [ACC-M7](findings-and-fixes.md#acc-m7).
