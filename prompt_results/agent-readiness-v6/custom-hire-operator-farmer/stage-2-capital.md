# Stage 2 — Capital

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Acquisition lead times, financing, fuel delivery/reserves, parts/bay gates and Night maintenance execution are wired. | src/farmbench/engine/equipment-acquisition.ts#buyMachine; src/farmbench/engine/shop.ts#completeRepairJob; src/farmbench/engine/machinery.ts#applyMachineWear | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `buy_machine`/`lease_machine` (M/A/E), `refuel`, `schedule_maintenance` (E), `repair_machine`, `manage_shop due|order|open|complete|status`.
- **Registration and availability predicate** — Machinery/shop registry with cash and parts prerequisites.
- **Handler** — Handlers post acquisitions, fuel and repair jobs.
- **Engine mutation / Night caller** — Shop/repair jobs execute in Night service passes.
- **Persisted state and invariants** — Machine state validated at commit; capacity resources bound.
- **Observation/alert** — Maintenance due dates published with enabling tools.
- **Ledger/NAV settlement** — Acquisition/fuel costs posted once.
- **Exact source symbol / evidence class** — registry/machinery.ts, registry/shop.ts, engine/shop.ts#completeRepairJob, engine/machinery.ts#applyMachineWear, engine/scheduler/capacity.ts#capacityResourcesForState — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
