# Stage 8 — Performance, coaching and autonomy

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify the agent can see standing, equity, calls outstanding and a next enabling action; consistent delivery and paid calls measurably improve standing and terms; the co-op's autonomy (accept, reject, call, penalise) is simulated; a defaulted member does not silently recover.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified (COOP-H1, COOP-N3) |
| Observable and recoverable | Partial | source-verified (COOP-H1) |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_community`, `get_reputation`, `get_coop_equity`, `get_upcoming_obligations`, `get_market_standing`, plus observation (`buildObservation`) surface standing, equity, capitalCallCents, calls outstanding and enabling tools.
- **Registration and availability predicate.** All read tools admitted, `phase: '*'` for community/reputation reads; co-op mutations `M/A/E`; no hidden predicates.
- **Handler.** `observe.ts#buildObservation` `coop` block computes `preferredTool` from state: `pay_coop_call` if a `coop_call_default:` marker exists, else `join_coop` during cooldown, else `schedule_coop_capital_call` if a call is due, else `deliver_to_coop`; `prerequisite` text explains the next step, and `validateRegisteredToolReference` fails closed to `deliver_to_coop` if the preferred tool is not registered.
- **Engine mutation (autonomy).** Accept: `deliver_to_coop` gates (standing, safety, capacity, crop/slot where wired) and settles. Reject: specific codes with `enablingTool`. Call: `scheduleEngineCoopCapitalCall` is world-authored on day 30 (not member-authored). Penalise: `#applyCoopCallDefault`, `#writeDownCoopFailure`, `#applyDeliveryWindowMisses`; standing positive on on-time delivery via `mirrorNeighbourStanding`.
- **Scheduler/Night caller.** `lending-night.ts#settlementSweepsNight`, `market-system.ts#applyDeliveryWindowMisses`, `transfers-night.ts#patronageNight`.
- **Persisted state and invariants.** Standing/equity/call markers persisted; `assertCoopState` guards reconciliation.
- **Observation/alert.** `observe-alerts.ts` enabling-tool map for co-op codes; notices with `NOTICE-COOP-*` ids; `get_upcoming_obligations` payable wall.
- **Ledger/NAV settlement.** Same as stages 4/6.
- **Exact source symbols.** `observe.ts#buildObservation` lines 4527–4582, `#validateRegisteredToolReference`; `observe-alerts.ts` co-op enabling map; `coop-system.ts#applyCoopCallDefault`, `#writeDownCoopFailure`; `market-system.ts#applyDeliveryWindowMisses`; `tools/registry/finance.ts#pay_coop_call`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Standing/equity/calls/next action visible | source-verified | `observe.ts#buildObservation` coop block; read tools | Confirmed |
| Consistent delivery improves standing | source-verified | `deliveryWindowStandingDelta(0) = +2` via `mirrorNeighbourStanding` | Confirmed |
| Paid calls improve standing/terms | source-verified | `pay_coop_call` restores equity only; standing scar intentionally kept | Refuted (COOP-N3) |
| Co-op autonomy simulated | source-verified | accept/reject/call/penalise paths above | Confirmed |
| Defaulted member does not silently recover | source-verified | default markers + standing scar persist; no auto-reset | Confirmed |
| Standing shown is the premium credential | source-verified | observation uses blended buyer score, premium uses neighbour band | Refuted (COOP-H1) |

## Findings

- COOP-H1 (High) — coaching uses the wrong standing authority.
- COOP-N3 (Low) — paying a defaulted call does not restore standing.

## Verdict

**Partially functional.** Autonomy and observability are implemented, but the coaching signal diverges from the premium authority and the recovery loop for standing is incomplete.
