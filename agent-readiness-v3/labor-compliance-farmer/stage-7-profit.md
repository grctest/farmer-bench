# Stage 7 — Profit

Intended behavior: a fixed-seed 365-day year should reward the paperwork-clean employer and punish late filings through penalties and injury costs, so compliance is economical rather than cosmetic. The intent is in `README.md` (the benchmark's profitability question), `lat.md/scoring#NAV and outcomes` (dual-basis NAV), and `lat.md/finance#Ledger` (all costs post to one double-entry ledger).

## What works now

- **All compliance money settles through the ledger and feeds NAV.** Immediate filing penalties, follow-up charges, PPE purchases, payroll wages, comp premiums and late-pay penalties all post balanced `fines`/`cash`, `equipment`/`cash`, `labor`/`cash` and `insurance`/`cash` lines (`src/farmbench/engine/labour-compliance.ts:163-182,236-248,304-312`; `src/farmbench/tools/registry/labor-payroll.ts:68-103`; `src/farmbench/engine/finance/payroll-night.ts:36-60`). `scoreFarmRun`/`computeNav` read the resulting balances (`lat.md/scoring#NAV and outcomes`).
- **Penalties are bounded and deterministic.** Filing penalties cap at 45,000c (minimum wage) and 50,000c (guest worker) per charge (`labour-compliance.ts:38-53`); the follow-up is once per year; payroll penalties compound at 2%/day on the overdue bill (`labour-management.ts:529-532,727-740`). A seed-1 late-filing run ending at day 200 produced exactly 190,000c of filing fines: 45,000 + 50,000 immediate plus 45,000 + 50,000 follow-up, all capped.
- **A compliant run keeps employment penalties at zero.** The seed-1 compliant run performed 52 on-time `pay_payroll` calls, ended with `payrollOverdueDays 0` and no payroll-penalty state, and posted zero labour-filing fines. The strategy's stated penalty-free goal is mechanically achievable.

## Fixed-seed 365-day evidence (seed 1, public dispatcher)

| Run | Terminal NAV (holding) | Labour-filing fines | Notes |
|---|---|---|---|
| Opening | 26,586,000 | 0 | `snapshot(createRun)` |
| No-op | 21,178,013 | 0 | clock advances 365 days; ~5.41M loss |
| Compliant (both filings day 1 + respirator + 1 hired hand + pay every 7 days) | 18,859,833 | 0 | 52 pay runs; ~7.73M loss |
| Late (both filings day 200, no PPE, no crew) | 20,988,013 | 190,000 | exactly 190,000c below no-op |

## What is broken or missing now

- **Compliance has no upside, only avoided downside.** The on-time single-filing run ended at exactly the no-op NAV (21,178,013) and the fully compliant run ended 2.32M *worse* than no-op. There is no filing premium, no PPE productivity credit, no insurance or lender discount tied to the employment seam, and no `profitOpportunity` entry for compliance (`lat.md/tools#Observations`; `get_profit_levers` in `lat.md/tool-catalog#Info, compliance, and systems`). A paperwork-clean employer cannot out-earn doing nothing. Finding **LC-4**.
- **Late filing is punished, but only marginally.** The 190,000c in fines is about 0.9% of opening NAV, far smaller than the ~5.4M baseline season loss from fixed-cost/yield calibration (`README.md:3-7`; `lat.md/agent-readiness#Final remediation pass`). The benchmark cannot distinguish a compliant from a late employer in its outcome ranking at this scale. Finding **LC-4**.
- **Hiring a crew is a pure loss in this strategy.** Wages (60,000c per 10 idle days per hand in the probe) plus a 6% comp premium on every pay run accumulate with no production offset because the persona does not bind workers to work orders. This is the mechanism behind the 2.32M gap, not a payroll bug. Finding **LC-4** / **LC-7**.
- **Injury costs are real but rarely fire for a paperwork-only agent.** Worker and owner Night rolls are seeded, addressable and reduced by PPE (`src/farmbench/engine/labor-system.ts:95-148,299-348,677-693`), but with no field work the hours/exposure gates (≥6h for ergonomic, ≥8h for the main roll, owner accumulated hours > 0) rarely open, so buying PPE mostly just costs 4,500c in the probe. The "PPE cuts injury cost" promise is live in code but not exercised by a filing-only season. Finding **LC-5**.

## Exact fixes

- Product/economic decision required for **LC-4**: either add a compliance-linked cash benefit (e.g., a modest wage-record premium or an insurance/lender discount gated on `labourCompliance.filings` being on time and `payrollOverdueDays === 0`), or publish a compliance-adjusted score bucket so a penalty-free employer ranks above an otherwise identical late one. This is the same external-data/calibration residual recorded in `lat.md/agent-readiness#Final remediation pass`; do not invent arbitrary constants in this audit.
- Add a `get_profit_levers`/`visibleProfitOpportunities` entry for an unfiled requirement or missing PPE with `tool: 'file_labour_compliance'` / `'buy_ppe'`, so an agent can discover the avoided cost (`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`).
- Fixed; no change needed to the penalty math, cap logic, once-per-year guard, ledger postings, payroll sweep or NAV computation — all were verified settling correctly in the probes.

**Stage verdict:** the loop is mechanically functional and penalties are real, bounded and NAV-visible, but a paperwork-clean employer is not rewarded and a late employer is only trivially punished. Compliance is penalty avoidance, not an economic edge. This is the central bottom line of the audit (**LC-4**).
