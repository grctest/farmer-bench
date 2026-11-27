# Stage 10 — Standing and reputation consequences

Stage verdict: **Partially functional**. Immediate hire +2 and cancellation −3 are live and next quotes read persisted standing; honoured future bookings never gain the +2, so the relationship-building half of the loop is incomplete.

Persona: fixed seed `farmbench`, `standard`, conventional field, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| `+2` on immediate hire once | `src/farmbench/tools/registry/machinery.ts#hire_contractor` :1392-1406 | source-verified |
| `−3` on cancellation once | `machinery.ts#cancel_contractor_booking` :1477-1492 | source-verified |
| Score persisted with reason, year/day, violations counters | `src/farmbench/engine/reputation.ts#adjustReputation` :119-151 | source-verified |
| Next quote reads persisted score | `machinery.ts#contractorContext` :120-130; `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` :385-400 | source-verified |
| Mapping 0→0.8, 50→1.0, 100→1.2 | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` :395 (`0.8 + score/250`) | source-verified |
| Honoured future booking has no `+2` | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` :402-515 | source-verified |
| Expired booking has no standing change | `coop-system.ts#settleDueContractorBookings` :425-447 | source-verified |
| Standing surfaced in observation and `get_contractor_market` | `src/farmbench/engine/observe-views.ts` :2362-2369; `machinery.ts#get_contractor_market` :877-878 | source-verified |
| Design intent: +2/−3, next-booking capacity, discoverable standing | `lat.md/machinery-labor.md#Contractor capacity` :43-47; `lat.md/engine-support.md` :45-47 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (action `hire_contractor`, phase `M/A/E`), `cancel_contractor_booking` (action `cancel_booking`, phase `M/A/E`), `get_contractor_market` (action `get_contractor_market`, phase `*`, publishes `contractorScore`). **Evidence: source-verified.**
- **Registration/availability predicate.** `machinery.ts#machineryToolEntries` orders 71.9, 72, 72.5; availability filters as in prior stages. **Evidence: source-verified.**
- **Handler.** `machinery.ts#hire_contractor` :1392-1406 (`adjustReputation(...,+2,'contractor job honoured')`), `#cancel_contractor_booking` :1477-1492 (`-3`), `#get_contractor_market` :877-878. **Evidence: source-verified.**
- **Engine mutation.** `state.reputation.counterparties['contractor']` score/violations/timestamps via `reputation.ts#adjustReputation` :132-150. No other counterparty is touched by the hire. **Evidence: source-verified.**
- **Scheduler/Night caller.** Night settlement of a due booking does not call `adjustReputation` (`coop-system.ts` :402-515). **Evidence: source-verified (CT-02).**
- **Persisted state + invariants.** Reputation is part of canonical state; `assertStateInvariants` checks bounded reputation via `invariants-community.ts` per `lat.md/invariants.md#Foundation and extra` :19-23. **Evidence: source-verified / committed-artifact.**
- **Observation/alert.** `get_contractor_market` publishes `contractorScore`; `buildObservation` publishes `reputation` rows (`observe-views.ts` :2362-2369) and `allowExternalLabor` :1749. **Evidence: source-verified.**
- **Ledger/NAV settlement.** Reputation is not itself a ledger account; it shapes future capacity and quotes only (`contractor-capacity.ts#contractorAdjustedRemainingPct` :327-340). **Evidence: source-verified.**
- **Exact source symbols.** `machinery.ts#hire_contractor#cancel_contractor_booking#get_contractor_market#adjustReputation`, `reputation.ts#adjustReputation`, `contractor-capacity.ts#reputationAdjustedContractorCapacityPct#contractorAdjustedRemainingPct`, `coop-system.ts#settleDueContractorBookings`, `observe-views.ts`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Score published by a read tool. |
| Reachable | Pass | Score derived only from prior tool mutations. |
| Executed | Partial | Immediate +2 and cancel −3 live; honour +2 on booked path dead (CT-02). |
| Effective | Partial | Capacity mapping correct but can inflate above physical pool (CT-09). |
| Observable/recoverable | Pass | Score and reputation band visible. |
| Settled/durable | Pass | Score persists across ticks/year boundary. |
| Repeatable/economical | Not verifiable | No authorized repeated-season probe. |

Findings: CT-02, CT-09 (see [findings-and-fixes.md](findings-and-fixes.md)).
