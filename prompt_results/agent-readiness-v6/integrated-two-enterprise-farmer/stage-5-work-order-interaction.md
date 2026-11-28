# Stage 5 — Work-order interaction

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

Competing `plant_field`, `harvest_field`, forage and livestock chores; activation, scheduler priority, preemption, carry-over, pause/resume and overdue auto-cancel without losing an enterprise's work.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | field-work and scheduler tools registered once. | source-verified |
| Reachable | Field/capacity prerequisites; pause/resume conditions. | source-verified |
| Executed | `runScheduler` activates orders; `autoResumeDecision` handles carry-over. | source-verified |
| Effective | Shared resource contention resolved; queued activation works. | source-verified |
| Observable/recoverable | Work-order status and resume conditions observable. | source-verified |
| Settled/durable | Carry-over costs post once; orders persist across ticks. | source-verified |
| Repeatable/economical | Overdue auto-cancel non-destructive; both domains' work preserved. | source-verified |

## Complete trace

- **Public tool / action and schema:** `plant_field`, `harvest_field`, forage work, scheduler activation/pause/resume tools.
- **Registration and availability predicate:** `fieldWorkToolEntries`, `schedulerToolEntries`; capacity/field prerequisites.
- **Handler:** Scheduler handlers create/activate/resume work orders.
- **Engine mutation:** `runScheduler` binds resources; `autoResumeDecision` resumes/cancels.
- **Scheduler / Night caller:** Canonical scheduler and Night composer.
- **Persisted state and invariants:** `assertStateInvariants` holds across orders.
- **Observation / alert:** Work-order status and enabling tools.
- **Ledger / NAV / settlement:** Work cost posts once.

Exact source symbols: src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState; src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries; src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries.

## Positive path

Queue competing orders and confirm scheduler activation, priority and carry-over preserve both domains' work.

## Negative / guard path

Pause an order across a phase change; assert resume via `autoResumeDecision` with no silent work loss.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
