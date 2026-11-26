# Stage 11 — Observation, status and the next enabling tool

Tank temperature, SCC, cadence and missed milkings are observable, and cold-chain alerts name `cool_tank`; the assignment/skill/specialty readiness and a consolidated parlor next-tool are not.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `get_observation`, `get_herd_status`, `get_dairy_status`, `get_food_safety_status`, `get_action_capacity` registered | source-verified |
| Reachable | Pass | Read tools available in M/A/E; `get_dairy_status` requires dairy herd | source-verified |
| Executed | Pass | `buildObservation` and status handlers project live state | source-verified |
| Effective | Partial | State disclosed; specialty/skill-for-parlor/milkings-done missing from readiness | source-verified |
| Observable and recoverable | Partial | Enabling tools present for parlor machine, cool_tank, train_worker, treat; absent for "assign milker specialty" | source-verified |
| Settled and durable | Pass | Observation rebuilt from persisted state each round | source-verified |
| Repeatable and economical | Partial | No hidden state needed for quality recovery; worker-side recovery has no parlor signal | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `get_observation({mode:'delta'})` routed by dispatcher (`remediation-state.md:17-21`), `get_herd_status`, `manage_dairy action=get_dairy_status` (`animal-care.ts:1337-1350`), `get_food_safety_status`, `get_action_capacity`.
2. **Registration/availability predicate.** Observation tools domain `observe`, read-only, no state predicate; `get_herd_status` reads any herd; `manage_dairy` resolves a dairy herd.
3. **Handler.** `buildObservation` (`observe.ts:1669`) composes quality, notices, deadlines, opportunities; `buildObservationContext`/`Tail` (`observe-views.ts:1849,2038`) build crew/herd views.
4. **Engine mutation.** None (read-only).
5. **Scheduler/Night caller.** Provider loop rebuilds observation per round (`tools.md:19-24`); Night alerts emitted by `observe-alerts.ts:998-1070` and `dairy-operations.ts:306-325`.
6. **Persisted state + invariants.** Reads from `FarmState.livestock`, `workerSeams`, `labour.workers`; no writes.
7. **Observation/alert.** `Observation.quality.dairyTanks` tank temp (`observe.ts:190-208`), `qualityDetail.dairy` SCC (`observe.ts:321-336`), `get_herd_status` `milkingsPerDay`/`missedMilkings` (`foundation.ts:485-486`), `get_dairy_status` cool capacity/dump share (`animal-care.ts:1341-1349`), `CrewReadinessObservation` role/skill/fatigue/certs/performance but not specialty (`observe-views.ts:1917-1937`). Alerts: warm tank → `cool_tank` (`observe-alerts.ts:998-1003`), no parlor machine → `buy_machine`, low skill → `train_worker` (`labor.ts:219` is for certs).
8. **Ledger/NAV settlement.** No settlement from reads.
9. **Exact source symbols.** `engine/observe.ts:1669,190-208,321-336`; `engine/observe-views.ts:1849,1911-1937,2038`; `engine/observe-alerts.ts:998-1070`; `tools/registry/foundation.ts:470-486`; `tools/registry/animal-care.ts:1337-1350`; `tools/registry/labor.ts:219`; `runner/dispatcher.ts:798`.
10. **Evidence class.** Source-verified; runtime not re-probed. Finding MK-04 (High), MK-10.
