# Stage 6 — Payroll and compliance

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **fully functional** as a standalone labour-finance loop. Accrual, two-phase
payroll, late penalties, comp premiums, comp claims, filing deadlines and PPE purchase all
post to the ledger once and surface deadlines. One helper is tautological (SL-17) and no
flower-labor NAV line exists (SL-08).

## Evidence matrix

| Element | Symbol / caller | Behaviour | Evidence |
|---|---|---|---|
| `pay_payroll` | `src/farmbench/tools/registry/labor-payroll.ts` (49.9, `M/A/E`) | debits `labor`/cash for `amountCents ≤ wagesPayableCents`; adds a `workersCompPremiumCents` `insurance`/cash line; draws down `payAccruedCents`; resets `payrollOverdueDays`/`payrollPenaltyAssessedCents` when the bill clears; `INSUFFICIENT_FUNDS` before any posting; `unionRepLabourBlock` can refuse | source-verified |
| Accrual | `src/farmbench/engine/labor-system.ts` (Night) + `labor.ts#updateWorkerDay` / `#settleWorkerPay` | Night moves settled pay into `labour.wagesPayableCents`; `payrollDueDay` stamped on first Night with a payable; `payrollOverdueDays = daysBetween − PAYROLL_DEADLINE_DAYS` | source-verified |
| Late penalty | `labour-management.ts#payrollPenaltyCents` (compounds `(1.02)^days − 1`) quoted in `labor-system.ts:1139`; **posted** in `src/farmbench/engine/finance/payroll-night.ts:96-140` | incremental `fines`/`cash` posting, `payrollPenaltyAssessedCents` high-water mark, `PAYROLL_LATE_PENALTY` notice, clamped when a payment shrinks the bill | source-verified |
| Comp premium | `#workersCompPremiumCents` (6%) | quoted on the payroll run; the tool posts it, the Night quote is readout only | source-verified |
| Comp claims | `#workersCompClaimCents` + `#workersCompFarmCostCents` in `labor-system.ts:1058-1090` | covered claim = `min(5000, claim)` (deductible), uncovered = full schedule; `insurance`/`cash` posting; `WORKER_COMP_CLAIM` notice | source-verified |
| `set_workers_comp` | `labor-payroll.ts` (49.95, `M/A/E`) | boolean flag on the worker seam; default covered; `CONTRACTOR` refused | source-verified |
| `file_labour_compliance` | `src/farmbench/tools/registry/compliance.ts:941` → `labour-compliance.ts#fileLabourFiling` | three deadlines (day 60 minimum-wage 1,500c/day cap 45,000; day 120 guest-worker 2,000/day cap 50,000; day 90 pesticide record 2,000/day cap 60,000); prices lateness at filing; `ALREADY_FILED` once per year | source-verified |
| Night compliance | `labour-compliance.ts#advanceLabourComplianceNight` called `labor-system.ts:588` | charges a bounded follow-up and once-per-year unfiled obligations; `LABOUR_FILING_OVERDUE` notice naming `file_labour_compliance`; marker in `programsState.applications` | source-verified |
| Deadlines | `observe-alerts.ts#namedDeadlines` | `labour_filing:<id>:<year>` rows name `file_labour_compliance`; `payroll:<year>` names `pay_payroll`; safety-inspection deadline when due | source-verified |
| `payrollDepositCents` | `labour-management.ts:90` | only read as `payrollDepositCents(wagesPayable, 1)` in `labor-system.ts` (`labourManagement` telemetry) — always equals `wagesPayable`; no deposit share exists (**SL-17**, Low) | source-verified |

## Flower-cut labour in the ledger

- Worker path: `postFlowerCutLabour` accrues `hours × hourlyWageCents` to the worker's
  `payAccruedCents` (plus overtime above the shift) and records a `FlowerCutLabourPosting`
  (`key = cropId:yearIndex:cut[:scope]`, `hours`, `payCents`, `workerId`). It does **not** post
  a ledger line at cut time; the cost lands in `wagesPayableCents` at Night and is paid via
  `pay_payroll`.
- Owner fallback (no operator, employed crew, cut gloves): posts a `labor`/cash line of
  `cutLabourCents` sized by `handHarvestLabourRequirementForCrop` and
  `flowerCutHoursValueFactor`.
- `flowerEnterpriseBudget` reads both the postings and the direct `labor` ledger lines and
  carries their keys/ids as provenance.
- Idempotency: the posting key includes crop/year/cut/scope, so a replay of the same cut is a
  no-op; a second zone books its own key. The ledger postings are keyed by the order id in the
  fallback branch.

## Verdict

- Exposed/Reachable/Executed: pass — payroll and filings post once, fail closed on funds, and
  emit deadlines.
- Effective: pass — cash, payable and penalties move; comp premium and claims are separate
  ledger lines.
- Observable: pass — `get_labour_compliance_status` + `namedDeadlines` name the enabling tools.
- One tautological helper (SL-17); no flower NAV bucket (SL-08).
- Runtime: **not re-probed**.
