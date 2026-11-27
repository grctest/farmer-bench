# Warm-hold decay

Flower vase life decays monotonically with temperature/humidity and downgrades the grade at every outlet reading the persisted lot quality.

- **S** `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (`:134`) reduces `remainingVaseLifeDays` by `days × (1 + temperaturePenalty + humidityPenalty)` with `temperaturePenalty = clamp((T-4)×0.18, 0, 3)` and `humidityPenalty` below 80% RH, then re-grades monotonically on the published ladder.
- **S** the helper is called by `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1040` for lots with `handlingClass === FLOWER_HANDLING_CLASS`, deduped by `lastFlowerDecayOrdinal`; `advanceStoredCropQuality` runs on Night from `src/farmbench/engine/agronomy.ts:1599` (and is referenced by `market-system.ts:368` as the single writer for lot decay).
- **R** warm hold probe: `florist_a` / 8 vase days at 12°C → after 5 days at 26°C / 55% RH → `cull` / 0 vase days. The grade fell monotonically; no regrade upward occurred.
- **S** `lat.md/flowers.md#Quality, storage, and postharvest` matches; no decay constant was changed.

Verdict: warm holding destroys the booked grade and the loss is persisted in lot state, not just an observation.
