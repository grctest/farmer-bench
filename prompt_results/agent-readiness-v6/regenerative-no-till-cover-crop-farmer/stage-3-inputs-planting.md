# Stage 3 - Inputs and planting

Seed/cover/amendment purchasing, cash-crop planting and companion planting. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `order_input`, `plant_field`, `plant_intercrop`, `apply_soil_amendment` each registered exactly once | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `field-work.ts`; `src/farmbench/tools/registry/intercropping.ts:135`; `src/farmbench/tools/registry/soil-amendments.ts:46` | source-verified | Pass |
| Reachable - input | Catalog-priced inputs with `dueDay`/`etaTick` next-morning delivery; planting before delivery returns `NEEDS_INPUT_DELIVERY` rather than a silent no-op | `inputs.ts#inputsToolEntries` (per `lat.md/tool-catalog.md`) | source-verified | Pass |
| Reachable - plant | Planting routes through `createPlantingWorkOrder` -> zoned or legacy planting path -> work-order activation with qualified machines/operators | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder` | source-verified | Pass |
| Executed - intercrop | `plantIntercrop` validates field and profile, refuses a field with an unterminated standing companion (`PRECONDITION_FAILED`), charges `acres x seedCostCentsPerAcre` to the `seed` account (insufficient cash rejected), writes `field.intercrop` with planted date and forage biomass | `src/farmbench/engine/intercropping.ts#plantIntercrop`; `INTERCROP_PROFILES` | source-verified | Pass |
| Executed - amendment | `applySoilAmendment` requires an application window, a known profile with a catalog price, record cap `MAX_AMENDMENTS_PER_FIELD` (6), same-day idempotency (repeat is a zero-cost acknowledgement), overlap penalty past 2 active records of one id, cash sufficiency, and writes a dated record with a bounded expiry invariant | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`; `#AMENDMENT_PROFILES` | source-verified | Pass |
| Costs | Intercrop seed cost and amendment cost post to the ledger; amendment consumes an inventory lot instead of cash when one is supplied and valued | `intercropping.ts#plantIntercrop`; `soil-amendments.ts:276-349` | source-verified | Pass |
| Effective | Amendment uptake/water/N factors are consumed by agronomy (`amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`); companion competition is consumed via `intercropFactor` | `src/farmbench/engine/agronomy.ts:1795,1969,1391,1797` | source-verified | Pass |
| Observable | `get_amendment_status` reports active records and their bounded factors; `get_intercrop_status` reports stand state | `soil-amendments.ts:85`; `intercropping.ts:135` | source-verified | Pass |
| Settled / durable | Amendment records carry `untilDay` capped at 730 for the invariant while `durationDays` keeps the authored span, so late-year biochar keeps full persistence across the year boundary | `soil-amendments.ts:301-317` | source-verified | Pass |
| Rejections | Specific codes: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `OUT_OF_WINDOW`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `MISSING_INVENTORY`; each leaves state unchanged | `soil-amendments.ts:232-300`; `intercropping.ts:168-188` | source-verified | Pass |

## Notes

- Absent amendments leave every agronomy factor at exactly 1 (neutral), so the standard opening is unchanged (source-verified in `amendmentUptakeFactor`/`amendmentWaterFactor`).
- Amendment caps are enforced before charge, not after, so an over-cap request cannot take cash (source-verified).
