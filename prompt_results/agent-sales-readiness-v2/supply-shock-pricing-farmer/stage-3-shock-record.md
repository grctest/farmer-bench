# Stage 3 - Shock record

Question: does `createSupplyShockRecord` produce a real commodity-specific record with magnitude and duration?

## Verdict

Partially functional. The record is real, persisted, category-specific and dated, and its magnitude and duration come from the catalog. But `severity` is stored and never prices anything, and every shock created on the same day shares one duration draw.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `supply-shocks.ts#createSupplyShockRecord` (20-71) | source-verified | Pass |
| Category-specific | `category: definition.category`, `affectedProductCategories`, resolved `affectedProductIds` (52-60) | source-verified | Pass |
| Magnitude | `priceMultiplier`, `rationingPct` copied from the definition (53-55) | source-verified | Pass |
| Severity stored | `severity: clamp(severityOverride ?? definition.severity, 0, 1)` (57-61) | source-verified | Pass |
| Duration seeded within the catalog band | `min + floor(draw * (max - min + 1))` (33-45) | source-verified | Pass |
| Duration draw independent per shock | Coordinate is `'duration'` with no shock id | source-verified | **Gap - NEW-01** |
| Expiry date | `addDays(...)` (46-48) | source-verified | Pass |
| Invalid date rejected | `RangeError` (27-29) | source-verified | Pass |
| Persisted | `SupplyShockRecordState` in `state.supplyShocks.records` (`advanced-systems-state.ts:329-360`) | source-verified | Pass |
| Severity used in price | `supplyShockPriceMultiplier` (112-123) ignores it | source-verified | **Gap - SS-2** |
| Severity used in rationing | `supplyShockRationingPct` (141-156) ignores it | source-verified | **Gap - SS-2** |

## Trace

A record carries a stable id, the catalog shock id, its category, active status, start and expiry dates, severity, multiplier, rationing cap, substitutes and the resolved product ids. It is appended to persisted state by the annual advance. The duration is drawn once per created shock from the `supply.shocks` stream, but because the coordinate omits the shock id, two different shocks created the same day draw the same uniform and only their catalog bands differ. Severity is exposed to readers but no pricing or rationing formula reads it, and no caller passes an override.

## Findings

- **SS-2 (Medium)** - severity never affects price or rationing.
- **NEW-01 (Low)** - duration draw omits the shock id.

See [findings-and-fixes.md](./findings-and-fixes.md).
