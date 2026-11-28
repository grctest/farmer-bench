# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_field_status`, `get_herd_status` or `get_apiary_quality`, `get_profit_levers`, `get_observation`; both domains, prerequisites, care/work deadlines and shared capacity.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | named status tools registered once. | source-verified |
| Reachable | reads provider-visible; domain presence prerequisites. | source-verified |
| Executed | handlers project persisted domain state. | source-verified |
| Effective | `activeDomains` reports both domains; capacity readouts derive from state. | source-verified |
| Observable/recoverable | care/work deadlines and enabling tools observable. | source-verified |
| Settled/durable | read-only; NAV via separate read. | source-verified |
| Repeatable/economical | read-only and repeatable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_field_status`, `get_herd_status`, `get_apiary_quality`, `get_profit_levers`, `get_observation`.
- **Registration and availability predicate:** Reads phase `'*'`; domain presence gates mutation names.
- **Handler:** Handlers project field/herd/apiary state.
- **Engine mutation:** None.
- **Scheduler / Night caller:** Read-only; canonical `runTick` advances both domains.
- **Persisted state and invariants:** `assertStateInvariants` holds for coexisting domains.
- **Observation / alert:** `buildObservation` discloses both domains and capacity.
- **Ledger / NAV / settlement:** Read-only; combined NAV via `scoreFarmRun`.

Exact source symbols: src/farmbench/engine/active-domains.ts#activeDomains; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path

Read both domains' status, deadlines and shared capacity before starting the seam.

## Negative / guard path

Confirm a missing partner domain cannot silently appear in capacity readouts.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
