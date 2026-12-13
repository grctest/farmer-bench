# Stage 7 - Profit

Question: can a fixed-seed 365-day solo year reconcile owner hours, machinery/fuel, inputs and sales to cash and NAV, repeat a second cycle, and avoid inferring profitability from the scripted year?

## Evidence matrix

| Item | Basis | Source | Evidence |
| --- | --- | --- | --- |
| Scripted driver | committed path | `runScriptedFarmYears` | `src/farmbench/runner/scripted.ts` |
| Reference economics | committed band | mixed reference unprofitable on seeds 1-3 (prompt note; prior SOLO-01) | committed-artifact / prompt note |
| Crops-only reference | committed band | ~0.35x opening NAV | `src/farmbench/runner/lifecycle-drivers.ts:315-325` |
| Owner cost | unpaid hours, capacity only | `ownerHoursForState` | `src/farmbench/engine/scheduler/capacity.ts:567-585` |
| Machinery/fuel | engine | machinery wear and fuel seams | `lat.md/machinery-labor.md` |
| Ledger/NAV | engine | `postLedgerEntry`, `scoreFarmRun` | `src/farmbench/engine/ledger.ts:147`; `scoring.ts:13` |

## What works

- A solo year is representable: owner hours are tracked and capacity-limited, machinery and inputs are posted, and NAV scores the terminal state.
- The runner has a scripted farm-year driver and lifecycle reference bands, so repeatability can be tested without an LLM.

## What is broken or missing

- **No fixed-seed no-hire margin exists** (prior SOLO-01 still open). The dated mixed-enterprise reference is unprofitable on seeds 1-3, and the crops-only reference is near 0.35x opening NAV. Neither proves the solo persona can profit.
- **Owner labor is unpriced** (no wage posts for owner hours), so a solo year looks cheaper than an equivalent hired-labor year; the real constraint is hours, not cash.
- **The owner hour cap is not enforced** (stage 1/4), so a source-derived solo budget can overstate feasible work.
- **The scripted year is committed-artifact evidence**, not proof that today's source behaves identically.

## Verdict for this stage

Not economically established: the persona is technically representable, but no margin shows it turns a profit and the owner-capacity constraint is only partly binding.

## Fixes

1. Add a fixed-seed no-hire regression that reconciles terminal cash + receivables + inventory + NAV to the opening state, with owner hours recorded.
2. Enforce the owner cap so the budget matches the mechanic.
3. Publish an owner-enterprise P&L (hours worked, revenue, cash costs) in `get_profit_levers`.

## Regression scenarios

- Positive: a 365-day solo run ends with a reconciled ledger and NAV, and a second run from the terminal state has no invariant failures.
- Negative: the scripted reference cannot be cited as solo profitability; a run with zero owner hours cannot post field work.
