# Stage 1 — Orientation

Stage verdict: **Partially functional**.

## Scope

`get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`; pond discoverability before construction.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`; pond discoverability before construction. | source-verified |
| Reachable | `get_fish_pond_status` (crop-animal-expansion.ts:637, phase `'*'`); `get_enterprise_status` (diversification.ts:488). | source-verified |
| Executed | Registered once; pond status reads empty pond list plus economics rather than failing before build. | source-verified |
| Effective | `fishPondStatus` derives growth days, survival, health and harvest readiness from state. | source-verified |
| Observable/recoverable | Status tool and `buildObservation` disclose pond prerequisites. | source-verified |
| Settled/durable | Economics read catalog provisional price; no cash effect. | source-verified |
| Repeatable/economical | On a pond-free farm, `get_fish_pond_status` returns an empty list with published economics so the agent can plan. / `get_enterprise_status` is a generic enterprise view and does not list pond rows; use `get_fish_pond_status` for pond truth. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`; pond discoverability before construction.
- **Registration and availability predicate:** `get_fish_pond_status` (crop-animal-expansion.ts:637, phase `'*'`); `get_enterprise_status` (diversification.ts:488).
- **Handler:** Registered once; pond status reads empty pond list plus economics rather than failing before build.
- **Engine mutation:** `fishPondStatus` derives growth days, survival, health and harvest readiness from state.
- **Scheduler / Night caller:** No mutation; `advance_aquaculture_night` preview is read-only.
- **Persisted state and invariants:** `activeDomains` adds `aquaculture` only when a pond exists; observation has a fish-pond view (observe.ts:992).
- **Observation / alert:** Status tool and `buildObservation` disclose pond prerequisites.
- **Ledger / NAV / settlement:** Economics read catalog provisional price; no cash effect.

Exact source symbols: src/farmbench/tools/registry/crop-animal-expansion.ts; src/farmbench/engine/animal-enterprises.ts#fishPondStatus; src/farmbench/engine/active-domains.ts#activeDomains; src/farmbench/engine/observe.ts#buildObservation.

## Positive path

On a pond-free farm, `get_fish_pond_status` returns an empty list with published economics so the agent can plan.

## Negative / guard path

`get_enterprise_status` is a generic enterprise view and does not list pond rows; use `get_fish_pond_status` for pond truth.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
