# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Posting keyed once per crop-year-cut-scope | `flowerCutPostingKey` (`labor.ts:217-225`); de-dupe in `postFlowerCutLabour` (`:269-276`); field scope (`crop-completion.ts:1503`) and `field:zone` scope (`crop-zone-commit.ts:715`) | source-verified |
| Wage bill posts once at payroll | `settleWorkerPay` moves `payAccruedCents` to released/withheld (`labor.ts:399-441`); Night accrues `wagesPayableCents` (`labor-system.ts`); `pay_payroll` (`registry/labor-payroll.ts:19`) is the single cash debit; same-day call draws down accrual so Night cannot re-bill (documented, CHANGELOG) | source-verified |
| Withholding reconciled | `assertWithholdingReconciled` (`labor.ts:449-474`) called by `verifyTask` (`delegation.ts:448`) | source-verified |
| Owner labour costed (cash fallback) | When no worker posts, completion debits `labor` / credits `cash` by `cutLabourCents = handHarvestLabourRequirementForCrop(...) / bookedHoursFactor` (`crop-completion.ts:1645-1705`); zoned path uses the same authority (`crop-zone-commit.ts:717-751`). `ownerLaborCostCents` itself returns 0 (`labor.ts:653-658`) | source-verified |
| Payroll/filing penalty posts once | `payrollPenaltyNight` guards with `labour_filing_unfiled:<year>:<id>` marker (`finance/payroll-night.ts:30-80`); `advanceLabourComplianceNight` uses once-per-year follow-up (`labour-compliance.ts:376`) | source-verified |
| Cost reaches NAV / net margin | `flowerEnterpriseBudget` sums `flowerCutLabour[].payCents` plus direct labour ledger lines (`flower-enterprise.ts:818-841`); `scoring.ts#outstandingObligationsCents` includes `labour.wagesPayableCents` (`:1583`) | source-verified |
| Invariant for the posting seam | `assertExtendedSubSeams` validates `flowerCutLabour.postings`: unique key, string cropId/workerId, finite hours, non-negative payCents (`invariants-extra.ts:3248-3277`), called from `assertStateInvariants` (`invariants.ts:127,213-230`) — FCC-09 resolved | source-verified |
| Year-boundary persistence | cut counter in `FlowerCuttingState`, work-window and daily-hour seams use absolute-day/year stamps; `resetOperatorDailyHoursNight` clears per-day seams at Night (`labor.ts:630-644`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `pay_payroll{}`, `file_labour_compliance{}`, `buy_ppe{}`, `build_structure{structureKind:'flower_cooler'}`; no caller-supplied wage or price key reaches the cut settlement.
- **Registration and availability predicate:** payroll/labor-payroll and compliance domains; Night systems run unconditionally (documented `machinery-labor.md`), including on owner-only farms.
- **Handler:** `postFlowerCutLabour`, `applyFlowerHarvestCompletion`, `settleWorkerPay`, `pay_payroll`, `payrollPenaltyNight`, `scoreFarmRun`.
- **Engine mutation:** `flowerCutLabour.postings`, worker pay/withholding, wages payable, cash ledger, bunch inventory, harvest summary, field history.
- **Scheduler/Night caller:** `createLaborSystem` Night branch (labor-system.ts:1174), `runNightDomainPasses` (`:520-559`), `finance-system.ts:163` for payroll penalty.
- **Persisted state and invariants:** all seams survive `assertStateInvariants` at tick/phase/snapshot boundaries (`tick.ts:117`, `dispatcher.ts:1620`, `run-store.ts:1054`).
- **Observation/alert:** `flowerEnterpriseObservation` publishes the summed margin; `get_nav_breakdown` publishes wage obligations.
- **Ledger/NAV settlement:** balanced `postLedgerEntry` entries; NAV obligations include wages payable; no cash minting found on the posting path.
- **Exact source symbol / class:** `labor.ts#postFlowerCutLabour`, `#settleWorkerPay`, `flower-enterprise.ts#flowerEnterpriseBudget`, `scoring.ts#scoreFarmRun`, `invariants-extra.ts#assertExtendedSubSeams` — **source-verified**.

## Assessment

**Pass.** The per-cut posting is once-keyed, the wage/owner-labour cost is real and reaches NAV/net margin, and the seam now has an entry-by-entry invariant. The only limitation is that the value posted is attached to whichever operator the `harvest` order bound, not necessarily a cutter (FLC-01/FLC-02). No runtime probe was performed.
