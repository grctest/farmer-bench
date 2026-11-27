# Stage 13 — Event-driven equity and patronage durability

**Verdict: Partially functional.** Night sweeps mutate persisted equity/cash on their due days and year keys prevent duplicate patronage/failure write-downs, but there is no event-driven capital call or co-op failure, and the 4.2 km neighbour distance has no economic effect.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| Capital-call events mutate persisted equity/cash on next tick | source-verified (partial) | `settleDueCoopCapitalCalls` posts on matching due day in Night (`coop-system.ts:56-154`, `lending-night.ts:103`); no event schedules such a call | Executed / partial (OB-CR-04) |
| Patronage events mutate persisted equity/cash on next tick | source-verified | `patronageNight` at day 365 posts cash and equity and sets `lastPatronageYearIndex` (`transfers-night.ts:51-127`) | Executed / pass (but double-credits, OB-CR-01) |
| `get_community` reflects updated co-op standing | source-verified (false) | `communityReport` reads `neighbours[].standing` (`community.ts:263-297`); co-op equity/standing mutations never write that field | Observable / fail (OB-CR-05) |
| 4.2 km makes `neighbour-coop` a real nearby neighbour distinct from `npc-prairie` | source-verified (partial) | `neighbours.json` distance 4.2 km north; `findNeighbour` unique; `npc-prairie` separate competitor catalog. But `HAUL_DISTANCE_KM.coop_contract = 28` km (`logistics.ts:95`) and no co-op economics use 4.2 km | Effective / partial (OB-CR-07) |
| Equity and call history carry across year boundary without reset or duplication | source-verified (structural) / runtime not re-probed | `coop` persisted fields (`state/types.ts:238-244`); `lastPatronageYearIndex` and `coop_failure_written:<year>` guards (`transfers-night.ts:53`, `coop-system.ts:170-171`); deferral counters keyed by scheduled id | Settled / partial |
| Event catalog contains co-op capital call / failure events | source-verified (false) | No `coop` reference in `catalog/data/events` or `engine/events.ts`; both failures are member-triggered tools (`finance.ts:1464`, `:1359`) | Reachable / fail (OB-CR-08) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `schedule_coop_capital_call` (`callPct`, `dueDay`, `dueYearIndex`), `coop_capital_call`, `deliver_to_coop`, `record_coop_failure`, `get_community`, `get_coop_equity`, `get_reputation`.
2. **Registration/availability predicate.** `financeToolEntries`/`communityToolEntries`; `TOOL_REGISTRY` duplicate check (`registry.ts:434`); phase `M/A/E`.
3. **Handler.** `schedule_coop_capital_call` appends a `COOP_CAPITAL_CALL_KIND` item with collision-avoiding id (`finance.ts:1424-1445`); `deliver_to_coop` posts patronage and equity; `record_coop_failure` appends `coop_failure:<year>`.
4. **Engine mutation.** Night call sweep credits `coop_equity` asset and increments `coop.equityCents`/`capitalCallCents` (`coop-system.ts:132-139`); patronage Night credits cash/equity and sets year guard; failure write-down zeroes both ledger asset and state equity (`coop-system.ts:205-226`).
5. **Scheduler/Night caller.** `settlementSweepsNight` runs calls then failure write-down (`lending-night.ts:103-104`); `patronageNight` runs at day 365 in the finance-system Night composition; `runTick` (`engine/tick.ts#runTick`) advances the phase clock.
6. **Persisted state + invariants.** `coop.equityCents`, `cashPatronageCents`, `lastPatronageYearIndex`, `capitalCallCents`, `membershipShares`, `programsState` keys, `notices`. `assertStateInvariants` has no co-op assertion.
7. **Observation/alert.** `COOP_CAPITAL_CALL`, `COOP_CAPITAL_CALL_DEFERRED`, `COOP_PATRONAGE`, `COOP_FAILURE` notices; `get_community` neighbour view; `get_coop_equity` value view.
8. **Ledger/NAV settlement.** Cash from `accountBalanceCents`, co-op equity valued at haircut in `scoreFarmRun` (`scoring.ts:150-151`).
9. **Exact source symbols.** `engine/coop-system.ts#settleDueCoopCapitalCalls`, `#writeDownCoopFailure`, `#COOP_FAILURE_PREFIX`, `#COOP_FAILURE_WRITTEN_PREFIX`, `engine/finance/transfers-night.ts#patronageNight`, `engine/community.ts#communityReport`, `tools/registry/logistics.ts#HAUL_DISTANCE_KM` (module-local constant at `:95`), `engine/tick.ts#runTick`.
10. **Evidence class.** Source-verified for structure and guards; runtime not re-probed.

## Stage conclusion

Night sweeps durably mutate equity and cash and use year guards to avoid duplicate patronage/failure write-downs, but the world never initiates a call or a failure: both are agent-authored tools. `get_community` cannot reflect co-op standing changes, and the 4.2 km proximity is catalog-only.
