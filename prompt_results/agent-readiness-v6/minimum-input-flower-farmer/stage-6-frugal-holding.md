# Stage 6 — Frugal holding (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Shelf life and one-time spoilage are live, but the no-cooler variant cannot be selected through the public surface.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| holding status observable | `get_storage_status`, `tools/registry/storage.ts` | source-verified | supported |
| shelf-life constant / one-time decay | `engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`; `crop-quality.ts:1030-1035` `lastFlowerDecayOrdinal` guard | source-verified | supported |
| Night decay | `engine/flower-quality.ts#advanceFlowerQuality`, `advancePostharvestNight` | source-verified | supported |
| no-hidden-cooler sale gate | graded sale does not require a cooler; `hold_flowers` is optional for sale | source-verified | supported |
| explicit no-cooler holding mode | `flower-quality.ts:127,145-152` models it; live caller `crop-quality.ts:1040-1049` never sets `holdingMode`; `hold_flowers` requires a serviceable cooler (`flowerCoolingGate`) | source-verified | **MI-05 (open, partial)** |

**Trace:** Night pass → `crop-quality.ts` one-time decay (ordinal guard prevents double haircut) → persisted grade/turgor/vase days → observation/alert. A genuinely cooler-less holding path is absent from the public surface; the "no cooler" persona decays via default setpoints only.

**Verdict: partial — MI-05 (Medium).** Fix and regression scenarios in `findings-and-fixes.md`. Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: MI-05 half-resolved — `holdFlowers` never sets `holdingMode`. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.
