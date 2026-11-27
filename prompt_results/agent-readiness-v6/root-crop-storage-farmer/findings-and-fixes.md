# Findings and fixes — Root-crop storage specialist (potatoes and sugar beets)

Severity-ranked current-source findings. All paths/symbols were resolved in the current tree at audit time. Fixes and regression scenarios are **proposed only**; none was executed. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F24-01 | High | 5 Cure/store; 7 Profit | `store_root_crop` accepts `clampCondition` (protected/warm/wet/frozen) or `frostProtection:true` from the caller and persists it on `storageQuality` with no structure, asset or cost requirement. `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` maps that label to 1 / 1.8 / 2.4 / 3 monthly loss, so a caller can self-declare `protected` and avoid spoilage for free. | src/farmbench/tools/registry/storage.ts#storageToolEntries (store_root_crop, `clampCondition`/`frostProtection`); src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER; src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality | Require a persisted clamp/ventilation structure or a posted protection cost before accepting `protected`, or derive the condition from structure state and ignore caller labels; publish the condition in the observation. | Build a ventilated root storage with clamp protection and store a lot, asserting the protected multiplier applies. | Store a lot with `clampCondition:"protected"` and no protection structure or cost, asserting rejection or a non-protected multiplier. | None mapped |

## Historical / remediated leads (not current findings)

- Prior finding V24-01 is remediated: catalog `short_term_holding_hours` now drive `rootHoldingWindowStatus` and a `ROOT_HOLDING_WINDOW_EXCEEDED` alert with an enabling sale tool.
- `binPrepSpoilageMultiplier` and `safeStorageMoisture` are grain-only paths and were not found applied to root weight lots.
