# Findings and fixes — Root-crop storage specialist (potatoes and sugar beets)

Current-source, source-verified findings. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F24-01 | High | 5 Cure/store; 7 Profit | `store_root_crop` accepts `clampCondition` (`protected`/`warm`/`wet`/`frozen`) or `frostProtection:true` from the caller and persists it on `storageQuality` — defaulting to `protected` when omitted — with no protection-specific structure, asset or posted cost requirement. `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` maps the label to 1 / 1.8 / 2.4 / 3 monthly loss, so a caller can self-declare `protected` (even by omission) and avoid spoilage for free. A generic root structure is required for storage, but it is not conditioned on the declared clamp regime. | src/farmbench/tools/registry/storage.ts#storageToolEntries (store_root_crop, clampCondition/frostProtection default); src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER / #advanceStoredCropQuality | Require a persisted clamp/ventilation structure or a posted protection cost before accepting `protected`, or derive the condition from structure state and ignore caller labels; publish the condition in the observation. | Build a ventilated root storage with clamp protection and store a lot, asserting the protected multiplier applies. | Store a lot with `clampCondition:"protected"` (or omitted) and no protection structure or cost, asserting rejection or a non-protected multiplier. |

## Resolved since the prior audit (fixed in current source)

None. F24-01 was re-verified by direct read of `storage.ts#store_root_crop` and `crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`; the finding is refined to note the `protected` default but remains open.

## Historical / remediated leads (not current findings)

- Prior finding V24-01 is remediated: catalog `short_term_holding_hours` now drive `rootHoldingWindowStatus` and a `ROOT_HOLDING_WINDOW_EXCEEDED` alert with an enabling sale tool. Direct caller search confirmed publication in `observe-views.ts` and `registry/observability.ts`.
- `binPrepSpoilageMultiplier` and `safeStorageMoisture` are grain-only paths and were not found applied to root weight lots.
- `advanceStoredCropQuality` is the single root-shrink writer; the market Night path explicitly skips root weight units.
