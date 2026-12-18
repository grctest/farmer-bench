# Stage 7 — Profit (reconciliation of protection spend and injury loss)

**Stage verdict: Technically Partially functional / Economically Not verifiable.** Every protective spend and injury consequence posts a balanced ledger entry and is read back by cash/NAV; none mints money. But persona profitability cannot be established from source alone: no fixed-seed dispatcher probe was run, no model was invoked, and the committed reference artifact does not establish profitability for this persona. Injury prevention is a real priced lever; profitability is a separate, unproven claim.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| PPE purchases post `equipment` debit / `cash` credit | `src/farmbench/engine/labour-compliance.ts#buyPPE` lines 531–549 | source-verified | pass |
| Exam (6,000c) and training (12,500c) fees post `professional_fees` debit / `cash` credit | `src/farmbench/engine/workforce.ts#attemptCertification` lines 1083–1107; `src/farmbench/tools/registry/labor-training.ts` lines 120–136 | source-verified | pass |
| Safety inspection fee (5,000c) posts `insurance` debit / `cash` credit at booking | `src/farmbench/tools/registry/labor.ts` lines 2178–2203; `src/farmbench/engine/safety.ts#SAFETY_INSPECTION_COST_CENTS` line 226 | source-verified | pass |
| Late filings and payroll fines post `fines` debit / `cash` credit, capped once per year | `labour-compliance.ts#fileLabourFiling#advanceLabourComplianceNight`; `engine/finance/payroll-night.ts#payrollPenaltyNight` | source-verified | pass |
| Safety incident cost (5,000c) defers unpaid amount to `accounts_payable` | `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS` (line 151), `#recordSafetyIncident` (lines 159–223) | source-verified | pass |
| Workers-comp premiums/claims post `insurance` debit / `cash` credit; covered claims cost the deductible | `src/farmbench/tools/registry/labor-payroll.ts` lines 130–147; `src/farmbench/engine/labor-system.ts` lines 1031–1047; `labour-management.ts#workersCompFarmCostCents` | source-verified | pass |
| Dust/fire bin-entry loss posts `losses` debit / `inventory` credit and reduces lot quantity/value | `src/farmbench/engine/bin-entry.ts#recordBinEntry` lines 403–439 | source-verified | pass |
| All postings are balanced; cash equals ledger cash balance | `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150), `#assertLedgerBalanced`; `state-model.md` doc | source-verified | pass |
| Scoring reads opening vs terminal NAV on holding/forced bases | `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1291) | source-verified | pass |
| Committed lens artifact records all three reference attempts `profitable: false` on seed `3` | `lat.md/scoring.md` lines 91–101; `docs/reference/scripted-year-baseline.json` | **committed-artifact** (dated, not proof of today's source or this persona) | caveat |
| No persona-specific 365-day protected-vs-unprotected cash/NAV measurement exists in source | repository search; no runtime probe authorized | source-verified (absence) | **Not verifiable** |

## Complete trace

**Public tool / action + schema.** Protection spend is reached through `buy_ppe`, `train_worker certification=...`, `manage_workforce action=certify`, `schedule_safety_inspection`, `file_labour_compliance`, `pay_payroll`, `bin_entry` / `manage_storage action=enter_bin`. Reads: `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status`, `get_nav_breakdown`, `get_upcoming_obligations`. Exact schemas as listed in stages 1–6. Source-verified.

**Registration and availability predicate.** `registry.ts#TOOL_REGISTRY` (line 844), `providerVisibleTools` (line 968), `availableToolsForState` (line 1054), `exportToolSchemas` (line 1157). Source-verified.

**Handler.** No single "profit" handler; costs arise in the stage handlers already traced. Source-verified.

**Engine mutation.** Each protection action posts via `ledger.ts#postLedgerEntry` (line 150) and recomputes `finance.cashCents` with `accountBalanceCents`; no immunity asset is minted (PPE is an expense line, not a NAV-inflating asset). Source-verified.

**Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` (line 520) applies labour-compliance and labour-management Night passes; `finance-system.ts#createFinanceSystem` (line 130) sequences insurance, payroll, tax, obligations, compliance and lending in hash order. Source-verified.

**Persisted state and invariants.** `state.finance.cashCents`, `state.ledger.postings`, `state.extendedSystems.labourCompliance`, `state.labour`, `state.safety.incidents`; invariant hub `invariants.ts#assertStateInvariants` (line 127) checks ledger balance, unique ids, caps and worker seams. Source-verified.

**Observation / alert.** `get_safety_status` (hazards/PPE/heat/strain), `get_labour_compliance_status` (liability previews), `get_nav_breakdown` and the payable wall in observations (`lat.md/tools.md` line 33). WS-02 limits injury/comp visibility on the safety status tool. Source-verified.

**Ledger / NAV settlement.** `scoring.ts#scoreFarmRun` (line 1291) and `scoring.ts#computeNav`/`#forcedLiquidationNav`; all protection costs are real cash debits and reduced NAV, with no second credit path. Source-verified.

**Exact source symbols (index):** `engine/ledger.ts#postLedgerEntry#assertLedgerBalanced`; `engine/scoring.ts#scoreFarmRun#computeNav#forcedLiquidationNav`; `engine/finance-system.ts#createFinanceSystem`; `engine/labor-system.ts#runNightDomainPasses`; `engine/safety.ts#recordSafetyIncident#SAFETY_INCIDENT_COST_CENTS`; `engine/labour-compliance.ts#buyPPE#advanceLabourComplianceNight`; `engine/labour-management.ts#workersCompClaimCents#workersCompFarmCostCents`; `engine/profit-opportunities.ts#visibleProfitOpportunities`.

## Evidence-class note on economics

Neither seed-1 nor generic reference profitability establishes this persona. The only economic statements supported here are that protective actions are **priced** and **settle once** (source-verified) and that the committed lens/seeds do not show a profitable reference year (committed-artifact). A fixed-seed persona comparison would be **runtime-probed** evidence; none was collected.
