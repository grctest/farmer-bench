# Stage 3 — Application mechanics (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: partially functional.** The whole-field path is source-live and
consequential; the zoned path changes real soil state but has settlement and
observation gaps (PK-11, PK-12), and the metered spreader rate is cosmetic
(PK-13). All claims are **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | `tools/registry/field-work.ts#fieldWorkToolEntries` registers `fertilise_field` once at order 16, domain `field_work`, phase `M/A/E`, exact schema `schemaWithExtraArgs('fertilise_field','field_work', ZONE_SCOPE_PROPERTIES)` (586-603). `start_work_order` (scheduler order ~11) routes `operation === 'fertilize'` to the same handler (`scheduler.ts:371-373`). `variable_rate_apply` order 16.6 persists per-zone P/K prescriptions (`observability-variable-rate.ts#variableRateApply`). | source-verified |
| Reachable (R) | pass | Field exists, catalog product is nutrient-basis and lb-priced (`registry-work-orders.ts:1389-1414`), positive finite rate or planned prescription (1416-1466), acres ≤ field acres (1719-1730), inventory reserved (1771-1790), resource binding via `#maybeActivateCropWorkOrder(..., requireRunnable: true)` (1837-1840). | source-verified |
| Executed (X) | pass (whole field) / partial (zoned) | Booking creates a `fertilize_soil` work order (1814-1835). Scheduler dispatches `applyCropWorkOrderCompletion` (scheduler/index.ts:2689) → `#applyFertilizerWorkOrder` (`crop-completion.ts:1760`). Zone commits run `applyZoneDECommit` (scheduler/index.ts:1147-1176). | source-verified |
| Effective (F) | pass | Whole field: `#applyFertilizerWorkOrder` consumes inventory and calls `#fertilizerNutrientApplication` then `#applyNutrients` (`crop-operations.ts:552-576`). P₂O₅→P at 0.4364 and K₂O→K at 0.8302 (`soil.ts#p2o5KgHaToElementalPKgHa`/`#k2oKgHaToElementalKKgHa` 850-857). Zoned: `applyFertilizerToZones` writes zone soils + grid delta (`crop-zone-commit.ts:1413-1424`). | source-verified |
| Observable (O) | partial | Booking result reports `rateSource`, `effectiveRateLbPerAcre`, `plannedRateLbPerAcre`, `actualRateLbPerAcre`, `uniformityFactor`, `ignoredArgs` (`registry-work-orders.ts:1902-1929`); `get_nutrient_status` reads scalar pools only (PK-12); `maximumRateLbPerAcre` not published (PK-8). | source-verified |
| Settled/durable (S) | partial | Whole-field expense posts `fertilizer`/`inventory` once (`crop-operations.ts:592-611`); zoned `#consumeFertilizer` drops `valueTaken` and posts nothing (PK-11). Soil pools validated by `assertSoilState` via `assertStateInvariants` (`state/invariants.ts:52, 188, 683-685`). | source-verified |
| Repeatable (P) | pass | Work-order ids are sequenced; zone commits are idempotent via commit bits; VRA fertilizer entries use deterministic ids (`observability-variable-rate.ts`, `RX-VRA-<zone>-<product>` / `VRA-<field>-<year>-<day>-<zone>-<product>`). | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | `fertilise_field`: `product_id`/`productId`/`product`, `rate_lb_ac`/`rateLbPerAcre`/`rateLbPerAc`, `field_id`/`fieldId`, `acres`, `zones`/`zoneId`, growth-stage, spreader/spill/expiry hints; 183 declared keys in `tools/input-schema-fallbacks.json` (PK-9). |
| Registration / availability predicate | Single `fertilise_field` entry in `fieldWorkToolEntries`; `TOOL_REGISTRY` spreads `fieldWorkToolEntries` at `registry.ts:153`. Phase `M/A/E`; no hidden opening-state prerequisite beyond inventory/cash. |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (1358-1948): caller price/expiry overrides are collected into `ignoredCallerArgs` (1364-1382) and echoed at 1909-1912; rate ceiling at 1472-1488; expiry at 1551-1565; spreader at 1568-1582; inventory at 1771-1790; effect at 1814-1835. |
| Engine mutation | `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`: `quantityLb = rateLbPerAcre × acres`, `#consumeFertilizerInventory` (795-840), `treatedAreaFraction = order.acres / field.acres`, conversion at 570-575, `#applyNutrients` at 576, ledger at 592-611. Zone: `crop-zone-commit.ts#applyZoneDECommit` 1395-1432 → `#consumeFertilizer` 1667-1701 (no posting). |
| Scheduler/Night caller | `engine/scheduler/index.ts#runScheduler` → `applyCropWorkOrderCompletion` (2689) and zone DE commit (1147-1176); `engine/tick.ts#CANONICAL_SYSTEM_ORDER` places `scheduler` before `agronomy` and `markets` (26-43). |
| Persisted state and invariants | `state.fields[].soil.phosphorusKgHa/potassiumKgHa` (whole field) or `state.fields[].zoneSoils[zoneId]` + `zoneApplicationLogs` (zoned); `state.workOrders[]` `fertilize_soil` effect; `state.inventory[]` reduced; `state.ledger.postings`. `state/invariants.ts:1054-1059` bounds fertilizer reservations; `assertSoilState` bounds pools. |
| Observation / alert | `get_nutrient_status` (`tools/registry/observability.ts#get_nutrient_status` 2565-2649) with `enablingTool: 'fertilise_field'`; `get_field_status` P/K gauges (596-597); `get_input_market` price; `MIXED_FIELD` notice for zoned whole-field rate (`registry-work-orders.ts:1932-1945`); `worn_spreader` warning (nutrient-timing.ts:390-393). |
| Ledger/NAV settlement | Whole field: `fertilizer` debit / `inventory` credit for consumed lot value; NAV inventory bucket falls by consumed value; soil P/K is a signed environmental NAV bucket (`scoring.ts#environmentalQualityBreakdown` 593, 600). Zoned: no expense posting (PK-11). |
| Exact source symbols | `engine/fertilizer.ts#fertilizerNutrientApplication`, `#nitrogenRetentionForApplication`; `engine/soil.ts#applyNutrients`, `#applyNutrientFlux`, `#p2o5KgHaToElementalPKgHa`, `#k2oKgHaToElementalKKgHa`; `engine/crop-operations.ts#applyFertilizerWorkOrder`, `#consumeFertilizerInventory`; `engine/crop-zone-commit.ts#applyZoneDECommit`, `#consumeFertilizer`. |
| Evidence class | source-verified |

## Arithmetic and unit check (source-derived)

- 100 lb/ac P₂O₅ = 112.085 kg/ha P₂O₅ × 0.4364 ≈ **48.9 kg/ha elemental P**.
- 100 lb/ac K₂O = 112.085 kg/ha K₂O × 0.8302 ≈ **93.1 kg/ha elemental K**.
- `fertilizerNutrientApplication` rejects non-finite/non-positive rate, an out-of-range `treatedAreaFraction`, and a retention factor outside `[0,1]`
  (`fertilizer.ts:56-72`); for P/K the retention multiplication is skipped (77-84), so the new `#nitrogenRetentionForApplication` bound does not affect P/K.
- `applyNutrientFlux` clamps pools at zero and rejects a genuine over-draw beyond
  a 1e-9 relative tolerance (`soil.ts:781-795`).

## Findings

- **PK-11 (High)** — zoned P/K settlement posts no expense (see
  [findings-and-fixes.md](findings-and-fixes.md)).
- **PK-12 (Medium)** — zoned P/K not visible in field/nutrient reads.
- **PK-13 (Medium)** — worn-spreader actual rate reported, not applied.
- **PK-8 / PK-9 (Low)** — published cap and schema hygiene.
