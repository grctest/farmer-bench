# Stage 7 - Profit and repeatability

Can a fixed-seed 365-day year be reconciled through fees, records, registry costs,
premiums, credits, program payments, clawbacks and sale revenue - and repeated?

**Stage verdict: partially functional.** Technical support is functional; economic
viability is **not established**.

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Cash in - sale revenue | certified premium is part of the sale price in six outlets (`resolveCertificationSale` callers) | source-verified | pass |
| Cash in - ecosystem | `settle_ecosystem_credits` posts `cash` debit / `other_income` credit once (`advanced-systems.ts:2134`); Night auto-settle writes the same posting and settlement dates (`ecosystem-markets.ts:700-735`) | source-verified | pass |
| Cash in - programs | `postFsaArcPlc` at Night (`lending-night.ts:132`); CRP rental (`finance-system.ts:189`) | source-verified | pass |
| Cash out - certification | fee posts `marketing` debit / `cash` credit (`certification.ts:200`) | source-verified | pass |
| Cash out - audits | fraud fine posts `fines` debit with cash and `accounts_payable` remainder (`settleCertificationFraudFines`) | source-verified | pass |
| Cash out - records | record work has no separate cash posting; missing-record rework is priced in the verification tool (`scheduler-verification.ts:31`) | source-verified | pass |
| Cash out - registry/program | enrollment/registry fees and program costs post before mutation (`ecosystem-markets.ts`, `programs.ts`) | source-verified | pass |
| Clawback | pending clawback is derived and published (`ecosystemPendingClawbackCents`); a cancelled enrollment is reversed by the market path | source-verified | pass |
| Inventory/NAV | ecosystem NAV counts only verified unsettled records (`ecosystemNavCents`); crop inventory, structures, land and debt flow through `scoreFarmRun` | source-verified | pass |
| Invariants | `assertOperationsLogState`, `assertAdvancedSystemsState`, certification invariants | source-verified | pass |
| Repeat cycle | a second filing year and a second credit record reset per year (`lastVerificationYearIndex`, year-keyed audit markers, contract-year records) | source-verified | pass |
| Terminal state | unpaid obligations can escalate through the finance Night gates (payment failure/insolvency counters in `lending-night.ts#covenantsNight`) | source-verified | pass |
| Economical - margin | no certification/ecosystem enterprise margin view exists; the agent reconciles accounts by hand | source-verified | **gap (F09-01 economic)** |
| Economical - fixed seed | no fixed-seed certified + ecosystem 365-day run exists or was executed | not established | not verified |

## Trace

- Public tools: `apply_certification`, `log_certification_record`,
  `enroll_ecosystem_market(_season)`, `verify_ecosystem_credits`,
  `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, `apply_grant`,
  `file_acreage_report`, `close_program_documents`, `sell_spot`/`sell_direct`.
- Engine: `resolveCertificationSale`, `auditCertificationsNight`,
  `ecosystemCreditPaymentCents`, `ecosystemNavCents`, `postFsaArcPlc`,
  `crpRentalNight`, `scoreFarmRun`.
- Scheduler/Night: `settlementSweepsNight`, `crpRentalNight`, finance-system
  settlement.
- Persisted state: certifications, records, ecosystem records, programs funds,
  ledger, inventory.
- Ledger/NAV: as tabled above.

## Economic result

- **Technical support:** the compliance/credit loop is reachable, auditable and
  settles once; the in-season organic premium is not reachable (F09-01).
- **Economic viability:** **not established.** In a 365-day run only the 9%
  transitional premium is reachable, while organic fees and multi-year records yield
  no in-run premium; ecosystem and program payments exist but no fixed-seed run
  reconciles their return against fees, and no margin view exists. One seed or a
  reference run would not establish it.
