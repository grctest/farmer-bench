# Stage 2 — Nightly aging

The persona expects storage quality to change every night. The nightly call is genuinely wired, and the mutator applies a compounding loss with bounded rates. However, the mutator only acts on lots with a `storageQuality.storability` record, and ordinary grain harvests never write one.

## What works

- `agronomy.ts:1265` calls `advanceStoredCropQuality(state.inventory, context.completedClock)` when `phase === 'night'`; this is inside the canonical agronomy tick wired through `tick.ts#CANONICAL_SYSTEM_ORDER:26` and `systems.ts#createStandardSystems:157`. Not a dead helper. [[lat.md/simulation#Tick ordering]]
- `advanceStoredCropQuality` (`crop-quality.ts:410-454`) computes `elapsed` days from `storedYearIndex`/`storedDay`, applies `monthlyLoss = clamp((1-storability)*30, 0.01, 0.12)` and `targetLoss = clamp(1-(1-monthlyLoss)^(elapsed/30), 0, 0.95)`, then scales `quantity` and `valueCents` by the keep ratio and writes the new grade and `storageLossPct`. It returns the original array when nothing changed.
- `storageQuality` records are written at harvest for potato/sugar beet (`crop-quality.ts:332-388`) and for baled forage (`forage.ts:493-506`); `crop-completion.ts:1195` attaches whatever record `harvestQualityOverlay` returned.

## What is broken or missing for an AI agent

- **Ordinary grain (barley/corn/wheat/soy) has no `storageQuality` at all**: `harvestQualityOverlay` (`crop-quality.ts:375-392`) returns `{ quantityFactor:1, valueFactor:1, grade:null }` with no `quality` key for those crops, so `crop-completion.ts:1193-1195` leaves `lot.storageQuality` undefined. The nightly call at `agronomy.ts:1265` therefore returns the lots unchanged for every grain. This is F-01.
- The mutator filters out lots at `quantity <= 0` (`:453`), which silently removes fully spoiled lots from inventory rather than leaving a zero-quantity graded lot for the agent to observe.
- `storability` is documented in [[lat.md/crops#Crop quality and rotation memory]] as generic stored quality, but the implementation comment at `state/storage-state.ts:56` says "(potato/root crops)" — the doc overstates coverage.

## How to fix

Have `harvestQualityOverlay` emit a grain storage record with a crop-specific storability band (and `storedYearIndex`/`storedDay`) whenever a grain lot is placed in a bin; keep zero-quantity lots as visible spoiled lots.

## Evidence

- `src/farmbench/engine/agronomy.ts:1265` → `crop-quality.ts:410-454` (live nightly chain), `crop-quality.ts:321-393` (`harvestQualityOverlay` crop branches), `crop-completion.ts:1193-1195`, `state/storage-state.ts:50-66`.
- Only storageQuality writers: `crop-completion.ts:1195`, `crop-quality.ts:451`, `forage.ts:493`, `sprayer-hygiene.ts:440` (unrelated seam).
- Probe unavailable (F-07). [[lat.md/crops#Crop quality and rotation memory]]
