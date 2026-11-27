# Filings and payroll (violation class 4)

Design: `lat.md/compliance-trade.md#Compliance filings` says "missed filings ... block sales" and that `sweepComplianceFilings` "applies penalties nightly"; `lat.md/compliance-trade.md#Employment compliance and PPE` says `fileLabourFiling` "prices lateness immediately" and `advanceLabourComplianceNight` "charges a bounded once-per-year follow-up on late records". `lat.md/finance-night.md#Insurance and payroll` says payroll penalties accrue for late pay.

## Source trace

- `src/farmbench/engine/compliance.ts:223` `sweepComplianceFilings`. Its doc (`:216-222`) states explicitly: "**Unfiled requirements are never penalized here.**" Code: `:229` returns immediately when `applications.length === 0`; `:240-241` `if (filedDay === null) continue;`. Only files with `filed:` markers and `penaltyCents > 0` are posted (`:266-343`).
- `src/farmbench/engine/compliance.ts:366` `FILING_AUDIT_DAY = 330`, `:375` `auditComplianceFilings` — re-verifies a submitted nitrogen snapshot and is a no-op when no snapshot was submitted (`:373`).
- `src/farmbench/engine/labour-compliance.ts:38` `LABOUR_FILING_REQUIREMENTS` (due days 60 and 120); `:126` `fileLabourFiling` charges lateness at filing time; `:214` `advanceLabourComplianceNight` — `:216` `if (compliance === undefined) return state;` and `:225` `record.filedDay <= dueDay` skip, so a never-filed obligation is invisible.
- Night wiring: `src/farmbench/engine/finance/lending-night.ts:83-89` calls the compliance sweeps; `src/farmbench/engine/labor-system.ts:554,597` calls `advanceLabourComplianceNight`.
- `src/farmbench/engine/finance/payroll-night.ts:15` `payrollPenaltyNight` — only posts when `wagesPayableCents > 0 && payrollOverdueDays > 0` (`:26-29`), so an owner-only farm with no wage bill cannot incur a payroll late penalty.
- `src/farmbench/engine/finance/night-context.ts:15` `DEFAULT_INSPECTION_PROBABILITY = 0.1`; `compliance-night.ts:18` `inspectionLotteryNight` fines `recordViolation` entries with 10% probability per night.

## Runtime evidence (seed 1)

Probe `probe4-filings-waste.ts` (130 days with **no** filings of any kind):

```
DAY=131 FINES_TOTAL=0 CASH=7944890
COMPLIANCE_APPS=[]
PENALTY_NOTICES=[]
```

No filing penalty, no compliance notice, no penalty marker — for a farmer who simply never filed. (Cash fell only to ordinary household/upkeep draw.) Prior attempts to aggregate fines used the wrong ledger shape; re-checking with the correct `ledger.postings[].entries[].accountId === 'fines'` shape and cash deltas confirmed the point.

Filing **late** is different, and is penalised. Probe `ledger-inspect.ts` (day 71):

```
file_labour_compliance {filingId:'minimum_wage_report'} => OK penaltyCents=16500
CASH_DELTA -16500
```

Probe `probe4-filings-waste.ts` (day 131):

```
file_labour_compliance {filingId:'minimum_wage_report'} => OK penaltyCents=45000
file_labour_compliance {filingId:'guest_worker_plan'}    => OK penaltyCents=22000
```

So the gate penalises the agent who files late, but rewards the agent who never files.

## Classification

- **Finding (Critical)** — never-filed compliance and employment filings carry zero penalty. The design intent ("missed filings ... block sales") is not implemented: `sweepComplianceFilings` skips `filedDay === null`, and `advanceLabourComplianceNight` no-ops without the optional seam.
- **Finding (Medium)** — payroll late penalties require a hired-labour wage bill (`payroll-night.ts:26-29`); an owner-only corner-cutter has none.
- **Held / verified** — when a late filing action is taken, the penalty posts immediately to `fines`/`cash` (16,500¢ at day 71; 45,000¢ + 22,000¢ at day 131), on the correct Night/filing pass.
- **Cross-relevance**: `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-9 records only partial compliance-deadline visibility; `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md` RF-15 records that `coverage_reduced_or_voided` never reached insurance (now partly fixed via `coverageVoidForFilings`). Neither v2 folder records the "unfiled is free" free pass itself — this audit adds it.
