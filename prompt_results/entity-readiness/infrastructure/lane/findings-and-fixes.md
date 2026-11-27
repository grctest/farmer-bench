# Findings and fixes — lane

## LANE-01 — Live storm damage never reaches infrastructure assets

**Severity: High. Class: source-verified.**

`applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:751-866`) damages infrastructure assets only when `input.assetIds` is supplied (`811-818`). Its live caller `engine/events.ts:609-623` passes none, so a lane never loses condition to storm/wind/hail/derecho and never takes a storm NAV write-down. Published `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:92-98`) is unused; live private `STORM_DAMAGE_EVENT_IDS` (`events.ts:74-77`) differs.

- **Exact fix**: pass exposed lane/asset ids at `events.ts:611-616` and import the published event-id authority.
- **Positive regression**: seeded derecho lowers lane `conditionPct` by the 40%-capped damage, stamps `lastStormDamageEventId` and reduces the NAV bucket once.
- **Negative regression**: unrelated-field asset unchanged with `fieldId`; repeated event id cannot double-charge (`infrastructure-assets.ts:821`).

## LANE-02 — Flood protection tool rejects lane ids

**Severity: Medium. Class: source-verified.**

`protect_flood_assets` validates only structures/machines (`infrastructure.ts:745-756`), so a lane id returns `UNKNOWN_ASSET` before `protectAssetsFromFlood` (`infrastructure-assets.ts:1070-1135`, called at `infrastructure.ts:802`) can stamp it.

- **Exact fix**: include infrastructure asset ids in `knownIds` and echo `protectedInfrastructureAssetIds`.
- **Positive regression**: protecting a lane during an active flood prevents exposure damage that night.
- **Negative regression**: unknown ids still rejected; stamp consumed once.

## LANE-03 — Drainage consequence limited to tiled fields

**Severity: Medium. Class: source-verified.**

`applyInfrastructureServiceDerates` skips fields without `field.drainage` (`infrastructure-service.ts:224-226`); the 0.75 lane derate (`152`) is consumed by `tile-drainage.ts:178-196` only where tile exists. The machinery/field-work block is live via `scheduler/index.ts:828,1073,1433,1491`.

- **Exact fix**: persist a general `field.infrastructureServiceFactor` for field-access reads, or require a tiled field at registration.
- **Positive regression**: failed lane on tiled field → 75% drainage coefficient and blocked work orders; repair restores both.
- **Negative regression**: unrelated fields unchanged.

## LANE-04 — Due-inspection notice repeats nightly

**Severity: Medium. Class: source-verified.**

`infrastructure-assets.ts:1431-1436,1459-1462` re-emits the due notice each night with a fresh id. Fix: per-year `lastDueNoticeYearIndex`. Positive: one notice at day 150; negative: failure notices unaffected.

## LANE-05 — Two divergent infrastructure NAV pricers

**Severity: Low. Class: source-verified.**

`infrastructure-service.ts#infrastructureAssetNavCents:299-305` (failed → 0 condition) vs `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` (condition × basis − repair cost); only the latter is called by `scoring.ts:557`. Fix: delegate/delete; positive: equal outputs; negative: absent seam → zero.

## Verified capabilities (no finding)

`lane` due 150 (`infrastructure-service.ts:36-45`), engine-only cost/due basis (`infrastructure.ts:124-171`), bounded assets, exact inspection/night formulas, four scheduler block sites, cash/construct repair, full status rows, single NAV bucket. All **source-verified**, not runtime-probed.
