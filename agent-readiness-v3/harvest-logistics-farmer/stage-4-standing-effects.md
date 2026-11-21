# Stage 4 — Standing effects

Does reputation-adjusted contractor capacity actually change future bookings, creating a standing feedback loop?

## Intended behavior

`lat.md/machinery-labor.md#Contractor capacity` says custom work has "cancellation and reputation effects". `lat.md/community-welfare.md#Counterparty reputation` says reputation adjusts prices and terms per counterparty and is earned through sale behavior. `src/farmbench/engine/contractor-capacity.ts:385` defines `reputationAdjustedContractorCapacityPct`, neutral at score 50 and scaling available capacity from 0.8× (blacklisted) to 1.2× (trusted). The persona expects its conduct to change the capacity it can book later in the season.

## What works now

- The read side is wired. `contractorContext` derives `contractorScore` from `getCounterpartyReputation(state, 'contractor').score` and feeds it to `bookContractor` (`src/farmbench/tools/registry/machinery.ts:80-89`, `:1011`, `:1112`). `get_contractor_market` publishes the score and cancellation percentage (`:790-792`).
- The math is implemented and bounded: `reputationAdjustedContractorCapacityPct` applies `0.8 + score/250`, clamped to `[0,100]` (`src/farmbench/engine/contractor-capacity.ts:385-400`). `applyContractorBookings` draws down previously booked crew days (`:366-378`), and `bookContractor` reports `CONTRACTOR_UNAVAILABLE` with a next available week at a fully booked pool (`:313-317`).
- `adjustReputation`, `recordSaleReputation` and the other record helpers exist and are bounded 0..100 (`src/farmbench/engine/reputation.ts:119-161`).

## What is broken or missing now

- **The contractor reputation score is never written.** A repository-wide search finds `getCounterpartyReputation(state, 'contractor')` only at `src/farmbench/tools/registry/machinery.ts:87` and `:790` — both reads. No call to `adjustReputation`, `recordSaleReputation`, or `recordDefaultReputation` targets the `contractor` counterparty; the only keys written are `regulator`, `processor`, `elevator`, `landlord`, `lender`, `neighbour:*`, etc. The probe confirmed the score stayed at `50 / neutral` through crew bookings, a contractor hire and a cancellation.
- **Therefore the standing mechanic is a permanent no-op.** With score 50, the factor is `0.8 + 50/250 = 1.0`, so `reputationAdjustedContractorCapacityPct` returns the input unchanged. No amount of good or bad contractor conduct can ever raise or lower future capacity. This is the same cross-persona gap recorded in `agent-readiness-v3/custom-hire-operator-farmer/findings-and-fixes.md` (NEW-3).
- **The `manage_harvest crew` path does not even consult reputation.** It has no contractorScore parameter, so even if the score were written, this strategy's bookings would remain unaffected.
- Booking drawdown *does* work on the `hire_contractor` path (previous bookings reduce the week's remaining percentage via `bookedCrewDaysForWeek`, `...machinery.ts:64-76`), so the "already booked" part of standing is live; only the reputation part is dead.

## Exact fixes

1. Write contractor reputation where contractor conduct is observable: in `cancel_contractor_booking` (`src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`), call `adjustReputation(state, 'contractor', -N, 'contractor booking cancelled')` when the penalty is charged, and in completed `hire_contractor` work call `adjustReputation(state, 'contractor', +N, 'contractor job completed')`. Reuse the bounded helpers in `src/farmbench/engine/reputation.ts#adjustReputation`.
2. Feed the same score into the harvest-logistics path by adding a `contractorScore` argument to `bookCustomCrew` (`src/farmbench/engine/harvest-logistics.ts:107`) and passing `getCounterpartyReputation(state, 'contractor').score`, or by routing that path through `contractorAdjustedRemainingPct` as proposed in stage 3.
3. Add a regression probe/test that books and cancels contractor work across two weeks and asserts the contractor score moves and the following week's `remainingCapacityPct` changes accordingly.
