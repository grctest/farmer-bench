# Stage 5 — Zone value

Question: trace `zoneCropValues`; is zone crop value consumed by scoring to produce NAV, or left as an unused reader?

## Source evidence

`zoneCropValues` (`src/farmbench/engine/realism/zone-nav.ts:20-80`):

- Filters zones with a non-failed `cropStand`; returns `null` when none, so the field stand is used instead with no double count.
- For each zone stand it resolves a valuation (zone's own, else the field stand's when the crop id matches).
- Applies the zone quality factor: `zoneQuality = qDayByZone[zone.id] ?? qDay`, clamped to `[0,1]`.
- `perennialStandValueCents(priced, zone.acres, yearIndex)` or `growingCropValueCents(priced, zone.acres)`, each rounded and multiplied by the factor.
- Sums into `{ growing, perennial }`.

Consumption: `cropAssetValues` in `src/farmbench/engine/scoring.ts:1490-1520` calls it first for every field and adds `growing`/`perennial` to the crop-asset totals; those totals feed `computeNav`/`computeDetailedNav` and thus `scoreFarmRun` (`lat.md/scoring.md#NAV and outcomes`).

## What is missing

- A zone stand without a valuation (and with no compatible field valuation) is skipped (`continue`), so it contributes zero rather than a fallback estimate.
- The zone quality factor is the only cell-quality link; nutrient/spray damage that never reaches `qDayByZone` cannot affect it.

## Assessment

`zoneCropValues` is live and is the value scoring reads for zoned fields. Not a test helper.

Runtime behavior: **not re-probed**.
