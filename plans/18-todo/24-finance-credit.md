# 24 — Finance, Credit, Lender, Tax, Insurance, Compliance (remaining wiring)

Merged best-concept items: M7-09 remainder, M7-11/M9-01 remainder, M7-13 remainder, M7-14 remainder, M7-15 remainder,
M7-16 remainder, M7-24 remainder, M7-27 remainder, M7-28 remainder, M7-34 remainder, M7-38 remainder, M9-15 (done — guard),
M8-09? no (26). Lane: coding. Rate/fee calibration itself lives in [10](10-external-review-queue.md).

## Owned files (exclusive)

`engine/finance-system.ts` (**Night orchestration — exclusive owner; no other chunk touches it**),
`engine/finance.ts`, `engine/credit.ts`, `engine/lender.ts`, `engine/leases*.ts`, `engine/insurance*.ts`,
`engine/tax.ts`, `engine/property-tax.ts`, `engine/compliance.ts`, `engine/coop*.ts`, `engine/programs.ts`,
`engine/fsa.ts`, `engine/scoring.ts`, `tools/registry/finance.ts`, `tools/registry/insurance.ts`,
`tools/registry/leases.ts`, `season/*`.
Tests owned: `*finance*`, `*credit*`, `*lender*`, `*lease*`, `*insurance*`, `*coop*`, `*tax*`, `*compliance*`,
`*standing*`, `*reputation*`, `*terminal*`, `*scoring-validity*`, `*season*`, `*nav*`, `*bankrupt*`, `*insolven*`.

## Already wired (do not re-do)

Micro-loans + Night accrual, overdraft distress fee + rating event, covenant check + waiver fee + spread step-up + cure
deadline, lien guard in owned sell paths, Day-275 line freeze, prevented-planting + premium split + appeal, tax
depreciation/expensing + Night underpayment penalty, non-crop registry + premium + claim + lapse, co-op capital/departure/
failure, crop-share settle + renewal + auto-renew + landlord standing, FSA day-215 PLC/ARC posting, terminal payout +
window gate, compliance sweeps + filing types, force-majeure extension/waiver. Deleted as dead: `yearEndTaxSettlement`.

## Tasks

### A. Government product ledgers (M7-24 remainder)
Direct/guaranteed/ownership, storage-facility, dealer, supplier credit: map each product to `issueTermLoan` + Night
accrual rate per product (today all non-line borrowing collapses to generic termLoans or nothing). Processing lags +
`credit-denial prerequisite` path per product. Size M.

### B. Lender standing + guarantee pricing (M7-27 remainder)
Derive a lender counterparty band (covenants + package + rating) for `get_lender_status`; guarantee/co-signer pricing;
returned-payment/supplier-hold effects. Size M.

### C. MMP + tax depth (M7-16/M5-19 edge)
MMP deadline/penalty/construction-review enforcement (dates exist unconfigured); depreciation schedules + form-generation
readouts (postings exist); income-tax + estimated-payment + year-end settlement completion. Size M.

### D. Pledge writer (lien guard is armed but never fires)
Nothing pledges collateral today (`lienSaleGuard` + `SALE_REQUIRES_LIEN_RELEASE` wired, zero pledgers). Add the pledge
path (borrowing-base advance posts a pledge on grain/equipment) + extend the guard to equipment/livestock sale tools
(machinery-auction tool lives in 25 — file the exact hunk as "needs from 25", do not edit it). No lock mechanism:
ledger memo only (inventing a lock is out of scope). Size M.

### E. ARC benchmark writer + FSA depth (M7-17 remainder)
`postFsaArcPlc` reads an ARC benchmark seam with no writer tool — add the base-history writer + catalog-sourced rates
per crop (rates themselves are Lane A). Size S–M.

### F. Filing-tool inspection wiring (M7-10 remainder)
Audits + counterparty-score integration for the compliance schedule (sweeper posts penalties; audits of filings + score
effects missing). Size M.

### G. Programme engine depth + liability-rider issuance (from chunk 25 — engine side; tools/catalogue stay 25-C)
`programs.ts` engine mechanics: catalogue docs per FSA/extended programme, ranking/tie-breaks, standing integration,
per-programme handlers; CRP planting/insurance/rent interaction effects. Liability-rider issuance + pricing to back
`pollutionLiabilityCents` caps (25 prices the rider's effects; the issuance lives here). No double-post with 25's
handlers — engine computes, tools present. Size M.

### H. Buyer-default + custom-offer producer seams (recorded open — no producers today)
`buyerDefaultKey`, lender-docs, custom-offer/licence seams are test/agent-driven with no producer tools. Either add
minimal producer paths or record wont-wire with rationale; do not leave implied coverage. Size S.

## Duplicate log (decided — do not reopen)
- `covenantBreached` (readout) vs `covenantResults` (Night check): complementary, both live.
- `splitLeaseRent` delegates to `leaseInstallments`; `leaseRenews` aliases unified; crop-share settle wrappers unified.
- `fsaPaymentCents` (legacy readout) vs PLC/ARC path (posting): readout stays, no double-post.
- `filingPenaltyCents` = `compliancePenaltyCents` alias: keep.
- `insurancePremium` vs `createInsurancePolicy` math: policy path canonical for new tools.
- Patronage 4-pack: Night uses `patronageSplitCents`; others stay read-only.
- Force-majeure triple: `forceMajeureGranted` wired; other two stay read-only (commented).
- `property-tax.ts:18` is the canonical liability (noted vs tax.ts helper).

## Acceptance
Owned tests green; `tests/golden` green; every posting balances (ledger invariant suites); `bunx tsc --noEmit` clean.
