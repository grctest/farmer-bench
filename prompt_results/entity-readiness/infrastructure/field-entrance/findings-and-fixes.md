# Findings and fixes — field entrance

Severity: **Critical** (core-loop blocker / state corruption / mint / harness crash), **High** (advertised capability dead, materially misleading, exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

All 5 findings were re-derived from current source on 2026-11-28. None were resolved by the recent commits; see verification.md.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| ENT-01 | High | source-verified | open | Live storm events never damage infrastructure assets |
| ENT-02 | Medium | source-verified | open | `protect_flood_assets` rejects asset ids |
| ENT-03 | Medium | source-verified | open | Drainage consequence only on tiled fields |
| ENT-04 | Medium | source-verified | open | Due-inspection notice repeats nightly |
| ENT-05 | Low | source-verified | open | Two divergent infrastructure NAV pricers |

## Finding detail
### ENT-01 — Live storm damage never reaches infrastructure assets

**Severity: High. Status: open. Class: source-verified.**

`applyStructureWeatherDamage` (`infrastructure-assets.ts:751-866`) damages infrastructure assets only when `input.assetIds` (or a matching `fieldId`) is supplied — at `:811-818` an undefined `assetIds` with undefined `fieldId` returns each asset unchanged. Its only live caller, `events.ts:623`, passes `eventId, severity, clock, seed` and nothing else. The published `STRUCTURE_DAMAGE_EVENT_IDS` (`:92`) has no caller; the live private `STORM_DAMAGE_EVENT_IDS` (`events.ts:75`) differs. A `field_entrance` therefore never loses condition, records no `lastStormDamageEventId`, and takes no storm NAV write-down.

- **Exact fix**: at `events.ts:623`, pass `assetIds` (all `field_entrance` ids when unscoped, or field-matching ids) into `applyStructureWeatherDamage`, and import `STRUCTURE_DAMAGE_EVENT_IDS` as the event authority.
- **Positive regression**: a seeded storm lowers `field_entrance` `conditionPct` by the 40%-capped damage, stamps `lastStormDamageEventId`, and reduces the infrastructure NAV bucket once.
- **Negative regression**: an unrelated-field asset is unchanged with `fieldId` scoping; a repeated event id cannot double-charge (`:821`).
### ENT-02 — Flood protection tool rejects field_entrance ids

**Severity: Medium. Status: open. Class: source-verified.**

`tools/registry/infrastructure.ts:745-748` builds `knownIds` from `state.structures` and `state.machinery.machines` only. `protectAssetsFromFlood` (`infrastructure-assets.ts:1070-1135`) can stamp `field_entrance` assets, but the tool rejects the id with `UNKNOWN_ASSET` at `:749-756` before that function is called (`:802`).

- **Exact fix**: extend `knownIds` with `...((state.extendedSystems?.infrastructure?.assets ?? []).map(a => a.id))` and echo `protectedInfrastructureAssetIds` in the result.
- **Positive regression**: with an active flood, `protect_flood_assets {assetId:'field_entrance-1'}` stamps `floodProtected:true` and exposure night leaves condition unchanged.
- **Negative regression**: an unknown id still returns `UNKNOWN_ASSET`; the protection stamp is consumed by one exposure night.
### ENT-03 — Drainage service consequence exists only on tiled fields

**Severity: Medium. Status: open. Class: source-verified.**

`applyInfrastructureServiceDerates` (`infrastructure-service.ts:219-235`) writes `field.drainage.assetServiceFactor` only when `field.drainage !== undefined` (`:225`). A `field_entrance` registered against a field with no tile drainage has no persisted service effect. No general `field.infrastructureServiceFactor` seam exists. The `0.8` derate is otherwise consumed by `tile-drainage.ts:178-196`.

- **Exact fix**: add a general `field.infrastructureServiceFactor` written by `applyInfrastructureServiceDerates` and consumed by field-access/trafficability reads, or require a tiled field at `register_infrastructure_asset`.
- **Positive regression**: a failed `field_entrance` on a tiled field derates drainage to 0.8; repair restores 1.
- **Negative regression**: no matching asset leaves every field factor at 1.
### ENT-04 — Due-inspection notice repeats nightly

**Severity: Medium. Status: open. Class: source-verified.**

`advanceInfrastructureNight` reflags due-but-uninspected assets every night (`infrastructure-assets.ts:1431-1436`) and `uniqueNoticeId` (`:1460`) gives each emission a fresh day-based id. An agent sees a daily `INFRASTRUCTURE_INSPECTION_DUE` notice from day 180 until inspection.

- **Exact fix**: add `lastDueNoticeYearIndex?: number` to `InfrastructureAssetState`, suppress the due-only notice when it equals `clock.yearIndex`, and clear it on inspection.
- **Positive regression**: one due notice per year per asset; failure notices still fire.
- **Negative regression**: an asset inspected on day 180 is never re-notified that year.
### ENT-05 — Two divergent infrastructure NAV pricers

**Severity: Low. Status: open. Class: source-verified.**

`infrastructure-service.ts:299-305` `infrastructureAssetNavCents` sets condition to 0 when failed; `scoring-nav-helpers.ts:35-48` `infrastructureAssetNavValueCents` prices condition x basis minus `repairCostCents`. Only the latter is called by `scoring.ts:557`; the former is re-exported with no live consumer.

- **Exact fix**: make `infrastructureAssetNavCents` delegate to `infrastructureAssetNavValueCents` for one asset, or delete it and update re-exports.
- **Positive regression**: both helpers return the same value for healthy, worn and failed assets.
- **Negative regression**: an absent seam contributes zero in both NAV bases.
