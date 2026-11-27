# Findings and fixes — culvert

## CUL-01 — Live storm damage never reaches infrastructure assets

**Severity: High. Class: source-verified.**

`applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:751-866`) supports asset damage only when `input.assetIds` is set; its live caller `engine/events.ts:609-623` passes no `assetIds` or `fieldId`, so `infrastructure-assets.ts:811-818` returns each asset unchanged. A culvert never loses condition, never records `lastStormDamageEventId`, and never takes a storm-driven NAV write-down. The published `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:92-98`) is unused; the live private set `events.ts:74-77` differs.

- **Exact fix**: pass exposed infrastructure asset ids into `applyStructureWeatherDamage` at `events.ts:611-616` and import `STRUCTURE_DAMAGE_EVENT_IDS` as the event authority.
- **Positive regression**: a seeded hail/deregetto on a field with a culvert lowers `conditionPct` by the 40%-capped damage, writes the storm stamp and lowers the NAV bucket once.
- **Negative regression**: an unrelated field's asset is unchanged with `fieldId` scoping; a repeated event id cannot double-charge (`infrastructure-assets.ts:821`).

## CUL-02 — Flood protection tool rejects culvert ids

**Severity: Medium. Class: source-verified.**

`protect_flood_assets` (`tools/registry/infrastructure.ts:745-756`) validates ids only against `state.structures` and `state.machinery.machines`; `protectAssetsFromFlood` (`infrastructure-assets.ts:1070-1135`) can stamp culverts but is called only after validation (`infrastructure.ts:802`). A culvert id returns `UNKNOWN_ASSET`.

- **Exact fix**: add `...((state.extendedSystems?.infrastructure?.assets ?? []).map(a => a.id))` to `knownIds` and echo `protectedInfrastructureAssetIds`.
- **Positive regression**: with an active flood, protecting `culvert-1` leaves its condition unchanged on exposure night.
- **Negative regression**: unknown ids still rejected; protection consumed once.

## CUL-03 — Drainage consequence limited to tiled fields

**Severity: Medium. Class: source-verified.**

`applyInfrastructureServiceDerates` (`infrastructure-service.ts:219-235`) writes only `field.drainage.assetServiceFactor` and skips fields with no drainage seam (`224-226`). A failed culvert on an untitled field has no persisted service read; the 0.55 derate (`infrastructure-service.ts:151`) is otherwise consumed by `tile-drainage.ts:178-196`.

- **Exact fix**: persist a general `field.infrastructureServiceFactor` consumed by field-access/trafficability reads, or require a tiled field at registration.
- **Positive regression**: failed culvert on tiled field → 55% drainage coefficient; repair restores it.
- **Negative regression**: other fields unchanged.

## CUL-04 — Due-inspection notice repeats nightly

**Severity: Medium. Class: source-verified.**

`advanceInfrastructureNight` (`infrastructure-assets.ts:1431-1436`) reflags due-but-uninspected assets every night, with a new `uniqueNoticeId` each day (`1459-1462`). Fix: per-year `lastDueNoticeYearIndex` stamp; positive: one notice at day 120; negative: failure notices unaffected.

## CUL-05 — Two divergent infrastructure NAV pricers

**Severity: Low. Class: source-verified.**

`infrastructure-service.ts#infrastructureAssetNavCents:299-305` (failed → 0 condition) differs from `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` (condition × basis − repair cost); only the latter is called by `scoring.ts:557`. Fix: delegate/delete the former. Positive: equal outputs; negative: absent seam → zero.

## Verified capabilities (no finding)

`culvert` kind due 120 (`infrastructure-service.ts:36-45`), engine-only registration/cost (`infrastructure.ts:124-171`), bounded assets (`infrastructure-assets.ts:1293-1352`), exact inspection formula and night risk/condition loss, four scheduler block sites, cash/construct repair, full status rows, single NAV bucket. All **source-verified**, not runtime-probed.
