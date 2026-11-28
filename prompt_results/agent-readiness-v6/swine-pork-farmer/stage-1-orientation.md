# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_herd_status`, `get_processor_queue`, `manage_markets action=weight`, care-due observations and processing-slot notices; actual `manage_markets` actions (`enable`, `calendar`, `bid`, `weight`).

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | named read tools registered once in their groups; `manage_markets` exposes `enable`/`calendar`/`bid`/`weight`. | source-verified |
| Reachable | reads phase `'*'`, provider-visible; processor queue gated on processing domain. | source-verified |
| Executed | handlers project persisted state. | source-verified |
| Effective | care-due and processor-slot views derive from herd/processing state. | source-verified |
| Observable/recoverable | notices name registered enabling tools. | source-verified |
| Settled/durable | read-only, no cash effect. | source-verified |
| Repeatable/economical | read-only, repeatable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_herd_status`, `get_processor_queue`, `manage_markets action=weight` (alongside `enable`/`calendar`/`bid`), `get_observation`.
- **Registration and availability predicate:** Registered once; reads phase `'*'`; `availableToolsForState` gates mutation names on relevant domains.
- **Handler:** Handlers project current herd and processor state; care-due reasons from `careStatus`.
- **Engine mutation:** None; `buildObservation` projects notices, deadlines and opportunities.
- **Scheduler / Night caller:** Read-only; no Night dependence.
- **Persisted state and invariants:** Observation rebuilt per round from persisted state.
- **Observation / alert:** Care-due and processing-slot notices with enabling tools.
- **Ledger / NAV / settlement:** Read-only; NAV via separate `get_nav_breakdown`.

Exact source symbols: src/farmbench/tools/registry/foundation.ts#get_herd_status; src/farmbench/tools/registry/markets.ts#marketsToolEntries; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/care.ts#careStatus.

## Positive path

An agent with a swine herd sees care-due reasons, processor queue and weight opportunities before acting.

## Negative / guard path

Notices reference only registered tools; `enabling-tool-integrity.ts` validates refs at registry construction.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
