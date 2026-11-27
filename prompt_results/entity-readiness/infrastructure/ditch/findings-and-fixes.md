# Findings and fixes — ditch

## INF-01 — Live storm damage never reaches infrastructure assets

**Severity: High. Class: source-verified.**

`applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:751-866`) can damage infrastructure assets but only when `input.assetIds` is provided: at `811-818` an undefined `assetIds` with undefined `fieldId` returns each asset unchanged. The only live caller, `engine/events.ts#createEventSystem` at `611-616`, passes `{eventId, severity, clock, seed}` — no `assetIds`, no `fieldId`. Consequently a derecho/hail/storm/wind event damages `state.structures` and machines but never a ditch's `conditionPct`, `stormDamagePct` or NAV bucket. The published `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:92-98`) has no caller; the live set is a private `STORM_DAMAGE_EVENT_IDS` (`events.ts:74-77`) that differs (`wind`/`storm` vs `fire`).

- **Exact fix**: at `events.ts:611-616`, add `assetIds: base.extendedSystems?.infrastructure?.assets.filter(a => field match or unscoped).map(a => a.id)` (or all ids when no field scoping), and import/use `STRUCTURE_DAMAGE_EVENT_IDS` as the published authority instead of the private set.
- **Positive regression**: a seeded derecho on a field with a ditch lowers its `conditionPct` by the capped damage %, writes `lastStormDamageEventId`, and reduces the infrastructure NAV sub-bucket once.
- **Negative regression**: an asset on an unrelated field is unchanged when `fieldId` is supplied; a second event with the same id cannot double-charge (`infrastructure-assets.ts:821`).

## INF-02 — Flood protection tool rejects infrastructure asset ids

**Severity: Medium. Class: source-verified.**

`tools/registry/infrastructure.ts#protect_flood_assets` builds `knownIds` from `state.structures` and `state.machinery.machines` only (`745-756`). `protectAssetsFromFlood` (`infrastructure-assets.ts:1070-1135`) supports infrastructure asset ids, and `applyFloodAssetExposure` (`1142-1290`) damages unprotected assets, but a ditch id passed to the tool returns `UNKNOWN_ASSET` before `protectAssetsFromFlood` is called (`802`).

- **Exact fix**: extend `knownIds` at `infrastructure.ts:745-748` with `...(state.extendedSystems?.infrastructure?.assets.map(a => a.id) ?? [])`, and echo `protectedInfrastructureAssetIds` in the tool result (`803-811`).
- **Positive regression**: with an active flood, `protect_flood_assets {assetId:'ditch-1'}` sets `floodProtected:true` and the exposure night leaves its condition unchanged.
- **Negative regression**: an unknown id still returns `UNKNOWN_ASSET`; a protection stamp is consumed by one exposure night.

## INF-03 — Drainage service consequence exists only on tiled fields

**Severity: Medium. Class: source-verified.**

`applyInfrastructureServiceDerates` (`infrastructure-service.ts:219-235`) writes `field.drainage.assetServiceFactor` only when `field.drainage !== undefined` (`224-226`). A ditch registered against a field with no tile drainage (allowed: `state/invariants.ts` only checks `fieldId` exists) therefore has no persisted service effect; `infrastructureKindFactor` is otherwise read only by `get_infrastructure_status` and fence/gate security paths.

- **Exact fix**: add a general `field.infrastructureServiceFactor` seam written by `applyInfrastructureServiceDerates` and consumed by `engine/soil.ts#isTrafficable`/`agronomy` field-access reads; alternatively require a tiled field at `register_infrastructure_asset` (`infrastructure.ts:123-165`).
- **Positive regression**: a failed ditch on an untilled-but-tiled field derates drainage to 45%; on a no-tile field it produces a visible service factor in status.
- **Negative regression**: no matching asset leaves every field's factor at 1.

## INF-04 — Due-inspection notice repeats nightly

**Severity: Medium. Class: source-verified.**

`advanceInfrastructureNight` reflags due-but-uninspected assets every night (`infrastructure-assets.ts:1431-1436`) and `uniqueNoticeId` gives each emission a fresh day-based id (`1459-1462`). An agent sees a daily `INFRASTRUCTURE_INSPECTION_DUE` notice from day 90 until it inspects, which is material friction and crowds higher-severity alerts.

- **Exact fix**: add `lastDueNoticeYearIndex?: number` to `InfrastructureAssetState` (`infrastructure-assets.ts:153-178`) and suppress the due-only notice when it equals `clock.yearIndex`; clear it on inspection.
- **Positive regression**: one due notice per year per asset; failure notices still fire.
- **Negative regression**: an asset inspected on day 90 is never re-notified that year.

## INF-05 — Two divergent infrastructure NAV pricers

**Severity: Low. Class: source-verified.**

`infrastructure-service.ts#infrastructureAssetNavCents:299-305` sets condition to 0 when failed; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` uses condition × basis minus `repairCostCents`. Only the latter is called by `scoring.ts:557`; the former is re-exported (`infrastructure-assets.ts:13,30`) with no live consumer.

- **Exact fix**: make `infrastructureAssetNavCents` delegate to `infrastructureAssetNavValueCents` for a single asset, or remove it and update re-exports.
- **Positive regression**: both helpers return the same value for healthy, worn and failed assets.
- **Negative regression**: an absent seam contributes zero in both NAV bases.

## Verified capabilities (no finding)

`ditch` kind with due day 90 (`infrastructure-service.ts:36-45`), engine-only registration basis with caller `dueDay` ignored (`infrastructure.ts:167-171`), bounded/unique assets (`infrastructure-assets.ts:1293-1352`), exact inspection risk and seeded stream (`410-461`), Night `min(0.9, ...)` risk and `condition-15` loss (`1394-1428`), four scheduler field-block call sites, cash and construct repair paths, full status rows, and a single NAV bucket (`scoring.ts:557-565`). All **source-verified**, not runtime-probed.
