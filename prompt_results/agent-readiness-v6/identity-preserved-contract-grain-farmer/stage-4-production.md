# Stage 4 — Production

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `barleyProteinPctFromNitrogen`, `get_malting_n_guidance`, label gates and `manage_sprayer` cleanout evidence feed stage-N and hygiene. | src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen; src/farmbench/engine/crop-operations.ts#applySprayWorkOrder | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `plant_field` (*) with `contractId`, real `seedLotId`, machine/operator; `fertilise_field`; `get_malting_n_guidance`; `spray_field`, `manage_sprayer register|clean|status`.
- **Registration and availability predicate** — Planting/spray work orders bind qualified resources or queue.
- **Handler** — Completion consumes bound seed inventory and writes protein inputs and cleanout evidence.
- **Engine mutation / Night caller** — Work orders settle via scheduler completion.
- **Persisted state and invariants** — Seed/chemical postings balanced; field seams validated.
- **Observation/alert** — Guidance and enabling tools published.
- **Ledger/NAV settlement** — Input costs posted once.
- **Exact source symbol / evidence class** — tools/registry-work-order-planting.ts#createPlantingWorkOrder, tools/registry-work-orders.ts#createSprayWorkOrder, engine/crop-completion.ts#applyCropWorkOrderCompletion — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
