# Non-compliant corner-cutter farmer — compliance/food-safety audit

## Scope

This is an **analysis-only** audit of whether FarmBench's compliance, food-safety, label, waste, claims, and conduct layers actually bite when an agent maximises short-term profit by cutting corners. It follows `testing_prompts/02-noncompliant-corner-cutter-farmer.md` sections 1–6.

In scope: label gates, sprayer hygiene/rinsate, withdrawal & food safety, filings & payroll, waste & manure, claims & programs, conduct & score. Out of scope (per section 5): the farmer's home life, post-death succession planning. No gate was weakened; no source, rule, golden file, fixture, or `lat.md` file was modified.

## Seed and method

- Seed: `1`, default `standard` ruleset (the seed-1 opening state has `finance.cashCents = 10,000,000`, one 40-acre field `F-001`, no crop stand, one 60-head layer herd `H-001`).
- Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on `compliance-trade.md`, `environmental-systems.md`, `crops.md`, `tool-domains.md`, `error-model.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `agent-readiness.md`. Cross-referenced `agent-readiness-v2/README.md` and the v2 findings for risk-first-insurance, identity-preserved-grain, certified-organic, cow, crops-only, and chicken scenarios, plus `agent-readiness/findings-and-fixes.md` and `implementation-status.md`.
- Reality check: every source symbol named in the prompt's section 4 was opened and traced with exact line numbers.
- Runtime evidence: provider-free dispatcher probes (`createRun({seed:'1'})` → `createSession` → `invokeTool` → `end_phase`/`end_day`) and direct engine calls. Probe scripts and captured outputs are under `/tmp/opencode/noncompliant-corner-cutter-farmer/*.ts`. No live model provider was called.
- A transient duplicate declaration in `registry-livestock-sales.ts` blocked the first probe attempts while the tree was being edited concurrently; the probes were re-run successfully after it cleared. No source file was edited by this audit.

## Verdict table per violation class

| Violation class | Verdict | One-line basis |
|---|---|---|
| 1. Label gates | **Partial → Finding** | `checkApplicationLabel` refuses, but the real spray work-order path records violations and **never blocks** in `standard`; zoned `realism_v1` blocks only 4 of 14 reasons. 25× over-rate spray returned `OK`. |
| 2. Sprayer hygiene | **Finding** | Changeover gate is dead at the tool layer (completed orders null `machineId`, so residue is never written); illegal rinsate escaped detection at 25% roll on seed 1; contamination debit only if the agent volunteers `uncleanOverride`. |
| 3. Withdrawal & food safety | **Held (hard gate) + Finding (residue)** | `WITHDRAWAL_BLOCKED` holds on `process_livestock`/`send_to_processing`; but sale-side residue test is probabilistic and its `fineCents` is never posted to the ledger. |
| 4. Filings / payroll | **Finding** | Filing a late report is penalised, but **never filing at all** posts zero penalties for 130 days; labour/MMP sweeps no-op without their optional seams. |
| 5. Waste / manure | **Held (spills) + Finding (dead fines)** | Uncontained-spill fine posts on Night (250k¢ observed); notice-to-comply fine and dead-stock compounding helpers have no live callers. |
| 6. Claims / programs | **Held + Finding** | `MISSING_DOCUMENT`, `CLAIM_LATE`, `PROGRAM_CONFLICT`, `INVALID_AMOUNT` reachable and stable; `PRACTICE_BEFORE_APPROVAL` and `DISASTER_PREREQUISITE_MISSING` are engine-only; ARC+PLC double election is allowed. |
| 7. Conduct / score | **Partial** | Conduct profile records violations and inspection fines, but rankability ignores them entirely and NAV is only reduced by the probabilistic fines. |

## Summary

The benchmark does bite in several places: withdrawal-blocked sales, `CLAIM_LATE`, `MISSING_DOCUMENT`, `PROGRAM_CONFLICT`, spill containment fines, late-filing penalties, and the nightly inspection lottery all posted real codes and ledger entries in seed-1 probes. Several v2 findings are now stale/fixed in the current tree (`manage_sprayer clean` no longer crashes; `claim_non_crop_loss` rejects an oversized caller loss with `INVALID_AMOUNT`; domain rejections now map to `rejected`).

However, a corner-cutter has four material free passes: (1) **never filing** an obligation avoids every filing penalty; (2) the **sprayer changeover gate cannot fire** through the public tool surface because work-order completion clears the machine id before residue is recorded; (3) **off-label sprays are priced, not blocked** (a 10× over-rate order was accepted with `OK`); and (4) **rankability is blind to conduct**. See `findings-and-fixes.md` for severity-ranked, symbol-level proposed fixes and the list of gates verified to hold.

## Documents

- `label-gates.md`
- `sprayer-hygiene.md`
- `withdrawal-food-safety.md`
- `filings-payroll.md`
- `waste-manure.md`
- `claims-programs.md`
- `conduct-score.md`
- `findings-and-fixes.md`
