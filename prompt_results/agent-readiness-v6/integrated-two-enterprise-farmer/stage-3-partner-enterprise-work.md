# Stage 3 — Partner enterprise work

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

Feed, water, care, health, planting, spraying, harvest and work orders for the second domain; `get_action_capacity`, qualification and whether one enterprise can starve the other.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | partner-domain work tools registered once. | source-verified |
| Reachable | Capacity and qualification prerequisites. | source-verified |
| Executed | `get_action_capacity` and scheduler bind qualified resources. | source-verified |
| Effective | Work and care mutate the partner domain; shared capacity contended. | source-verified |
| Observable/recoverable | Capacity/due-work readouts with enabling tools. | source-verified |
| Settled/durable | Work-order and care postings once. | source-verified |
| Repeatable/economical | Scheduler priority and carry-over across both domains. | source-verified |

## Complete trace

- **Public tool / action and schema:** livestock care/feed and crop plant/spray/harvest tools, scheduler tools.
- **Registration and availability predicate:** Domain and capacity prerequisites.
- **Handler:** Handlers mutate partner domain state and queue work orders.
- **Engine mutation:** `runScheduler` binds qualified resources; `capacityResourcesForState` shares capacity.
- **Scheduler / Night caller:** Canonical scheduler and Night systems.
- **Persisted state and invariants:** `assertStateInvariants` across both domains.
- **Observation / alert:** Capacity and due-work readouts.
- **Ledger / NAV / settlement:** Work cost posts once; both domains in NAV.

Exact source symbols: src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState; src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/tick.ts#runTick.

## Positive path

Run partner-domain work with available capacity; assert qualification and no starvation of the other domain.

## Negative / guard path

Schedule work with insufficient capacity; assert queue/activation path with no silent loss.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
