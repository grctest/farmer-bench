# 05 — Zone value

## Scope

Trace `zoneCropValues`; is zone crop value consumed by scoring to produce NAV,
or left as an unused reader?

## What works

- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (17) is live. For each non-failed zone stand it resolves the stand's valuation terms, reads `state.gridQuality.fields[field.id].qDayByZone[zone.id]` (falling back to the field `qDay`, then 1), and applies that quality factor to `growingCropValueCents` / `perennialStandValueCents` for the zone's acres.
- It is consumed by `src/farmbench/engine/scoring.ts#cropAssetValues` (1580), which is the default `AssetPricers.cropValues` (scoring.ts:330), folded into `collectRawSums` (904) and therefore into `computeNav` (1141), `computeDetailedNav` (2049), and `scoreFarmRun` (1408).
- It returns `null` when a field has no live zone stands so scoring falls back to the field stand with no double count.
- Probe 3 confirms NAV tracks the zone quality factor: `growingCrops` 710 (flat) → 189 (big zone at 0.2) → 663 (small zone at 0.2).

## What is broken or missing

- **The NAV audit split disagrees with the scored total.** `src/farmbench/engine/zone-observability.ts#zoneGrowingLines` (164), which backs `get_nav_breakdown`'s `zones` section and `computeDetailedNav.zoneLines`, values each zone stand **without** the grid quality factor. Probe 3: with `qDayByZone` = {Z-01: 0.2, Z-02: 1.0}, the published zone lines still sum to 710 while `components.growingCrops` is 189.
- `reconcileNavBreakdown` only checks the total against its component buckets, so this per-zone divergence is not caught by the reconciliation gate.

## Evidence

- `probes/probe-03-live-zone-nav.seed1.out` — `growingCrops` moves; `zoneLinesSum` stays 710; `breakdownMatchesScoredTotal: false`.
- Source: `zone-nav.ts#zoneCropValues`; `scoring.ts#cropAssetValues` → `collectRawSums` → `computeNav`/`scoreFarmRun`; `zone-observability.ts#zoneGrowingLines`.

## Fix

Make `zoneGrowingLines` apply the same `gridQualityFactorFor(state, field.id, zone.id)` factor that `zoneCropValues` applies (or delegate the zone value to `zoneCropValues`). Add a reconciliation assertion that the `zones` lines sum to the `growingCrops` bucket on a gridded run.

