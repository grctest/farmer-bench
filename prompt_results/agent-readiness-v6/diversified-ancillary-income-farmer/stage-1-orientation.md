# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`; offerings, sites/digesters, policy prerequisites, capital needs and decommissioning liabilities.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | status reads registered once in their groups. | source-verified |
| Reachable | reads provider-visible; diversification state prerequisites. | source-verified |
| Executed | handlers project persisted diversified state. | source-verified |
| Effective | capital/liability readouts derive from ledger and state. | source-verified |
| Observable/recoverable | obligations and liabilities observable before investment. | source-verified |
| Settled/durable | read-only; NAV via separate read. | source-verified |
| Repeatable/economical | read-only and repeatable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`.
- **Registration and availability predicate:** Reads phase `'*'`; finance/enterprise domains.
- **Handler:** Handlers project diversified state and policy status.
- **Engine mutation:** None.
- **Scheduler / Night caller:** Read-only; settlement tools/ Night callers are separate.
- **Persisted state and invariants:** `assertDiversifiedState` validates records.
- **Observation / alert:** Offerings, sites and liabilities observable.
- **Ledger / NAV / settlement:** Read-only; NAV buckets via `computeDetailedNav`.

Exact source symbols: src/farmbench/tools/registry/diversification.ts#diversificationToolEntries; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState.

## Positive path

Read offerings, non-crop policy, power status, obligations and liabilities before investing.

## Negative / guard path

Confirm a missing active policy blocks agritourism without hidden state.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
