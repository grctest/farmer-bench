# Stage 6 — Employment

Gate verdict: **Partially functional** (source-verified). Filings, penalties,
payroll, premium, and claims are live and once-only; partial-payroll premium
pricing has a coverage-share defect.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `file_labour_compliance filingId` | compliance (order ~96), M/A/E | `fileLabourFiling` | filing record, late penalty | — | labourCompliance.filings (≤30) | liability fields | fines debit / cash credit | compliance.ts:850-869; engine/labour-compliance.ts:247 | source-verified | Pass |
| Night follow-up/obligations | — | `advanceLabourComplianceNight` | once/yr follow-up + unfiled obligation | `runNightDomainPasses` (labor-system) | obligations, penalizedYears, applications markers | LABOUR_FILING_OVERDUE + enablingTool | fines/cash once per year | labour-compliance.ts:355; labor-system.ts:853 | source-verified | Pass |
| `pay_payroll amountCents?` | labor-payroll order 49.9, M/A/E | inline | wagesPayable -= amount | deadline aging at Night | labour.* payroll fields | premiumCents, coveredHands | labor debit wages; insurance debit premium | tools/registry/labor-payroll.ts:15-185 | source-verified | Partial |
| Workers comp claims | — | Night injury hook | claim posted insurance/cash | labor-system Night snapshot | labourManagement quote fields | WORKER_COMP_CLAIM notice | insurance debit / cash credit (farm share) | labor-system.ts:1276-1323; engine/labour-management.ts:792-840 | source-verified | Pass |

## Trace

- **Filings:** `LABOUR_FILING_REQUIREMENTS` (labour-compliance.ts:51–73):
  minimum_wage_report due 60 (1,500/day, cap 45,000), guest_worker_plan due
  120 (2,000/day, 50,000), pesticide_applicator_filing due 90 (2,000/day,
  60,000). `fileLabourFiling` prices lateness via `compliancePenaltyCents`,
  subtracts any Night obligation already charged (`priorChargedCents`,
  282–298) so double-charging is structurally prevented; duplicate same-year
  filing → `ALREADY_FILED` (273–280); cap 30 (270). Record id
  `LABOURFILING-Y-filingId` unique per year+filing ✓.
- **Night:** `advanceLabourComplianceNight` runs inside
  `runNightDomainPasses` (labor-system.ts:853), which itself runs on both
  hired and owner-only Night paths (932, 1425) — live caller verified.
  Late-filed records get only the uncovered remainder of the 2-day follow-up
  (379–389); never-filed obligations charge once per year guarded by both
  obligations list and `labour_filing_unfiled:` application marker
  (401–411). **Once-only pass.** Note the early return at 357: if
  `labourCompliance` seam is entirely absent, Night does nothing — unfiled
  penalties only start after the agent's first filing or PPE purchase
  creates the seam. A never-engaging farm owes nothing: favourable to the
  agent, worth disclosing (Medium observability: `get_labour_compliance_status`
  previews liability regardless, compliance.ts:916–927 — mitigated).
- **Payroll deadline:** Night aging in labor-system.ts:1324–1345
  (`PAYROLL_DEADLINE_DAYS` from labour-management) sets
  `payrollOverdueDays`; the compounded penalty is *quoted* in
  labourManagement (1366–1388) and described as posted by finance
  (comment 1367–1369) — the posting authority (finance-night) was not traced
  in this audit; within labor-system, no penalty ledger line is posted.
  `PAYROLL_NOW` notice names `pay_payroll` (1353–1359) ✓.
- **pay_payroll defects (source-verified):**
  1. Premium base uses *currently employed* hands' settled pay
     (labor-payroll.ts:64–93). Wages earned by a worker who resigned/was
     fired before payday are excluded from `coveredPayCents`, so
     `coveredShare` and the premium shrink; partial payments re-price the
     premium on each call's amount × current share (anyone can split one
     bill into many small pays to keep rounding/premium minimal — premium
     rate rounds ast amount, effect ≤ a few cents per split; main hole is
     the resigned-worker exclusion).
  2. Cash is updated as `state.finance.cashCents - totalCents` (167) rather
     than `accountBalanceCents(ledger,'cash')` used by neighbouring handlers
     (e.g. buyPPE:526). Equivalent *iff* cash==ledger balance invariant held
     on entry; if any earlier handler diverged, this perpetuates it. Low.
  3. Partial pay preserves dueDay/overdueDays (145–155) ✓ and zeroing clears
     overdueDays (162) ✓; amount bounds safe-integer (40–50) ✓.
  4. Stage 2 defect interaction: this handler preserves payroll fields, but
     `train_worker` (plain) drops them — deadline state can reset mid-bill.
- **Comp:** premium `workersCompPremiumCents` = round(payroll × rate)
  (labour-management.ts:792–797, rate constant not re-read); claim =
  medical[severity] + wage replacement (804–823); farm cost = deductible if
  covered else full (831–840). Night posts only the farm share
  insurance/cash (labor-system.ts:1291–1307) with notice (1315–1318);
  `covered` defaults true from seam (1148), settable at hire
  (labor.ts:588–601) or via `set_workers_comp` (labor-payroll.ts:189–243).
  Choosing uncovered at hire is a free option to dodge premiums while
  self-insuring — priced consistently (full claim later), pass.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ (notices +
previews name enabling tools) · Settled ✓ once-only (filings/obligations) /
partial (payroll premium base) · Repeatable ✓.
