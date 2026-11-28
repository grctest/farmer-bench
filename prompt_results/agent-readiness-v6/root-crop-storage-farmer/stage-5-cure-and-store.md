# Stage 5 — Cure and store

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `build_root_storage` and `store_root_crop` resolve once in the storage group. | src/farmbench/tools/registry/storage.ts#storageToolEntries | source-verified | Pass |
| Reachable | Catalog profile `handling_class=root`, root weight unit, curing/storability record and capacity gate storage. | src/farmbench/engine/storage-logistics.ts#rootQuantityCwt / #rootOccupancyCwt | source-verified | Pass |
| Executed | `findOrCreateRootStructure` creates/validates structure; `store_root_crop` persists clamp condition on `storageQuality`. | src/farmbench/tools/registry/storage.ts#storageToolEntries | source-verified | Pass |
| Effective | Night `advanceStoredCropQuality` applies the clamp-condition multiplier; clamp condition is caller-declared (default `protected`) with no protection-specific gate (F24-01). | src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER / #advanceStoredCropQuality | source-verified | Partial |
| Observable / recoverable | `rootHoldingWindowStatus` and `ROOT_HOLDING_WINDOW_EXCEEDED` alert with enabling sale tool are published. | src/farmbench/engine/observe-views.ts | source-verified | Pass |
| Settled / durable | Structure cost posted once; capacity and unit validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second lot/cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: storage mechanics are wired, but the protection setting that dominates spoilage is free and caller-controlled.

## Findings touching this stage

- **F24-01 (High):** caller-declared/default `protected` clamp condition drives the Night loss multiplier without a protection-specific cost or structure.

See [findings-and-fixes.md](findings-and-fixes.md).
