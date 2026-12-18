# Stage 5 — Zone value (`zoneCropValues`)

**Question (prompt §3.5):** trace `zoneCropValues`; is zone crop value consumed by scoring
to produce NAV, or left as an unused reader?

**Docs consulted:** `lat.md/engine-support.md#Zones and spatial readers` —
"`zoneCropValues` returns null when a field has no live zone stands, letting scoring fall
back to the field stand with no double count — this is what keeps standard NAV identical
with or without realism code"; `lat.md/scoring.md#NAV and outcomes` / `#Single-authority
valuation adjustments` — one authority prices growing crops; `lat.md/scoring.md#Schema,
observation and NAV`.

## What works (source-verified)

- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (`:17-70`) is the **live**
  authority, not a test helper. Call chain:
  `scoring.ts#cropAssetValues:1463-1493 (zoneCropValues at :1469) →
  defaultPricers.cropValues:302-310 → computeNav → scoreFarmRun:1291`. It is also declared as
  a settlement authority in `src/farmbench/validity/authority-map.ts:71-78`.
- It returns `null` when there are no live (non-failed) zone stands (`:28-33`), so scoring
  falls back to the field stand (`:1475-1489`) with no double count — the standard-path
  guarantee in the docs holds.
- Zone stands are valued **per zone acreage**: `growingCropValueCents(priced, zone.acres)`
  (`:63`) / `perennialStandValueCents(priced, zone.acres, ...)` (`:56-60`), then multiplied by
  the zone's closed quality factor from `state.gridQuality.fields[field.id].qDayByZone[zone.id]`
  (`:50-64`). Older tool-planted stands borrow the field stand's valuation terms when their
  own are missing (`:42-47`); `crop-zones.ts:456` notes zone plantings now always attach
  terms. The comment at `:66-68` correctly forbids re-applying the acres-weighted field
  rollup because `yieldPotentialPerAcre` already embeds each zone's potential.

## What is broken or missing for an agent

- **A valued-but-unpriced zone stand silently contributes zero.** The loop `continue`s when
  `valuation === undefined` (`zone-nav.ts:48`). No notice, evidence row or tool line marks
  the zone as unvalued, so an agent reading `get_nav_breakdown` cannot distinguish "zone is
  worth zero" from "zone has no terms and was skipped". `zoneGrowingLines` uses the same
  silent filter (`zone-observability.ts:169-175`), so the report also skips it.
- **The zone lines shown to the agent are a different valuation path.**
  `zoneGrowingLines` (`zone-observability.ts:151-261`) values zones with
  `refusedGrowingValueCents(zoneStand, zone.acres)` (`:138,189,214,230`) and never reads
  `state.gridQuality`; the scored NAV uses `zoneCropValues` with the `qDayByZone` multiplier.
  The `get_nav_breakdown` `zones` section therefore cannot reproduce `totalCents` after any
  zone quality change, even though `computeDetailedNav`'s comment claims "zone lines sum to
  growingCrops" (`scoring.ts:1916-1927`).
- **No per-zone value/quality line surfaces from `get_zone_detail`** (`observability.ts:1339-1371`),
  so the agent cannot inspect the exact `valuation` and `factor` used for a zone.

## How to fix

1. In `zoneCropValues:48`, emit a bounded notice/evidence row (e.g. `ZONE_VALUATION_MISSING`
   with field/zone id and day) or a `skippedZones` return field, and project it into
   `get_zone_detail`/`get_nav_breakdown`.
2. Unify the audit and settlement valuation: have `zoneGrowingLines` call one shared helper
   with `zoneCropValues`'s quality factor (or have `zoneCropValues` return per-zone lines that
   both `computeNav` and `computeDetailedNav` consume), keeping one authority as
   `lat.md/scoring.md#Single-authority valuation adjustments` requires.
3. Add `valuation`/`qualityFactor`/`valueCents` to `get_zone_detail` and to the NAV `zones`
   section so the agent can trace zone value → NAV.

**Evidence:** source-verified — `zoneCropValues:17-70 → scoring.ts:1469 → defaultPricers:306 →
scoreFarmRun:1291`; authority entry `authority-map.ts:71-78`; divergent visible path
`zoneGrowingLines:151-261 → get_nav_breakdown:1474-1477`. No runtime probe.
