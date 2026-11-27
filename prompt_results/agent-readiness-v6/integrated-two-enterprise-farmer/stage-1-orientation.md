# Stage 1 — Orientation

Stage verdict: **Fully functional by source**.

## Scope

`get_field_status`, `get_herd_status`/`get_apiary_quality`, `get_profit_levers`, `get_observation`; both domains, prerequisites, deadlines, shared capacity.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_field_status`, `get_herd_status`/`get_apiary_quality`, `get_profit_levers`, `get_observation`; both domains, prerequisites, deadlines, shared capacity. | source-verified |
| Reachable | Field status (observability.ts:435), herd status (foundation.ts:112), apiary quality (foundation.ts:136), profit levers (profit-levers.ts:20). | source-verified |
| Executed | Registered once each; reads are provider-visible and phase `'*'` or M/A/E. | source-verified |
| Effective | Views derive from field/herd/apiary state; pollination and cover-day readouts are in `observe-views.ts`. | source-verified |
| Observable/recoverable | Care due, pollination need and forage cover days are observable before work is committed. | source-verified |
| Settled/durable | No ledger write from reads. | source-verified |
| Repeatable/economical | Read field cover, herd needs and shared capacity before starting the paired loop. / A missing partner domain is reported as absent rather than silently assumed present. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_field_status`, `get_herd_status`/`get_apiary_quality`, `get_profit_levers`, `get_observation`; both domains, prerequisites, deadlines, shared capacity.
- **Registration and availability predicate:** Field status (observability.ts:435), herd status (foundation.ts:112), apiary quality (foundation.ts:136), profit levers (profit-levers.ts:20).
- **Handler:** Registered once each; reads are provider-visible and phase `'*'` or M/A/E.
- **Engine mutation:** Views derive from field/herd/apiary state; pollination and cover-day readouts are in `observe-views.ts`.
- **Scheduler / Night caller:** No mutation; capacity view comes from `capacityResourcesForState`.
- **Persisted state and invariants:** Both domains coexist in `FarmState` and pass `assertStateInvariants`.
- **Observation / alert:** Care due, pollination need and forage cover days are observable before work is committed.
- **Ledger / NAV / settlement:** No ledger write from reads.

Exact source symbols: src/farmbench/tools/registry/observability.ts; src/farmbench/tools/registry/foundation.ts; src/farmbench/engine/observe-views.ts; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState.

## Positive path

Read field cover, herd needs and shared capacity before starting the paired loop.

## Negative / guard path

A missing partner domain is reported as absent rather than silently assumed present.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
