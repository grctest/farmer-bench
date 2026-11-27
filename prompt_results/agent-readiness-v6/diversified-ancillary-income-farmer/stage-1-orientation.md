# Stage 1 — Orientation

Stage verdict: **Fully functional by source**.

## Scope

`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`. | source-verified |
| Reachable | Enterprise status (diversification.ts:488), non-crop insurance (insurance.ts:730), NAV (observability.ts:1251), power (operations.ts:996). | source-verified |
| Executed | Registered once each, phase `'*'` or M/A/E; power-export alias is disclosed in results. | source-verified |
| Effective | Views derive from diversified state, policies, payables and structures. | source-verified |
| Observable/recoverable | Published offerings, sites/digesters and decommission liabilities are observable before investment. | source-verified |
| Settled/durable | No ledger write from reads. | source-verified |
| Repeatable/economical | Read offerings, current sites, policy state and NAV before committing capital. / A missing non-crop policy is reported by `get_non_crop_insurance` rather than assumed active. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`.
- **Registration and availability predicate:** Enterprise status (diversification.ts:488), non-crop insurance (insurance.ts:730), NAV (observability.ts:1251), power (operations.ts:996).
- **Handler:** Registered once each, phase `'*'` or M/A/E; power-export alias is disclosed in results.
- **Engine mutation:** Views derive from diversified state, policies, payables and structures.
- **Scheduler / Night caller:** No mutation; obligations come from `upcomingObligationItems`.
- **Persisted state and invariants:** Diversified seams pass `assertDiversifiedState` and expansion invariants.
- **Observation / alert:** Published offerings, sites/digesters and decommission liabilities are observable before investment.
- **Ledger / NAV / settlement:** No ledger write from reads.

Exact source symbols: src/farmbench/tools/registry/diversification.ts#diversificationToolEntries; src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS; src/farmbench/engine/observe-views.ts; src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState.

## Positive path

Read offerings, current sites, policy state and NAV before committing capital.

## Negative / guard path

A missing non-crop policy is reported by `get_non_crop_insurance` rather than assumed active.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
