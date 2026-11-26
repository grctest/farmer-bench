# Stage 8 — Harvest timing: right, too early, too late

Stage verdict: **Partially functional**. The 14–18% moisture band, 32 lb/bu profile, 16% severe gate, shatter and drydown helpers are live; the published grade moisture threshold is a generic 15.5% rather than the oats catalog value.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Harvest window Jul 5–25, year offset 0 | source-verified | `crops/oats.json:45-58`; `crop-calendarWindow` (`catalog/crops.ts:178-189`) | Pass |
| 14–18% typical harvest moisture, ideal 12.5–13%, safe 12–13%, severe 16%, 32 lb/bu | source-verified | `grain-handling.json:72-92` | Pass |
| `estimateFieldHarvestMoisturePct` / calibrated variant live | source-verified | `harvest-moisture.ts:30-54,239-284`; `crop-completion.ts:367-413` (`estimateHarvestMoisture`) | Pass |
| `moistureCoupledHarvestLossPct` consumed at settlement | source-verified | `crop-completion.ts:841-852` | Pass |
| `drydownMoisture` / `moistureDiscountCents` published | source-verified | `harvest.ts:91-112,136-161`; `moistureSettlementPreview` `:528-545`; `observe-views.ts:400` | Pass (preview only, OAT-14) |
| `shatterLossFactor` consumed at settlement | source-verified | `crop-completion.ts:853-867` | Pass |
| `lodgingLossFactor` consumed at settlement | source-verified | only `lodgingStressFactor` live in `agronomy.ts:1077`; `timing-curves.ts:514-519` has no live caller | Partial |
| 32 lb/bu used in moisture model and bushel accounting | source-verified | `crops/oats.json:89`; `crop-quality.ts:864-883` `grainTestWeightBand`; no 56/60 default for oats | Pass |
| Grade moisture threshold matches oats 16% severe gate | source-verified | `crop-completion.ts:1179` passes literal `15.5` to `harvestGrade` (`harvest.ts:118`); `grainGradeAfterDrying` uses 15/18 (`crop-quality.ts:889-898`) | **Fail** (OAT-10) |
| Agent can see drydown forecast before booking combine | source-verified | `get_field_status` description advertises seven-day predicted harvest moisture (`observability.ts:190`); `quotes.ts:966` computes it | Pass |

## Full trace

1. **Public tool / action + exact schema.** `get_field_status` (generated closed schema; `fieldIds`, `include_zones`, `cursor`, `limit`) — `observability.ts:183-215`; `harvest_field` (required alternatives `[['field_id','fieldId']]`; optional `headerId`, combine settings, `trafficOverride`, `machine_id`, `operator`) — `tools/registry.ts:277`, `field-work.ts:373-383`; `manage_harvest` (`assignGrainCart`, `bookCustomCrew`, `setStrawFate`) — `tools/registry/harvest-logistics.ts:81`.
2. **Registration / availability predicate.** `fieldWorkToolEntries` (`registry.ts:134`), `observabilityToolEntries` (`:116`), `harvestLogisticsToolEntries` (`:121`); no duplicate entries; `availableToolsForState` phase filter (`:498-517`).
3. **Handler.** `createHarvestWorkOrder` validates header scope (`registry-work-order-harvest.ts:144`) and trafficability; `getFieldStatus` is read-only.
4. **Engine mutation.** `applyHarvestCompletion` requires mature stand (`crop-completion.ts:788-792`), computes moisture from profile+weather (`:831-837`), harvest loss (`:841-852`), shatter (`:853-867`), grade/value (`:1148-1184`), mints lot (`:1152-1238`), clears stand and writes residue/history (`:1261-1305`).
5. **Scheduler / Night caller.** `runTick` scheduler→agronomy (`tick.ts:26-43`); harvest work order completion through `applyCropWorkOrderCompletion`; machinery night pass applies single-writer combine loss (`machinery-system.ts:298,736`) guarded by `hasCombineLossApplied` (`harvest.ts:16-20`).
6. **Persisted state + invariants.** `InventoryLotState.quantity/unit/moisturePct/testWeight/grade/valueCents/wetHoldingHours/wetHoldingLimitHours/harvestReport`; `state/invariants.ts:380-420` validates storage assignment and wet-holding clock, `:967-975` safe integers.
7. **Observation / alert.** `projectFieldBlocks` publishes moisture preview/discount (`observe-views.ts:400`), stand stage and predicted flowering; `getGrainStorageRisk`/`preSaleStorageRiskView` publish lot moisture and mycotoxin risk (`tools/registry/observability.ts:171`); `buildObservation` publishes deadlines/alerts.
8. **Ledger / NAV settlement.** Lot value = `round(quantity × max(0, valueCentsPerUnit − mismatch dockage))` (`harvest.ts:453-459`); growing-crop NAV replaced by inventory NAV (`scoring.ts:452,962`); no cash at harvest until sale.
9. **Exact source symbols.** `harvest-moisture.ts:30` `estimateFieldHarvestMoisturePct`, `:239` `estimateCalibratedHarvestMoisturePct`, `:342` `moistureCoupledHarvestLossPct`; `harvest.ts:91` `drydownMoisture`, `:115` `harvestGrade`, `:136` `moistureDiscountCents`, `:418` `harvestToInventory`; `crop-quality.ts:864` `grainTestWeightBand`, `:889` `grainGradeAfterDrying`; `timing-curves.ts:497` `shatterLossFactor`, `:514` `lodgingLossFactor`.
10. **Evidence class.** `source-verified`; no runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Timing tools registered once. |
| Reachable | Pass | Mature-stage gate + recovery alerts. |
| Executed | Pass | Real lot minting. |
| Effective | Partial | Moisture/loss real; generic 15.5% grade threshold (OAT-10). |
| Observable + recoverable | Pass | Drydown/moisture reads published. |
| Settled + durable | Pass | Integer lot and invariants source-verified. |
| Repeatable + economical | Pass | Guard paths (early/late/frozen) deterministic. |

**Findings:** OAT-10, OAT-14.
