# 07 Profit

Question: reconcile avoided penalties, audit credits, rework, filing fees,
cash, liabilities and NAV across a complete-record season and a deliberate-gap
season — and separate recordkeeping support from persona economics.

All figures are **source-derived**; none was runtime-probed. They are
implications of the current constants, not a claim that any seed reaches them.

## Priced recordkeeping constants (source-verified)

| Item | Value | Source |
|---|---|---|
| Acreage report penalty | 2,500c/day, cap 75,000c | `COMPLIANCE_FILING_REQUIREMENTS` |
| Application-records penalty | 5,000c/day, cap 100,000c | same |
| Movement-records penalty | 7,500c/day, cap 150,000c | same |
| Property-tax installment penalties | 1,000c/day, cap 25,000c each | same (owned by property-tax Night path) |
| Insurance sales closing / prevented planting / lease notice | 0c daily penalty (standing only) | same |
| Application-records audit finding (day 330) | 30 × 5,000c = 150,000c, capped 100,000c | `auditComplianceFilings` |
| MMP annual-update late penalty | 10% of provisional fee, cap 45,000c | `sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS` |
| Construction-review overdue (≥1,000 AU, once) | 25,000c | `CONSTRUCTION_REVIEW_PENALTY_CENTS` |
| Missing-record re-file cost | 3,000c for 1 finding; cap 5,000c for ≥2 | `missingRecordCostCents`, `priceMissingRecord` |
| Clean-audit credit | 5,000c once | `CLEAN_AUDIT_CREDIT_CENTS` |
| `file_log_entry` cash cost | 0 (also 0 owner-hours booked) | `fileOperationsLog` |
| NMP synthetic filing fee | declared `SYNTHETIC_NMP_FILING_FEE_CENTS` but **no ledger posting** | `fileNutrientManagementPlan` |
| MMP filing fee | initial = `MMP_INITIAL_FILING_FEE_CENTS` + construction permit quote; annual = `status.annualFeeDueCents`; posted to `professional_fees`/`cash` | `fileManureManagementPlan` |
| Program-document closure | 0 cash | `close_program_documents` |

## Complete-record season (frame)

Assumptions (source-derived, not probed): all compliance filings made by their
due days; every completed recordable order has a bound log row (the scheduler
does this automatically); a verification pass on a clean season; one MMP
initial filing if applicable.

| Line | Amount |
|---|---|
| Compliance filing penalties | 0 |
| Application-records audit finding | 0 |
| MMP late / construction-review penalties | 0 |
| Missing-record re-file | 0 |
| Pumping `cleanAuditCreditCents` into cash | **0 in practice — gate unreachable (F-38-1)** |
| `file_log_entry` cost for the agent | 0 |
| Net recordkeeping result | 0, with the 5,000c credit structurally unavailable |

## Deliberate-gap season (frame)

Worst case if the agent never files any compliance report and never records
work:

| Line | Amount |
|---|---|
| Acreage report cap | −75,000c |
| Application records cap | −100,000c |
| Movement records (only if an `applied:` marker exists) | up to −150,000c |
| Property-tax installments (separate path) | up to −50,000c |
| Application-records annual audit mismatch (if a snapshot existed and drifted) | up to −100,000c |
| MMP annual update + construction review | up to −70,000c |
| Re-file cost on missed records at verification | −3,000c to −5,000c per finding |
| Regulator standing hits | −2 to −3 per first miss; −12 on severe |
| **Avoidable exposure** | **≈ 175,000c without the movement path, up to 325,000c with it** |

NAV effect: fines are `fines` debit / `cash` credit; the clean-audit credit
would be `cash`/`other_income`. Neither posts any receivable or liability
bucket, so NAV follows cash one-for-one.

## Persona economics

- The complete-record strategy does avoid up to ~325,000c of statutory
  penalties, but those same filings are mandatory for every farming persona;
  the recordkeeping strategy does not create a differential advantage.
- Because the engine auto-files every scheduler-completed recordable order
  (`recordCompletedWorkOrder`, `scheduler/index.ts`), the logbook sub-strategy
  produces zero coverage and zero cash delta.
- The only reward that would privilege an audit-clean operator (the 5,000c
  clean-audit credit, and the `auditReadiness` score signal) cannot trigger
  while `chainAuditReport.traceable` requires every duty of all five chains
  (F-38-1).
- Net: **technical support is present for mandatory filings; the distinctive
  records/audit edge is economically neutral or negative** (the credits are
  unreachable, the effort is automated).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Avoided penalty arithmetic | `COMPLIANCE_FILING_REQUIREMENTS`, `compliancePenaltyCents` | source-verified |
| Once-only posting | `sweepComplianceFilings` cumulative marker, `compliance_penalized:*`, `compliance_audited:*` | source-verified |
| Audit credit posting | `recordVerificationOutcome` ledger entry | source-verified |
| Audit credit reachable | **no** (F-38-1) | source-verified |
| Rework price | `missingRecordCostCents`, `priceMissingRecord` | source-verified |
| Filing fees | `fileManureManagementPlan` ledger; NMP fee declaration without posting | source-verified |
| Logbook cost | `fileOperationsLog` (no ledger, no owner-hours) | source-verified |
| Cash / NAV settlement | `postLedgerEntry`; `environmentalQualityBreakdown` traceability bucket (settled → 0) | source-verified |
| Fixed-seed 365-day outcome | not re-probed; no profitability claim | — |

## Stage verdict

**Recordkeeping is not economically binding for this persona.** Mandatory
compliance filings matter, but the distinctive evidence-first edge (filing
every action, closing coverage gaps, clean-audit credit) yields no marginal
return.

---

**Post-remediation (2026-12-31):** The clean-audit credit is now reachable for an evidence-first farm and settles exactly once; manual logbook filing is required for a verification pass (F-38-7). No fixed-seed season was probed.
