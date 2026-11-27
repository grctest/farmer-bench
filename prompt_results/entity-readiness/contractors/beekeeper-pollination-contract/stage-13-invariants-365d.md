# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Partially functional.** Invariants are comprehensive and guard paths fail safely at validation, but the contract handler can emit state that the invariant rejects on the next Night, and a pre-bloom calendar contract can never settle within the 365-day horizon.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `assertStateInvariants` holds after acceptance | source-verified | Dispatcher commits tool state without invariant check (`dispatcher.ts:1439-1459`); invariant checked at Night (`facade.ts:305-311`) and in `runTick` (`tick.ts:102-104`) | **FAIL (BP-01)** for in-bloom/calendar accepts |
| Holds after `runTick` and across year boundary | source-verified | Happy path passes; `runTick` chains + validates (`tick.ts:99-105`); settlement shape valid (`invariants-livestock.ts:470-494`) | PASS (happy path) |
| Over-capacity / duplicate-year / insufficient-colony / wrong-phase fail safely | source-verified | Capacity `:253-259`; duplicate via year bump `:126-128`; insufficient `:277-283`; wrong phase via dispatcher tool set | PASS (generic codes) |
| 365-day run with a contract reaches terminal state without harness faults | source-verified | Happy path source-consistent; BP-01 path faults; BP-07 path never settles within horizon | PARTIAL |
| No money minting | source-verified | Integer guards (`bees.ts:1381-1385,1415-1417`); balanced ledger (`ledger.ts:155-159`); one contract/year | PASS (bounded) |

## Full trace

- **Public tool/action + exact schema.** All three actions; schema stages 1 & 5.
- **Registration/availability predicate.** Stage 1; duplicate guard `registry.ts:431-441`.
- **Handler.** `registry-apiary-contracts.ts:185-326` — invariant-breaking shape at `:284-296` when `acceptedDay >= startDay`.
- **Engine mutation.** Contract + seams; `runTick` mutation via apiary system.
- **Scheduler/Night caller.** `endPhase` Night validation (`facade.ts:305-311`), `runTick` (`tick.ts:102-104`), `assertApiaryContracts` (`invariants.ts:119`).
- **Persisted state + invariants.** `assertApiaryContracts` full check `invariants-livestock.ts:415-494`; key condition `:441-442` and settlement recompute `:470-494`.
- **Observation/alert.** No alert warns of the invalid accept shape.
- **Ledger/NAV settlement.** Bounded revenue (BP-03); no minting.
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-01 (Critical)** — invalid accept shape crashes next Night. **BP-07 (Medium)** — calendar offer never settles in one-year horizon. See `findings-and-fixes.md`.
