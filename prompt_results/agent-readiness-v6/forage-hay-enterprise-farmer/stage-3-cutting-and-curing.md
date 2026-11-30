# Stage 3 — Cutting and curing

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `applyForageWorkOrderCompletion` writes windrow state; `advanceForageNight` cures from seeded weather with rain/moisture/quality changes. | src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion / #advanceForageNight | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `manage_forage action=schedule operation=mow_forage`, then `rake_forage`.
- **Registration and availability predicate** — Scheduling requires forage field plan and qualified capacity; blocked work names `manage_forage`.
- **Handler** — Completion writes windrow state; Night cures windrows from seeded weather.
- **Engine mutation / Night caller** — `advanceForageNight` called from `labor-system.ts`.
- **Persisted state and invariants** — Windrow state validated; no double advancement.
- **Observation/alert** — Blocked mow/rake returns actionable notices with enabling tool.
- **Ledger/NAV settlement** — No cash posting in this stage.
- **Exact source symbol / evidence class** — engine/forage.ts#applyForageWorkOrderCompletion / #advanceForageNight, engine/labor-system.ts — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
