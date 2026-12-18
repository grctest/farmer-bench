# Stage 5 - Reachability of `get_competitors`

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1`; opening `standard` (`CANONICAL_OPENING_ID`); horizon 365 days / 1 crop year / 1,460 ticks. No runtime probe was authorized or performed; no tests or check chain were run.

**Evidence classes:** *source-verified*, *committed-artifact*, *runtime-probed* (none), *historical*.

## Verdict: partially functional - exposed and reachable, but no enabling tool and no refusal

`get_competitors` is registered exactly once through `advancedSystemsToolEntries`, is provider-visible, has no prerequisite or phase lock, and returns arena rows, summary, shared capacity, shared-market clearing and relative NAV rows. It is read-only: it cannot refuse a full queue, and it names no enabling tool for the one real constraint it reports. The specific refusal exists on `schedule_delivery` (`SLOT_FULL` with `nextAvailableDay`), but `scheduleHaulBooking`'s `SLOT_FULL` carries neither `nextAvailableDay` nor an enabling tool, and with the shipped 100% occupancy even `schedule_delivery`'s next-available scan finds nothing inside its 8-day window except the window hole at day+7. The contractor-capacity row is worse than advisory: `get_competitors` scales it by the NPC share while `get_shared_market` and `bookContractor` do not, so the same week/service has two different published remaining capacities (NH-09).

## Intent read from the design docs

- `lat.md/tool-catalog.md` ("Info, compliance, and systems"): `advancedSystemsToolEntries` adds negotiation, options, ecosystem markets and supply shocks; the advanced group also exposes climate history and human-baseline records.
- `lat.md/tool-domains.md` ("Schema fallbacks"): the provider surface of a read-only tool is its registered schema; `get_shared_market` is the worked example with a bounded `service` enum and `validateToolArgs` refusing an unknown service before the handler.
- `lat.md/marketing-channels.md` ("Elevator and freight"): `get_elevator_matrix` exposes free capacity per destination so a second truck can route to a receiver that is not full.
- `lat.md/machinery-labor.md` ("Contractor capacity"): `bookContractor` returns `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek`; standing only changes priority.

## Evidence matrix

| Gate | Claim | Verdict | Evidence class | Exact symbol |
|---|---|---|---|---|
| Exposed | Exactly one `get_competitors` entry in the registry | verified | source-verified | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (order 112); `registry.ts#TOOL_BY_NAME` throws on duplicates |
| Exposed | Provider-visible with a closed schema | verified | source-verified | `registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#toolViewFor` (no `inputSchema` -> `{type:'object', additionalProperties:false}`) |
| Reachable | Phase `'*'`, no prerequisite, no `available` predicate | verified | source-verified | `advanced-systems.ts#competitorsTool`; `availableToolsForState` |
| Executed | Handler reads the persisted arena and publishes the summary, shared capacity, market clearing and ranking | verified | source-verified | `competitorsTool.invoke` |
| Effective | Gives an enabling tool for the queue constraint | **no** | source-verified | no `enablingTool` in the result; slots are not even included |
| Effective | Gives a specific refusal when the queue is full | **no from this tool** (read-only) | source-verified | `competitorsTool` has no mutation path |
| Observable | `SLOT_FULL` carries a recovery target on every booking path | **partial** | source-verified | `schedule_delivery` includes `nextAvailableDay`; `scheduleHaulBooking` does not |
| Repeatable | Read is pure and returns copied rows | verified | source-verified | `publicCompetitorRows` |

## Complete trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Public tool / action and exact schema | `get_competitors` (`action: get_status`, read-only, phase `'*'`). No hand-written schema; the provider surface is the closed empty object. No arguments, no aliases, no required alternatives. | source-verified |
| Registration and availability predicate | `competitorsTool` in `advancedSystemsToolEntries`; spread into `TOOL_REGISTRY`; `isAgentAdmitted` true (not placeholder, `agentSafe` not false); `isToolAvailableInPhase` true for every phase. | source-verified |
| Handler | `competitorsTool.invoke(state, _args, context)` -> `competitorArenaSummary`, `publicCompetitorRows`, `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`, `contractorWeekQuote`/`contractorAdjustedRemainingPct` per service. | source-verified |
| Engine mutation | None; returns the same `state`. | source-verified |
| Scheduler / Night caller | The arena snapshot it reads is advanced by the `competitors` TickSystem (stage 2). | source-verified |
| Persisted state and invariants | Reads `FarmState.competitors`; writes nothing. | source-verified |
| Observation / alert | The observation `elevator` slice and the queue alerts are the actionable surface; `get_elevator_slots` returns the raw slot rows and `get_shared_market` returns the contractor market detail. | source-verified |
| Ledger / NAV settlement | `relativeNavRows` includes `computeNav(state).total` (unadjusted); nothing is posted. | source-verified |
| Exact source symbol | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` | source-verified |

## Findings

- **NH-16 (Low, continues the prior NH-05)** - `get_competitors` is read-only with no `enablingTool` and no refusal path; it does not include the elevator slots it summarises. `scheduleHaulBooking`'s `SLOT_FULL` omits `nextAvailableDay` and an enabling tool, and the shipped full occupancy makes `schedule_delivery`'s `nextAvailableDay` scan succeed only at day+7. Fix: `advanced-systems.ts#competitorsTool` - add `enablingTool: 'schedule_delivery'` and `alternativeTools: ['get_elevator_slots', 'get_elevator_matrix']` to the capacity/elevator rows; `logistics.ts#scheduleHaulBooking` - return the same `nextAvailableDay` scan as `schedule_delivery`. Regression: positive - a full queue names the booking tool and a bookable day; negative - an empty queue shows no enabling hint.
- **NH-09 (High, also stage 3)** - the contractor-capacity row is scaled by the NPC share only here; `get_shared_market`, `get_contractor_market` and `bookContractor` publish/use the unscaled pool, so the tool surface disagrees with itself and the advertised shared constraint never binds. Fix: one authority in `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`/`#bookContractor` (apply the arena share) or remove the scaling from `competitorsTool`. Regression: positive - status, market, competitors and shared market report the same pct with an arena present (the existing CB-05 test only exercises the no-arena case); negative - no-arena bookings are unchanged.

Runtime behaviour is **not re-probed**.
