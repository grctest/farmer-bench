# Root-crop storage specialist (potatoes and sugar beets) — agent readiness v6

One overall verdict: **Partially functional**.

Root harvest quality, root-weight units, root-only storage structures, catalog curing/storability and single-writer Night shrink are wired in current source, and prior holding-window alert gap is remediated. One current economics defect remains: `store_root_crop` lets the caller declare a free `clampCondition` that drives a 1x-3x Night loss multiplier with no structure or cost gate. No runtime success is claimed.

## Technical support

**Partially functional.** All named tools resolve once; `advanceStoredCropQuality` is the single root-shrink writer (the market Night path explicitly skips root weight units); `rootHoldingAlerts` is published through observation; root quantity/capacity conversions are bounded by catalog profiles.

## Economic result

**Not verifiable, with a free protection setting.** Grade and storability are engine-derived, but clamp condition is caller-declared at no cost and controls the dominant loss multiplier (F24-01). No fixed-seed run was executed; reference baseline is unprofitable on seeds 1-3 (committed-artifact).

## Scope

Potato and sugar-beet production, curing, storage and sale only; grain/elevator, livestock, apiary and processing out of scope except shared storage/sale plumbing.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Labels used: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 1, Medium 0, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Acquisition and planting | [stage-2-acquisition-and-planting.md](stage-2-acquisition-and-planting.md) | Fully functional |
| 3 Tending | [stage-3-tending.md](stage-3-tending.md) | Fully functional |
| 4 Harvest | [stage-4-harvest.md](stage-4-harvest.md) | Fully functional |
| 5 Cure and store | [stage-5-cure-and-store.md](stage-5-cure-and-store.md) | Partially functional |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F24-01 (High):** `store_root_crop` accepts `clampCondition` (protected/warm/wet/frozen) or `frostProtection:true` from the caller and persists it on `storageQuality` with no structure, asset or cost requirement. `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` maps that label to 1 / 1.8 / 2.4 / 3 monthly loss, so a caller can self-declare `protected` and avoid spoilage for free.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
