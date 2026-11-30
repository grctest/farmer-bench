# Stage 3 — Seed and refuge

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `refugeOrderGate`/`seedOrderRefugeCheck` ignore caller refuge attestations and use persisted refuge acres; next-morning delivery via `deliverDueInputOrders`. | src/farmbench/engine/input-market.ts#refugeOrderGate / #seedOrderRefugeCheck / #deliverDueInputOrders | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `order_input` (M/A/E) with catalog seed SKU, variety/seed-lot options, `refugeAcres`/`refugeTotalAcres`; `relicense_seed` (M/A/E).
- **Registration and availability predicate** — Input registry; seed inventory and licence prerequisites.
- **Handler** — Handler computes refuge requirement from persisted state; saved-trait licensing gated.
- **Engine mutation / Night caller** — Order delivery next morning via scheduled item.
- **Persisted state and invariants** — Inventory/license state validated at commit.
- **Observation/alert** — Missing seed/licence gives enabling tools.
- **Ledger/NAV settlement** — Seed cost posts once.
- **Exact source symbol / evidence class** — registry/inputs.ts#inputsToolEntries, engine/input-market.ts#refugeOrderGate, tools/registry-work-order-planting.ts#createPlantingWorkOrder — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
