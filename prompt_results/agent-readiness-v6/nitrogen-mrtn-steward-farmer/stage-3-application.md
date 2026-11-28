# Stage 3 — Application (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Soil testing, catalog input ordering, fertiliser product/rate/acres application and lime are source-supported; caller-supplied nutrient credits/pool overwrites are not accepted as settlement truth.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `soil_test` (`*`) | `field-work.ts#fieldWorkToolEntries` | source-verified |
| `order_input` (M/A/E) | `inputs.ts#inputsToolEntries` | source-verified |
| `fertilise_field` / `apply_lime` (M/A/E) | `field-work.ts#fieldWorkToolEntries` | source-verified |
| Product/units | `fertilizer.ts#fertilizerNutrientApplication/#isFertilizerProductId` | source-verified |
| Soil pools | `soil.ts#applyNutrients/#applyLime` | source-verified |
| Test records | `soil-test.ts#createSoilTestRecord/#soilTestResultAvailable/#soilTestNitrateCredit` | source-verified |
| Work-order builder | `registry-work-orders.ts:1104-1113` | source-verified |

## Complete trace

- **Public tool/action & schema:** four tools, correct phases; `soil_test` supports standard/precision-grid sampling with delayed results.
- **Registration & availability:** `field-work.ts`/`inputs.ts` single entries; gated by inventory/cash/machine/operator.
- **Handler:** `fertilise_field` builds a work order using `authoritativeCreditedNRecommendation` (`:1113`); no caller nutrient-credit or pool-overwrite argument is accepted into soil truth.
- **Engine mutation:** `applyNutrients` updates kg/ha pools; `applyLime` updates pH; inventory reservation/consumption on activation; cash posting.
- **Scheduler/Night caller:** work-order completion and Night soil systems persist applications.
- **Persisted state/invariants:** unique test IDs; `nutrientMassBalance` (`soil.ts:902`) checks reconciliation.
- **Observation/alert:** `soilTestResultAvailable` gates pending-test disclosure; `buildObservation`.
- **Ledger/NAV settlement:** product cost posts once to ledger and NAV.
- **Exact source symbols:** `field-work.ts#fieldWorkToolEntries`, `inputs.ts#inputsToolEntries`, `fertilizer.ts#fertilizerNutrientApplication`, `soil.ts#applyNutrients`, `soil-test.ts#createSoilTestRecord`.

**No finding.** lb/ac↔kg/ha conversion, inventory reservation and no caller pool overwrite are source-supported.
