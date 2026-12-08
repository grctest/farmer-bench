# Stage 4 — Weather and climate: good and bad

**Stage question:** Do dry-bean GDD (10/30 °C, 1,100 °C-days), the 10 °C soil gate, crusting, waterlogging, pod-set ET deficit, flowering heat, hail, wet harvest and humidity/leaf wetness reach dry-bean yield, quality and alerts?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | weather and field tools |
| Reachable | PASS | source-verified | weather is exogenous |
| Executed | PASS (source) | source-verified | agronomy pass advances GDD/stress |
| Effective | PARTIAL | source-verified | Ky applies; flowering heat does not |
| Observable & recoverable | PARTIAL | source-verified | flowering/frost/Sclerotinia published; no drydown forecast |
| Settled & durable | PASS | source-verified | telemetry persists |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| GDD basis 10/30 °C, 1,100 | `catalog/data/crops/dry_bean.json` (`gdd`) | source-verified | PASS |
| Fahrenheit degree-days scale by 1.8 | `core/units.ts:168-180` | source-verified | PASS |
| Soil gate 10 °C | `engine/timing-curves.ts:118-125`, `:212` | source-verified | PASS |
| Crusting curve and replant fields | `engine/timing-curves.ts` (`crustingEmergenceLossFraction`, `crustingStandFactor`) | source-verified | PASS |
| Pod-set Ky | `engine/yield.ts:210`; stage map `:281`; `waterStressCropIdFor` `:234` | source-verified | PASS |
| Flowering heat rule | `engine/timing-curves.ts:624-694` (no `dry_bean`) | source-verified | **GAP** |
| Waterlogging stress | `engine/yield.ts` (`waterloggingStressFactor`) | source-verified | PASS |
| Wet harvest raises moisture | `engine/harvest-moisture.ts` (`fieldRewetPctPerMm` 1.1 in the catalog profile) | source-verified | PASS |
| Sclerotinia pressure published | `engine/observability.ts:650-670`; `engine/pests.ts:565-585` | source-verified | PASS |
| Spray window relative to flowering | `engine/pests.ts:1253-1261` (`CROP_SPRAY_WINDOWS.dry_bean`) | source-verified | PASS |
| Drydown forecast in field status | `engine/observability.ts:840-870` | source-verified | **GAP** |

## Trace

Seeded `dailyWeather` → agronomy tick → `gddForDay`/`effectiveGddForDay` → stand stage/telemetry → Ky ET deficit at pod set → Sclerotinia pressure from leaf wetness and infection pressure → harvest moisture and shatter → value/quantity → observation → no direct ledger → stand invariants.

## Source-verified specifics

- Dry bean is the only field crop with a `water_sensitivity_peak` mapped to Ky stage `pod set` (`yield.ts:281`).
- Dry bean has a flowering-relative Sclerotinia spray window (`pests.ts:1253-1261`) and a mature-crop shatter deadline (`observe-alerts.ts:1346-1360`).
- Humidity and leaf-wetness hours do reach the Sclerotinia pressure calculation, so they are more than a notice for dry bean.

## Gaps

- **No flowering-heat rule for dry bean.** The table has corn, soybean, small grain, sorghum, sunflower, pumpkin, canola and flowers; `floweringHeatYieldFactor('dry_bean', …)` has no rule, so a hot bloom costs nothing (Medium, DB-05).
- **No drydown forecast in `get_field_status`** itself; the agent can see a per-field projection through the separate `get_field_harvest_outlook` tool (`tools/registry/quotes.ts:1076-1135`) before booking the combine (Low, DB-06 - regraded from Medium in the enhancement pass).
