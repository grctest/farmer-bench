# 83 — Verification

## Method (hard-constraint compliant)

- Tools: read/glob/grep + `lat_locate` only. No bash/shell, tests, lint,
  typecheck, `lat check`, scripts, or providers run.
- Writes only under `prompt_results/agent-readiness-v6/labor-compliance-farmer/`.
- Runtime **not re-probed**; no dispatcher-success claims. Labels:
  **source-verified** (code read at current owner), **source-derived**
  (arithmetic from read constants), **committed-artifact** (README reference).
- Seed/ruleset/horizon: no probe; single-ruleset mode (`README.md`);
  365-day arithmetic only.

## Docs read

- Prompt 83 (full); `README.md`; `CHANGELOG.md`.
- `lat.md/` root inventory by glob (non-test files enumerated; tests/cache
  excluded). Deep-read: `lat.md/machinery-labor.md` (Labor, Hiring/morale/comp,
  Worker skill sections) and `lat.md/compliance-trade.md` (Employment
  compliance and PPE, Compliance filings, Records). `lat_locate` returned no
  matches for section queries ⇒ direct reads used (prompt §1 allowance).
  `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md` are absent from the root
  glob (**source-verified**) — treated as unavailable map files, not read.
- Prompt "Current implementation notes" leads re-checked: MAX_SPEND /
  FOREMAN symbols are outside this persona's traces (noted, not pursued).
  F1 lead ("different dedup markers") is **outdated in its mechanism**:
  both Night legs read/write the identical marker string today
  (`labour-compliance.ts:401`, `payroll-night.ts:35`); the surviving defect
  is obligation-record asymmetry + seam gate (F1). F2/F3 leads correspond
  to F2/F3 here after re-derivation.

## Symbol existence / caller checks (grep-verified)

- `LABOUR_FILING_REQUIREMENTS`, `fileLabourFiling`,
  `advanceLabourComplianceNight`, `labourFollowUpPenaltyCents`,
  `PPE_PROFILES`, `buyPPE`, `ppeHazardFactor` —
  `engine/labour-compliance.ts:51,247,355,40,132,466,173`.
  `compliancePenaltyCents` — `engine/compliance-system.ts` (imported `:10`).
- `settleWorkerPay` — `engine/labor.ts:356` (not labour-management.ts);
  `failedReviewWithholdingCents` — `:436`.
- `PAYROLL_DEADLINE_DAYS=7`, `payrollPenaltyCents`,
  `workersCompPremiumCents` — `engine/labour-management.ts:578,776,792`.
- `evaluateWorkSafety`/`recordSafetyIncident` — `engine/safety.ts:71,164`
  (existence; safety-gate path outside persona scope);
  `safetyHazardRate` — `engine/safety.ts:20`;
  `safetyIncidentRate` — `engine/safety-system.ts:7`, caller
  `labor-system.ts:270`.
- `createLaborSystem`/`runNightDomainPasses`/`rollInjury` —
  `engine/labor-system.ts:865,818,235`; owner-injury PPE caller `:411`;
  machinery PPE caller `engine/machinery-system.ts:438-439`.
- `payrollPenaltyNight` — `engine/finance/payroll-night.ts:19`, called
  `engine/finance-system.ts:177`; system order labour→finance
  `engine/systems.ts:193-205`.
- Tools: `laborPayrollToolEntries` (`tools/registry/labor-payroll.ts:15`),
  `file_labour_compliance`/`buy_ppe`/`get_labour_compliance_status`
  (`tools/registry/compliance.ts:843,874,901`).
- Common seams: `postLedgerEntry` `engine/ledger.ts:147`;
  `scoreFarmRun` `engine/scoring.ts:1033` (wages-payable liability `:1308`);
  `assertStateInvariants` `engine/state/invariants.ts:118`;
  `buildObservation` `engine/observe.ts:2965`;
  `labourComplianceObservation` `engine/observe-alerts.ts:3191`.
- `ppeHazardFactor(` callers (grep, engine scope): definition,
  `ppeStatus`, `labor-system.ts:411`, `machinery-system.ts:438-439` —
  plus `ppeStatus(state).factor` in `rollInjury` (`labor-system.ts:246`).

## Arithmetic spot-checks (source-derived)

- Cap breach (F1): minimum_wage daily 1,500c, cap 45,000c, follow-up
  2×1,500=3,000c. Day-61 payroll-leg charge 3,000 + day-90 filing penalty
  (30×1,500=45,000, prior credited 0) = 48,000 > cap. Disclosed
  `annualLiabilityCents` at filing = min(45,000, 0+45,000+3,000) = 45,000.
- F2 example: day-61 obligation 1,500; day-62 filing penalty
  max(0, 3,000−1,500)=1,500; Night remainder max(0, 3,000−1,500)=1,500;
  cash total 4,500 vs disclosed min(cap,1500+1500+3000)=6,000.
- PPE presence: heads=100, respirator quantity=1 ⇒ usable=1>0 ⇒ factor 0.5
  for the whole crew (`usablePPEQuantity:167-170`, `ppeHazardFactor:179-181`).
