# Stage 3 — Per-zone GDD, maturity and repeat-cut parity (flower field zones)

Verdict: **Partially functional** [source-verified].

- `advanceZoneTick`/`advanceAllZones`, `isZoneMature` and `remainingSeasonGdd` advance each zone; a per-zone flower cut counter is persisted and incremented by the cut; `harvestZone` enforces the cut window and count.
- **Gap F-11/F-11a (High)**: `ZONE_GDD_TARGETS` and `ZONE_GDD_BASE_C` have no entries for `cut_flowers` or `sunflower_flowers`, so zones use the generic fallback target 1200 and base 10 °C instead of the catalog cutting contract (four Celsius cycles for cut flowers). Parity across zones therefore exists, but on the wrong curve.
- Trace: `crop-zones.ts:135-170`, `:504-520`.
