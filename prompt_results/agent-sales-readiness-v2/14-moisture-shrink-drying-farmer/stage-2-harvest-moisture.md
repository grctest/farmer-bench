# Stage 2 — Harvest moisture

Harvest moisture is a real lot field and feeds the grade. The prompt also asks whether `drydownMoisture` is consumed by settlement or only displayed: it is only consumed by `moistureSettlementPreview`, a projection used in observation and result data, so its result never changes cash.

## What works

- `harvestMoisturePct` is written onto the harvested lot at `src/farmbench/engine/crop-completion.ts:1110-1113` and is used by `harvestGrade` to assign `high moisture` above 15.5% (`:1115-1127`; helper at `src/farmbench/engine/harvest.ts:84-102`). [[lat.md/crops#Yield and harvest]]
- `drydownMoisture` (`src/farmbench/engine/harvest.ts:60-82`) computes a bounded air-drydown (`initialMoisturePct − days × rate`, floored at 8%) with validation.
- The lot's moisture is carried into sale paths: `elevatorScaleShrink`/`elevatorDryingFeeCents` are invoked from the lot's `moisturePct` at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:353,369` and `src/farmbench/tools/registry/logistics.ts:963,969`.
- `readGrainLotQuality` and `saleableLots` surface the stored moisture to the agent (`src/farmbench/engine/observe-views.ts:326,349-351`).

## What is broken or missing for an AI agent

- **F-02 — `drydownMoisture` is display-only.** Its only caller is `moistureSettlementPreview` (`src/farmbench/engine/harvest.ts:472-488`, specifically `:487`); that helper is called by `observe-views.ts:349` and `logistics.ts:1161`, and its `projectedMoisturePct` is only echoed at `logistics.ts:1338-1340`. No settlement equation reads it.
- The observed `projectedMoisturePct` therefore tells the agent what drying *would* do, but the actual cash path prices the lot's current moisture; an agent that waits for "projected" quality will be surprised at the ticket.

## How to fix

- Feed `drydownMoisture` into the `dry_batch` preview and settlement comparison so the projection and the executed shrink/drying math agree.
- Label the observation field explicitly as a projection and include the corresponding `shrinkPct`/`dryingFeeCents` that would be charged.

## Evidence

Source-verified: `crop-completion.ts:1110-1127`; `harvest.ts:60-82,84-102,472-488`; `markets-tool-sell-spot.ts:353,369`; `logistics.ts:963,969,1161,1338-1340`; `observe-views.ts:326,349-351`. Runtime probe unavailable (EIO), see folder README.
