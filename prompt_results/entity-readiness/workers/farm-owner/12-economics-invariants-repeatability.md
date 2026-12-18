# Stage 12 - Economics, invariants and repeatability

Verdict: **Not verifiable** for the season outcome. Source findings on persistence and the ledger identity are recorded below; no fixed-seed run was executed (tests and check chains are forbidden, and no runtime probe was authorized).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| Owner labour posts zero ledger cents across a season | source-verified | No `postLedgerEntry` call consumes owner hours; `labor.ts#ownerLaborCostCents` returns 0; the wellbeing advance posts nothing (`wellbeing-system.ts` 66-105); `labor-system.ts` owner branch 695-708 has no ledger write | Holds for every code path read. |
| Hired payroll is the only labour cash leg | source-verified | `labor-system.ts` 963-983 accrues `wagesPayableCents`; `registry/labor-payroll.ts#pay_payroll` posts one `labor` debit and draws down the bill (25-222); `finance/payroll-night.ts#payrollPenaltyNight` posts fines for lateness | Holds by construction. |
| Delegated work does not change owner economics | source-verified | `delegation.ts#delegateWorkOrder` writes order `operatorId`, a notice and an operations-log row; no ledger/cash write | Holds. |
| Workload limits and absence state survive ticks and the year boundary | source-verified | `wellbeing` is persisted in `extendedSystems` and advanced by the daily pass (no year-boundary reset), with a second direct fatigue writer in `tools/registry/machinery-repair.ts` 392-413; worker `injury`/`illness`/`timeOffDays` persist on `WorkerState` and decrement at Night; `absoluteRunDay` is the cross-year key (`core/calendar.ts`) | Holds structurally; the second writer is part of OWN-06. |
| `assertStateInvariants` holds | not verifiable at runtime | The hub validates wellbeing 0-100 and hours 0-24 (`invariants-extra.ts` 2868-2888), the org hierarchy (`assertDelegationState`), worker seams and the ledger/cash equality (`invariants.ts`). I found no source path that writes an out-of-bound owner value: the only uncapped owner-hour writers are bounded by their own 12/16/24 ceilings, and the Night advance clamps hours to 24 before validating. | No counterexample found in source; not executed. |
| A fixed-seed 365-day run reaches terminal state without harness faults | not verifiable | No probe. | Unknown. |
| The farm is profitable | not verifiable | One seed and a generic reference cannot establish entity profitability; the committed reference year records `profitable: false` attempts (`scoring.md` 101). | Not established. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | season tools (`end_phase`, `end_day`, `advance_one_day`) | Advance the horizon | Exposed |
| Availability predicate | `clampSleepToHorizon`, horizon rejection (`simulation.md` 53-55) | Cannot cross the final day | Correct |
| Handler | `runner/phase-controller.ts#parseSleepRequest`, `MAX_END_DAY_TRANSITIONS` | Bounded cascade | Executed |
| Engine mutation | `runTick` -> all systems; `finance-system.ts#createFinanceSystem` Night chain | Ordered | Executed |
| Scheduler/Night caller | `tick.ts#CANONICAL_SYSTEM_ORDER` (scheduler before labor before finance) | Owner settled after dispatch | Ordering is the root of OWN-01 |
| Persisted state/invariants | `persistence/snapshot-storage.ts` hash + `assertStateInvariants` on read; `state/nav.ts#navFor` | Durable | Holds (source) |
| Observation | season reports, NAV dual basis (`scoring.ts#scoreFarmRun`) | Both bases always returned | Observable |
| Ledger/NAV | owner hours 0; wages payable is an NAV obligation; owner equity is capital | Owner labour is unpriced, not an asset | Unpriced |
| Evidence class | source-verified; no runtime probe; prior reports are historical only | | |

## Source-derived reconciliation (an identity, not a run)

For any run: `Δcash from labour = -(sum of pay_payroll amounts) - (workers-comp premiums and claims) - (payroll fines)` and the owner term is exactly 0. Hired wages are accrued once to `wagesPayableCents` and paid once, so a second prepayment cannot move cash again (`pay_payroll` refuses `amountCents > wagesPayable`). This proves the owner is economically inert in the ledger; it does not prove a season reaches a terminal state or is profitable.

## Findings

- OWN-01 (High), OWN-02 (High), OWN-03 (High), OWN-04 (High) all bear on the repeatability/economics verdict because the owner's capacity is measured in the wrong units.
- No additional finding for this stage.
