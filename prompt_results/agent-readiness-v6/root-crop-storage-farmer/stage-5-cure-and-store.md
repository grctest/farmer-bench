# Stage 5 — Cure and store

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Night `advanceStoredCropQuality` applies the clamp multiplier, but the condition is caller-declared (default `protected`) with no protection-specific gate (F24-01). | src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER / #advanceStoredCropQuality | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `build_root_storage`, `store_root_crop`.
- **Registration and availability predicate** — Catalog profile `handling_class=root`, root weight unit, curing record and capacity gate storage.
- **Handler** — `findOrCreateRootStructure` creates structure; `store_root_crop` persists caller clamp condition on `storageQuality`.
- **Engine mutation / Night caller** — `advanceStoredCropQuality` runs Night.
- **Persisted state and invariants** — Structure cost posted once; capacity/unit validated; clamp state persisted.
- **Observation/alert** — `rootHoldingWindowStatus` and `ROOT_HOLDING_WINDOW_EXCEEDED` alert with enabling sale tool.
- **Ledger/NAV settlement** — Structure cost posted once; inventory value stored.
- **Exact source symbol / evidence class** — tools/registry/storage.ts#storageToolEntries, engine/crop-quality.ts#advanceStoredCropQuality, engine/storage-logistics.ts#rootQuantityCwt / #rootOccupancyCwt — source-verified

## Stage verdict

Partially functional: storage mechanics wired, but the protection setting that dominates spoilage is free and caller-controlled.

## Findings touching this stage

- **F24-01 (High):** caller-declared/default `protected` clamp condition drives the Night loss multiplier without a protection-specific cost or structure.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Historical stage analysis above is retained; no runtime probe was run.
