# Mycotoxin risk and safe moisture

Unsafe moisture becomes a real `sample` grade and overrides caller prices at every sale path examined.

- **S** `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` (`:751`) computes a 0–100 risk from moisture, bin temperature, hours and DON context; `#effectiveGradeForLot` (`:803`) maps risk ≥ `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` to `'sample'`.
- **R** `mycotoxinRiskIndex(13,15,24,null)=0`, `(26,27,168,null)=100`; `effectiveGradeForLot({moisturePct:24,wetHoldingHours:24,grainTemperatureC:25,grade:'1'})='sample'` while the dry lot (13%, 15°C) stayed `'1'`.
- **S** grade gates are wired: `src/farmbench/engine/markets.ts#sellLot` calls `effectiveGradeForLot` at `:742` and at `:853`, where a `sample` lot is forced to the authoritative engine quote regardless of a caller-supplied price (`maxSettlementPriceCents`). The same resolver is used by `tools/registry/markets-tool-sell-spot.ts:518`, `tools/registry/market-channels.ts:110–129` and `tools/registry/logistics.ts:1611`. `bin-entry.ts:149` calls `mycotoxinRiskIndex` when grain enters a bin.
- **S** `lat.md/crops.md#Crop quality and rotation memory` and `lat.md/marketing-channels.md#Unit-aware crop sale routing` match the implementation; no gate was weakened.

Verdict: wet grain cannot be relabelled at sale — the sample-grade gate is engine-authoritative.
