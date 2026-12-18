# Stage 12 — Economics, profit, invariants and repeatability

**Verdict: Not verifiable (runtime); technically partially functional in source** [source-verified for mechanics]. No runtime probe — no fixed-seed 365-day season, no second season, no profitability claim.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| Field wages at `field` band settle once | `updateWorkerDay` regular + 1.5× overtime on banded wage; Night `wagesPayableCents`; `pay_payroll` single debit | `labor.ts:178–198`; `labor-system.ts:963–967`; `labor-payroll.ts:113–168` | source-verified |
| Onboarding inefficiency priced | 1.25× ramp hours and 1.5× vague hours raise accrued pay and cut effective crew capacity; overtime at 1.5× | `task-assignments.ts:1048–1075`; `scheduler/capacity.ts:353–371` | source-verified |
| Fatigue-driven lost capacity | `workerAvailable` fatigue<90 gate; `nightFatigueAfterRecovery` −12; `fatigueGainForHours` charge | `labor.ts:170–175,499–509`; `labor-system.ts:104–114` | source-verified |
| Payroll penalties and comp | `(1.02)^days−1` compounding late penalty, 6% comp premium, scheduled claims with deductible | `labour-management.ts#payrollPenaltyCents:770–791`, `#workersCompPremiumCents:786–791`, `#workersCompClaimCents:798–817` | source-verified |
| Invariants and snapshots survive tick/phase/year boundary | `runTick` asserts invariants every tick; soil tests carry `availableAt.yearIndex`; payroll deadline/penalty high-water marks preserved; `assertSoilTestRecord` checks future/out-of-order years | `tick.ts:102–117`; `state/invariants.ts:682–696,1436–1439`; `labour-management.ts` deadline fields | source-verified |
| Scoring includes relevant assets/liabilities | `scoreFarmRun` includes `labour.wagesPayableCents` as a scheduled payable; growing crop and lots valued | `scoring.ts:106,1551,1583` | source-verified |
| Repeatability / second season / terminal state | Not exercised: no fixed-seed dispatcher probe was run per operator instruction; ramp completion, skill, fatigue and soil-test latency durability across a *second* season are inferred from persisted seams only, not demonstrated | — | not verified |
| Economic viability | Not inferred from the scripted reference or one seed; no measured profitability | — | not verifiable |

## Complete trace

- **Public tool / action:** `pay_payroll`, `hire_worker`, `train_worker`, `assign_task`, `soil_test`, `get_action_capacity`, `get_field_status`, `end_day`/`advance_one_day`; scoring via `scoreFarmRun`.
- **Registration / availability:** all single-registered; `pay_payroll` requires a positive wage bill.
- **Handler / execution:** wage accrual → Night settlement → single payroll debit; no path found that mints cash from a field action (all caller prices/capacities are state-derived or echoed in `ignoredArgs`).
- **Engine mutation / Night:** `createLaborSystem` Night pass and `runNightDomainPasses` settle wages, penalties, comp claims, performance, delegation and domain passes; `assertStateInvariants` runs after each tick.
- **Persisted state / invariants:** worker seams, labour payroll deadline fields, field soilTests with year-stamped availability, ledger double-entry, NAV liability.
- **Observation / alert:** wages payable, withheld pay, payroll overdue days, soil-test pending/complete, performance tiers.
- **Ledger / NAV:** `labor`/`cash` wages, `insurance`/`cash` premium, `professional_fees`/`cash` soil test and training; unpaid wages as NAV liability.
- **Evidence class:** mechanics source-verified; runtime outcomes not verified.

## Technical support vs economic viability

- **Technical support:** partially functional — the loop is wired and guard-safe, with four open disclosure defects (FW-01..FW-04) and one design nuance (FW-05). No core-loop blocker, state corruption or money mint found.
- **Economic viability:** not verifiable from source. The ramp/vague inefficiency, fatigue lost capacity, payroll penalties and comp are all real priced inputs, but no fixed-seed season was run and profitability is not inferred from the reference script.

## Findings

FW-02 and FW-04 affect the agent's ability to budget ramp economics from the readouts; they do not change settlement. See `findings-and-fixes.md`.
