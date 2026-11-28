# Verification — field history and rotation memory

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Evidence classes used
- **source-verified:** direct reads of `src/farmbench/**` in this session (cited per claim).
- **committed-artifact:** `catalog/data/*.json`, README/CHANGELOG text and dated files read from disk; not proof of current runtime behavior.
- **runtime-probed:** none. No dispatcher probe, `bun test`, `bun run check`, or model provider was run.
- **historical:** prior dated audit folders and CHANGELOG entries; used only to locate candidate probes.

## Verified symbol inventory (current source)
- Live: `withFieldHistory`, `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance`, `rotationDiversityIndex`, `refinedRotationQualityFactor`, `legumeNCreditForCrop`, `zonedRotationPenaltyFactor`, `observability.ts:975`.
- Unwired/advisory: `plantingRotationQuality`/`withPlantingHistoryQuality`, `rotationPenaltyForZone`, `appendZoneHistory`, `withZonedHistory`, `withFieldAndZoneHistory`, `withFieldZoneHistories`, `mergeFieldZoneHistoriesToField`, `withFieldHistoryOncePerCropYear` (F-04/F-06).
- `assertStateInvariants` has no history-order/duplicate check (F-06).

## Source-derived arithmetic (not runtime)
- `rotationAcceptance` penaltyFactor = max(0.7, 1 − 0.12·gapFraction − min(0.15, 0.04·consecutiveYears)) (`field-history.ts:142-157`).
- Field history bounded by `slice(-4)` (`field-history.ts:17-53`); `refinedRotationQualityFactor` applies 0.86 floor and 0.98/0.96 multipliers (`crop-quality.ts:586-605`).

## Boundaries
- No runtime probe; no claim of dispatcher reachability or 365-day terminal state.
- Economics not established; do not infer profitability from the scripted reference.
