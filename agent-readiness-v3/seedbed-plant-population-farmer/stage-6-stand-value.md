# Stage 6 — Stand value (growing-crop valuation of established vs thin stands)

## Intended behavior

`lat.md/crop-operations#Valuation and moisture` says `growingCropValueCents` values standing crops for NAV, and `lat.md/tools#Observations` says observations expose NAV on the terminal-basis rule. An established stand should mark higher than a thin one before harvest, so the establishment specialist can see the payoff of good emergence.

## What works now (probe-confirmed)

- `growingCropValueCents` is live in scoring and observability: `src/farmbench/engine/scoring.ts:558` adds it to the growing NAV bucket, and `src/farmbench/engine/zone-observability.ts:173-198` uses it for per-zone/field growing lines exposed by `get_nav_breakdown`.
- It multiplies `yieldPotentialPerAcre × cumulativeQuality × progress × (price − harvest cost) × 0.85` (`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `:34-54`). Because the seedbed/depth/population/downforce factors are baked into `yieldPotentialPerAcre` at planting (`src/farmbench/engine/crop-completion.ts:506-580`), stand value reflects establishment.
- Probe at the same growth stage (vegetative, GDD 323/1425, progress 0.227): neutral setup stand value **3,830c** versus the 6-inch-depth stand **1,340c** — a ~2.9× gap for the same field and weather. Failed stands value to 0 (`crop-valuation.ts:35`). This is a real, settled valuation difference, not a notice.

## What is broken or missing now

1. **Early-season signal is small (NEW, Medium).** At day 65 (just after settlement) the neutral versus deep stands differed by only **111c** of total NAV because `progress = min(1, gddAccrued / gddTarget)` is near zero (`crop-valuation.ts:40`). The divergence only becomes visible weeks later. This is model-correct but means an agent checking NAV immediately after planting cannot verify its establishment work. Fix: expose the stand's `yieldPotentialPerAcre` and `biologicalYieldPerAcre` directly (SB-04) so the effect is visible at planting.
2. **Stand value is buried in a NAV tool (NEW, Medium).** The only exposed line is `get_nav_breakdown section=zones`; `get_field_status` shows no value. Fix: add the growing-crop value to the field-status crop view, sourced from `growingCropValueCents`.
3. **Harvest carries establishment through (verified working).** `applyHarvestCompletion` derives biological yield from `stand.yieldPotentialPerAcre × stand.cumulativeQuality` (`src/farmbench/engine/crop-completion.ts:722-725`), so a thin stand really produces fewer bushels; this is the one place the persona's edge reaches saleable output.

## Exact fixes

- `src/farmbench/tools/registry/observability.ts#getFieldStatus`: add `growingValueCents: growingCropValueCents(field.cropStand, field.acres)` under `crop`, reusing the existing helper.
- `src/farmbench/engine/observe.ts#buildObservation`: include `yieldPotentialPerAcre` and `growingValueCents` in the field view.
- Document in `lat.md/crop-operations#Valuation and moisture` that early-season progress damps NAV so agents should read `yieldPotentialPerAcre` directly.
