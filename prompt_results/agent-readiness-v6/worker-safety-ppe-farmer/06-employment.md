# Stage 6 — Employment (filings, payroll, workers-comp)

**Stage verdict: Fully functional.** The three employment filings have engine-owned deadlines, caps, once-only records, immediate lateness pricing, and a bounded once-per-year Night follow-up/unfiled charge. `pay_payroll` settles the bill once, prices the covered-share comp premium, draws down worker accrual to prevent a second Night payable, and resets the penalty high-water mark. Comp claims from Night injuries post to insurance/cash with covered-deductible logic. No source-level defect found on this stage.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `file_labour_compliance` registered at order 96, compliance domain, M/A/E, closed filing-id authority | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (line 930); `engine/labour-compliance.ts#isLabourFilingId` (line 128) | source-verified | pass |
| Three deadlines: day 60/1,500c/45,000c; day 120/2,000c/50,000c; day 90/2,000c/60,000c | `labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` (line 52) | source-verified | pass |
| Lateness priced at filing time, capped; prior Night charge credited so total never exceeds cap | `labour-compliance.ts#fileLabourFiling` (lines 268–373) | source-verified | pass |
| Once-only per crop year (`ALREADY_FILED`), 30-record cap, deterministic filing id | `fileLabourFiling` lines 291–302, 342 | source-verified | pass |
| Night follow-up bounded to 2 days and once/year; unfiled obligation charged once with marker and enabling tool | `labour-compliance.ts#LABOUR_FOLLOW_UP_DAYS` (line 39), `#advanceLabourComplianceNight` (lines 376–484) | source-verified | pass |
| `advanceLabourComplianceNight` has a live Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 556), called at lines 628 and 1174 | source-verified | pass |
| Compliance filings join the requirement list published by `complianceRequirements` | `lat.md/compliance-trade.md` line 21; `src/farmbench/engine/compliance.ts#complianceRequirements` | source-verified (doc + symbol) | pass |
| `pay_payroll` settles at most the payable, posts wages + covered comp premium, is blocked by union-rep advice, and refuses over-payment | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` lines 19–222 | source-verified | pass |
| Same-day payment draws down worker accrual so Night cannot bill twice; high-water mark resets when bill is zero | `labor-payroll.ts` lines 149–200 | source-verified | pass |
| Payroll deadline 7 days, compounding penalty, Night incremental posting | `engine/labour-management.ts#PAYROLL_DEADLINE_DAYS` (line 572), `#payrollPenaltyCents` (line 770); `engine/finance/payroll-night.ts#payrollPenaltyNight` (line 19) | source-verified | pass |
| Comp premium from covered share of paying hands; comp claims from Night injuries use medical + wage replacement, covered → deductible | `labor-payroll.ts` lines 63–101; `labour-management.ts#workersCompPremiumCents` (line 786), `#workersCompClaimCents` (line 798), `#workersCompFarmCostCents` (line 825); `labor-system.ts` lines 1017–1058 | source-verified | pass |
| `set_workers_comp` toggles the per-worker coverage flag | `labor-payroll.ts` line 227 | source-verified | pass |
| `get_labour_compliance_status` exposes filings, deadlines, PPE, unfiled markers and liability previews | `compliance.ts` line 991 | source-verified | pass |
| All postings are balanced and cash-reconciled | `engine/ledger.ts#postLedgerEntry` (line 150), `accountBalanceCents`; `engine/scoring.ts#scoreFarmRun` (line 1291) | source-verified | pass |

## Complete trace

**Public tool / action + schema.** `file_labour_compliance` (`action:'file_labour_compliance'`, order 96, keys `filingId`/`filing_id`). `buy_ppe` (order 97, stage 3). `get_labour_compliance_status` (order 98, phase `*`). `pay_payroll` (labor, `action:'pay'`, order 49.9, keys `amountCents`/`amount_cents`). `set_workers_comp` (order 49.95, keys `workerId`, `covered`/`workersComp*`). Source-verified (`compliance.ts`, `labor-payroll.ts`, `input-schema-fallbacks.json#tools`).

**Registration and availability predicate.** `registry.ts#TOOL_REGISTRY` (line 844), `TOOL_BY_NAME` (line 908), `availableToolsForState` (line 1054). No domain prerequisite on these tools; they are admitted in M/A/E (status tools in `*`). Source-verified.

**Handler.** `compliance.ts` lines 936–955 (file), 997–1036 (status); `labor-payroll.ts` lines 25–221 (pay), 233–280 (comp flag). Source-verified.

**Engine mutation.** `labour-compliance.ts#fileLabourFiling` writes `extendedSystems.labourCompliance.filings` and posts `fines`/`cash`; `#advanceLabourComplianceNight` writes `obligations`, `programsState.applications` markers and notices; `labor-payroll.ts` writes `labour.wagesPayableCents`, worker `payAccruedCents`, and ledger. Source-verified.

**Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` line 556 calls `advanceLabourComplianceNight` on both owner-only and hired-crew farms; `engine/finance-system.ts#createFinanceSystem` (line 130) composes `finance/payroll-night.ts#payrollPenaltyNight` (line 19) in Night hash order; `labor-system.ts` lines 1017–1058 post comp claims. Source-verified.

**Persisted state and invariants.** `extendedSystems.labourCompliance.{filings,ppe,obligations}`, `state.labour.{wagesPayableCents,payrollDueDay,payrollOverdueDays,payrollPenaltyAssessedCents}`, `state.workerSeams[].workersCompCovered`; validated by `invariants-extra.ts` lines 408–437 and the hub `invariants.ts#assertStateInvariants` (line 127). Source-verified.

**Observation / alert.** `get_labour_compliance_status` publishes `requirements`, `filings`, `liabilityPreviews`, `unfiledMarkers`, `chargedUnfiledPenaltyCents`; Night notices `LABOUR_FILING_OVERDUE` carry `enablingTool:'file_labour_compliance'` (`labour-compliance.ts` line 460); `PAYROLL_NOW` → `pay_payroll` (`observe-alerts.ts#noticeEnablingTool` line 4504). Source-verified.

**Ledger / NAV settlement.** Late filings and follow-ups: `fines` debit / `cash` credit. Payroll wages: `labor` debit / `cash` credit; comp premium: `insurance` debit / `cash` credit; comp claims: `insurance` debit / `cash` credit. All via `ledger.ts#postLedgerEntry`, reconciled into `finance.cashCents` and read by `scoring.ts#scoreFarmRun`. Source-verified.

**Exact source symbols (index):** `tools/registry/compliance.ts#complianceToolEntries`; `tools/registry/labor-payroll.ts#laborPayrollToolEntries`; `engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS#fileLabourFiling#advanceLabourComplianceNight#LABOUR_FOLLOW_UP_DAYS`; `engine/labor-system.ts#runNightDomainPasses`; `engine/labour-management.ts#payrollPenaltyCents#workersCompPremiumCents#workersCompClaimCents#workersCompFarmCostCents`; `engine/finance/payroll-night.ts#payrollPenaltyNight`; `engine/finance-system.ts#createFinanceSystem`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`.
