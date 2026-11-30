# Stage 4 — Precision water

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `setVariableIrrigation` persists per-zone multipliers; paired fertigation legs share activation/rollback; but VRI depth divides by acreage while charges use full applied mm (F27-01). | src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation; src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `set_variable_irrigation` (M/A/E), `schedule_fertigation` (M/A/E).
- **Registration and availability predicate** — Zone multipliers bounded; fertilizer inventory/cash prerequisites; paired leg activation.
- **Handler** — `setVariableIrrigation` persists zone maps; `settleVariableIrrigation` computes zone depths on completion.
- **Engine mutation / Night caller** — Fertilizer and irrigation work orders activate together with rollback.
- **Persisted state and invariants** — Zone state validated; caller maps cannot fabricate hidden moisture.
- **Observation/alert** — Sensor uncertainty published; enabling tools on failure.
- **Ledger/NAV settlement** — Rights/energy charged once (full applied mm).
- **Exact source symbol / evidence class** — engine/variable-irrigation.ts#settleVariableIrrigation, tools/registry-work-orders.ts#createFertilizerWorkOrder — source-verified

## Stage verdict

Partially functional: pairing/rollback sound, but the VRI depth formula under-waters zoned fields.

## Findings touching this stage

- **F27-01 (High):** `zoneMm = appliedMm * zoneAcres / totalAcres` while charges use full `appliedMm`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Historical stage analysis above is retained; no runtime probe was run.
