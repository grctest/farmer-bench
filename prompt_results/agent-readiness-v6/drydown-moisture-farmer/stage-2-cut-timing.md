# Stage 2 — Cut timing

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#harvest_field:418`, phase `*` | one entry | source-verified |
| Reachable | `registry-work-order-harvest.ts#createHarvestWorkOrder` | maturity/trafficability gates | source-verified |
| Executed | `crop-completion.ts#applyCropWorkOrderCompletion` | live completion | source-verified |
| Effective | `harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct`, `#moistureCoupledHarvestLossPct`; `calibrated-weather.ts#soybeanShatterBushelsPerAcre` | persisted weather truth; no caller override | source-verified |
| Observable | lot moisture/grade in observation | visible | source-verified |
| Settled | one lot/ledger posting | source-verified |
| Repeatable | second cut uses same helpers | source-verified |

## Complete trace

`harvest_field` prices humidity-calibrated dry-down and moisture-coupled loss from seeded weather; `harvest.ts#harvestGrade/#moistureDiscountCents` produce preview values; `harvestToInventory` writes one integer-quantity lot with moisture/grade. Caller price/weather marks are ignored or absent from the schema vocabulary. No source-verified finding.
