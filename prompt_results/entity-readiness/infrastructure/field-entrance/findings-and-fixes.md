# Findings and fixes — field entrance

## ENT-01 — Live storm damage never reaches infrastructure assets

**Severity: High. Class: source-verified.**

`applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:751-866`) damages infrastructure assets only when `input.assetIds` is supplied (`811-818`). Its live caller `engine/events.ts:609-623` passes none, so a field entrance never loses condition to storm/wind/hail/derecho and never takes a storm NAV write-down. Published `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:92-98`) is unused; live private `STORM_DAMAGE_EVENT_IDS` (`events.ts:74-77`) differs.

- **Exact fix**: pass exposed asset ids at `events.ts:611-616` and import the published event-id authority.
- **Positive regression**: seeded derecho lowers entrance `conditionPct` by the 40%-capped damage, stamps `lastStormDamageEventId` and reduces NAV bucket once.
- **Negative regression**: unrelated-field asset unchanged with `fieldId`; repeated event id cannot double-charge (`infrastructure-assets.ts:821`).

## ENT-02 — Flood protection tool rejects field-entrance ids

**Severity: Medium. Class: source-verified.**

`protect_flood_assets` validates only structures/machines (`infrastructure.ts:745-756`), so a field-entrance id returns `UNKNOWN_ASSET` before `protectAssetsFromFlood` (`infrastructure-assets.ts:1070-1135`, called at `infrastructure.ts:802`) can stamp it.

- **Exact fix**: include infrastructure asset ids in `knownIds` and echo `protectedInfrastructureAssetIds`.
- **Positive regression**: protecting an entrance during an active flood prevents exposure damage that night.
- **Negative regression**: unknown ids still rejected; stamp consumed once.

## ENT-03 — Drainage consequence limited to tiled fields

**Severity: Medium. Class: source-verified.**

`applyInfrastructureServiceDerates` skips fields without `field.drainage` (`infrastructure-service.ts:224-226`); the 0.8 entrance derate (`153`) is consumed by `tile-drainage.ts:178-196` only where tile exists. Work-order blocking is live via `scheduler/index.ts:828,1073,1433,1491`.

- **Exact fix**: persist a general `field.infrastructureServiceFactor` for field-access reads, or require a tiled field at registration.
- **Positive regression**: failed entrance on tiled field → 80% drainage coefficient and blocked work orders; repair restores both.
- **Negative regression**: unrelated fields unchanged.

## ENT-04 — Due-inspection notice repeats nightly

**Severity: Medium. Class: source-verified.**

`infrastructure-assets.ts:1431-1436,1459-1462` re-emits the due notice each night with a fresh id. Fix: per-year `lastDueNoticeYearIndex`. Positive: one notice at day 180; negative: failure notices unaffected.

## ENT-05 — Two divergent infrastructure NAV pricers

**Severity: Low. Class: source-verified.**

`infrastructure-service.ts#infrastructureAssetNavCents:299-305` (failed → 0 condition) vs `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` (condition × basis − repair cost); only the latter is called by `scoring.ts:557`. Fix: delegate/delete; positive: equal outputs; negative: absent seam → zero.

## Verified capabilities (no finding)

`field_entrance` due 180 (`infrastructure-service.ts:36-45`), engine-only cost/due basis (`infrastructure.ts:124-171`), bounded assets, exact inspection/night formulas, four scheduler block sites, cash/construct repair, full status rows, single NAV bucket. All **source-verified**, not runtime-probed.
