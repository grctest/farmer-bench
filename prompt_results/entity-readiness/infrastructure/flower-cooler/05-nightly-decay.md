# Stage 5: Nightly decay and grade/spoilage

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_storage action=hold_flowers` stamps the persisted starting point; no separate decay tool is needed |
| Reachable | PASS | Night phase reaches the decay helper via `agronomy` and `markets` systems |
| Executed | PASS | `advanceStoredCropQuality` has a live Night caller and an idempotency ordinal |
| Effective | PARTIAL | cool/humid vs warm decay is real, but asset-level failure does not accelerate held bunches |
| Observable and recoverable | PARTIAL | grade/vase life published by `get_storage_status`; spoilage factor only on failure/full alerts |
| Settled and durable | PASS | lot grade, quantity and value are rewritten once per ordinal; invariant hub checks occupancy |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; second-season persistence is structural only |

## Trace

- **Night caller:** `src/farmbench/engine/agronomy.ts#runNightSystems` calls `advanceStoredCropQuality(state.inventory, completedClock, state.structures)` on `phase === 'night'` (line ~2196); `runTick` (`src/farmbench/engine/tick.ts#runTick`) runs `agronomy` in the canonical 16-system order and validates invariants after the tick.
- **Flower branch:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (lines ~1275–1364) detects `handlingClass === FLOWER_HANDLING_CLASS`, requires a persisted `flowerQuality` and `storedYearIndex/storedDay`, skips if `currentOrdinal <= storedOrdinal` or `lastFlowerDecayOrdinal >= currentOrdinal`, and computes `days` from the last decay ordinal.
- **Temperature/RH source:** the structure linked by `lot.storageStructureId` supplies `holdingTempC/holdingRhPct` (lines ~1322–1328); `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` applies the published penalty curve, `spoilageFactor` clamped to 1..2, and downgrades at 35 % / 65 % of initial vase life or 45 % / 25 % damage, forcing cull at zero vase life or 75 % damage.
- **Economic effect:** grade index loss is converted to `storageLossPct` (max 5 %), and bunch quantity and `valueCents` are haircut by `keep = (1 - appliedLoss)/(1 - previousLoss)`; the persisted lot grade is the sale authority.
- **Cool vs warm:** structure at 3.5 °C / 92.5 % RH → `decayPerDay = 1`; no-cooler fallback 24 °C / 55 % RH → ≈ 4.75. A cool humid hold preserves grade; a warm hold slides a→b→c→cull.
- **Failure acceleration:** `flowerCoolerSpoilageFactor(linkedCooler)` (infrastructure-assets.ts ~1190) returns 1.25 only when `structure.condition <= 20`. `failedStorageSpoilageFactor(state, structureId)` — which knows the linked `asset.failed` flag and includes `flower_cooler` — is **not** called here (its live consumers are `store_grain` and grain Night shrink). A cooler that fails through inspection/night roll keeps `structure.condition = 100`, so already-held bunches do not accelerate (FC3-FAILED-COOLER-NO-DECAY).
- **Idempotency/durability:** `lastFlowerDecayOrdinal` prevents double decay on replay or repeated Night hooks; state survives the phase/year boundary because the ordinal is absolute (`yearIndex*365 + day`).

## Entity-specific checks

- Nightly caller live: **yes** (source-verified).
- Decay from persisted temp/RH: **yes** (source-verified).
- Cool preserves / warm downgrades: **yes** (source-verified arithmetic).
- Failed cooling event accelerates decay via `failedStorageSpoilageFactor`: **no** (FC3-FAILED-COOLER-NO-DECAY, High).

## Findings

- FC3-FAILED-COOLER-NO-DECAY (High). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
