# Stage 2 — Establishment

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Only published forage ids establish a hay stand; `FORAGE_CROPS` is the authority, not assumed universal support. | src/farmbench/engine/forage.ts#FORAGE_CROPS; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `order_input`, `plant_field` for an eligible forage crop.
- **Registration and availability predicate** — Seed delivery, field eligibility and active work-order binding gate planting.
- **Handler** — `applyCropWorkOrderCompletion` establishes stand; eligibility checked against `FORAGE_CROPS`.
- **Engine mutation / Night caller** — Planting work order settles via scheduler completion.
- **Persisted state and invariants** — Seed cost posts once; field seams validated.
- **Observation/alert** — `get_field_status` shows stand and pending inputs with enabling tools.
- **Ledger/NAV settlement** — Seed cost posted once.
- **Exact source symbol / evidence class** — tools/registry-work-order-planting.ts, engine/crop-completion.ts#applyCropWorkOrderCompletion, engine/forage.ts#FORAGE_CROPS — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
