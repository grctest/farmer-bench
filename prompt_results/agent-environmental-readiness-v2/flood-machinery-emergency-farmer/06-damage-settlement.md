# 06 — Damage settlement

## Question

Is flood damage applied to equipment and cold stores and reflected in NAV?

## What works

- The event system calls `applyFloodAssetExposure` on a Night tick when a flood event is active and a `flood` incident is open (`src/farmbench/engine/events.ts#createEventSystem`).
- `applyFloodAssetExposure` reduces machine condition and resale value, structure condition and resale value, and infrastructure asset condition; it stamps `lastFloodDamageEventId` so the same event cannot damage the same asset twice (`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`).
- The flood damage cap is 15% (`MAX_FLOOD_EXPOSURE_DAMAGE_PCT`), plus up to 10% (midpoint) from persisted drainage runoff (`floodRunoffExposureBonusPct`). Cold stores use `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5`; a protected cold store retains `(1 − COLD_STORE_FLOOD_PROTECTION_FACTOR) = 0.5` of that reduced exposure (`src/farmbench/engine/infrastructure-assets.ts:133-139, 2035-2046`).
- Resale/condition write-downs reach NAV through `computeNav`/`scoreFarmRun`, and the incident losses reach NAV through `losses` and `cash`. The scoring policy and the existing `environmentalQuality`/structure pricing paths are described in `lat.md/scoring.md` and `lat.md/environmental-systems.md`.
- A cold store is representable: `build_structure` with `structureKind: 'flower_cooler'` creates a structure with `coldStore: true` and resale value 500,000¢ (`src/farmbench/engine/infrastructure-assets.ts#flowerCoolerStructureTemplate`).

## What is broken or missing for an AI agent

- **Cold-store damage affects the structure only.** The damage is applied to `resaleValueCents` and `condition`; there is no destruction or spoilage of cold-chain inventory (flower bunches, milk, produce, etc.). The `coldStoreDamagedIds` return value is internal and is not surfaced as a notice or observation field.
- **Only flower coolers carry `coldStore: true`.** Milk bulk tanks, produce coolers and other cold-chain assets are not represented as cold stores, so the lens undercovers real cold-store assets. There is no cold-store-specific build or protection action beyond `build_structure flower_cooler`.
- **Protected cold stores still take damage.** Because `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5`, sandbagging a cold store halves, but does not prevent, flood loss. That may be intentional calibration, but it is not obvious to the player and can make the difference between a protected and unprotected cold store small.
- **Infrastructure asset protection ignores the protection horizon.** `applyFloodAssetExposure` checks `asset.floodProtected === true` and clears it on exposure, without calling `floodProtectionActive`. In the runtime probe, a protection stamp that expired on day 2 still kept a `grain_bin` immune on day 6. The observation also still reported `floodExposed: false`.
- **Damage is capped at one event charge and is not coupled to flood duration.** Once each asset has `lastFloodDamageEventId === eventId`, additional flood nights do not cause further damage. That is a sensible "per-event budget" design but should be documented explicitly; currently the observation does not publish the per-event budget or the current asset damage state beyond condition.
- **The night-triggered path exposes assets before response.** Seed 12 triggered a night flood, proceeded directly to `applyFloodAssetExposure`, and the first machine condition fell from 65 to 50 (15 points) before the agent could act.

## Evidence

- Runtime `/tmp/flood_probe4.json` seed 12 night flood: `damageNotices` contains `Flood exposed 18 unprotected asset(s); use protect_flood_assets before the next night`; `machineConditionBefore: 65`, `machineConditionAfter: 50`; the flood incident opened on day 28.
- Runtime `/tmp/flood_probe4.json` seed 15 365-day run: the flower cooler was built (condition 100 at build), and the `coldStore` structure appears in `structures`; the final NAV and terminal structure snapshots record the resulting condition/resale state.
- Runtime `/tmp/flood_probe4.json` `infraHorizon`: `grain_bin` was protected with `throughDay: 2`; after advancing to day 6, `applyFloodAssetExposure` did not damage it (`beforeCondition: 70`, `afterStaleExposureCondition: 70`), and `projectAssetWatch` still returned `floodExposed: false`.
- Source: `applyFloodAssetExposure` cold-store branch and infrastructure branch in `src/farmbench/engine/infrastructure-assets.ts`; scoring paths in `src/farmbench/engine/scoring.ts` (`computeNav`, `scoreFarmRun`).

## Fixes

See F-06 (infrastructure horizon), F-09 (cold-store contents/coverage), F-03 (weather-triggered flood), F-04 (protection horizon), and F-12 (magnitude calibration) in [findings-and-fixes.md](findings-and-fixes.md).

