# Capacity, reputation, work-order settlement, dead ends

Docs: `lat.md/scheduler.md#Capacity`, `#Scheduling loop`; `lat.md/community-welfare.md#Counterparty reputation`; `lat.md/machinery-labor.md#Contractor capacity`.
Source: `src/farmbench/engine/scheduler/capacity.ts`, `contractor-capacity.ts`, `reputation.ts`, `tools/registry/machinery/hire-contractor.ts`, `engine/state/invariants.ts#assertWorkOrders`.

## Observed (source-verified)

### Scheduler capacity does not include contractor crew-days

`capacityResourcesForState` (scheduler/capacity.ts) derives crew from `1 + employed hands`, machines from the serviceable delivered fleet and trucks from serviceable grain trucks. Contractor crew-days live only in `contractor-capacity.ts` and are not converted into `schedulableCrewSlots`. Contractor work therefore does **not** flow through the scheduler as machine capacity; `hire_contractor` executes the field effect immediately in the handler and records a completed order.

### Reputation

`adjustReputation(state, COUNTERPARTY.contractor, +2, 'contractor job honoured')` runs after a successful hire. `reputationAdjustedContractorCapacityPct` (contractor-capacity.ts:535) applies `0.8 + score/250` to the remaining pool, capped at the physically free crew-days. `get_reputation` exposes the score. Standing can raise or lower the usable share but cannot exceed the physical pool.

### Work-order settlement and the sentinel-id dead end

`hire_contractor` appends a synthetic **completed** work order with `machineId: 'CONTRACTOR'` and `operatorId: 'CONTRACTOR'` (hire-contractor.ts:1110-1157; same sentinel in `coop-system.ts#contractorBookingWorkOrder`).

`assertWorkOrders` (engine/state/invariants.ts:823-880) walks every work order and throws when:

- `order.machineId !== null` and no machine in `state.machinery.machines` has that id;
- `order.operatorId !== null`, is not `'W-owner'`, and no employed worker has that id.

There is no exemption for the `'CONTRACTOR'` sentinel in the invariant (grep confirms it appears only in `hire-contractor.ts`, `coop-system.ts`, `scheduler/index.ts`, `labor-system.ts`, `workforce.ts`, `labor-payroll.ts`). The dispatcher runs `assertStateInvariants(nextState)` after every mutation (dispatcher.ts:1618-1625), so an immediate contractor field job that returns this order should be rejected as `VALIDATION_ERROR`/`INVARIANT_VIOLATION` and the whole result (including the ledger posting) discarded.

No regression test exercises this at the session level: `tests/contractor-quote.test.ts` calls the handler directly (`invoke`), and `tests/unit/engine/implementation-gaps-closure.test.ts:270` uses `hire_contractor` through a session but only accepts `OK | CONTRACTOR_UNAVAILABLE` for `baling`, so the `OK` branch is the only one that would expose it. This must be confirmed by running that test under Bun before it is called a confirmed defect; source reading says the invariant rejects the sentinel.

## Verdict

- capacity guard: **guarded** (physical pool, capped by standing)
- scheduler substitution: **not implemented** (contractor work is handler-executed, not a scheduler resource)
- work-order settlement: **likely unguarded due to sentinel ids** (source-verified inconsistency, runtime unconfirmed)
