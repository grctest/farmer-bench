# Verification — field zones (spatial sub-field truth)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Evidence classes used
- **source-verified:** direct reads of `src/farmbench/**` in this session (cited per claim).
- **committed-artifact:** `catalog/data/*.json`, README/CHANGELOG text and dated files read from disk; not proof of current runtime behavior.
- **runtime-probed:** none. No dispatcher probe, `bun test`, `bun run check`, or model provider was run.
- **historical:** prior dated audit folders and CHANGELOG entries; used only to locate candidate probes.

## Verified symbol inventory (current source)
- Live: `assertFieldZones`, `FIELD_ZONES_MIN/MAX`, `ZONE_YIELD_POTENTIAL_MIN/MAX`, `ZONE_ACRES_TOLERANCE`, `buildFieldZonesFromSamples/Plan`, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories`, `zoneCropValues`, `zoneBriefingAlerts`, `zoneWorkOrderSlice`, `zoneSpray`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`, `isHeterogeneousField`, `legacyToolGuard`.
- Read-side/unwired: `fieldZonesYieldFactor`/`rollupZoneScalars` (F-05); `withFieldZoneHistories`/`appendZoneHistory`/`withFieldAndZoneHistory` (F-06); `plantingRotationQuality` (F-04).

## Source-derived arithmetic (not runtime)
- Zone-to-NAV now delegates to `zoneCropValues`, which returns null on zone-less standard fields (`scoring.ts:1103`; `zone-nav.ts:34-36`).
- Per-zone rotation penalty factor returns 1 when `field.zoneHistories` is empty (`agronomy.ts:474-476,1525`).

## Boundaries
- No runtime probe; no claim of dispatcher reachability or 365-day terminal state.
- Economics not established; absent-zone `standard` bit-identity is source-derived, not runtime-probed.
