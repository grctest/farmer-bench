# Stage 5 — Economic threshold and treatment

**Status: Partially functional (source-verified).** The threshold is live in the alert/scout path
and the vertebrate floor; the treatment booking, label/PHI/REI/buffer and calibration gates are
live and charge 2,200¢/acre. The ledger understate/complicates the cost (F-05).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` | `pests.ts:1146-1180` | source-verified |
| Live in alert decision | `pestObservationAlerts` → `pestTreatmentDecision` (`pests.ts:808`) | source-verified |
| Live as the vertebrate pressure floor | `wildlife.ts:419` calls `economicThresholdPressure` | source-verified |
| Live in scouting | `field-work-advisory.ts:184` `pestTreatmentDecision` | source-verified |
| Live in `info-economy` forecast | `info-economy.ts:825` | source-verified |
| Treatment requires fresh scouting (guild matching) | `field-work-resistance.ts:130-260` (`sprayThresholdBlock`) | source-verified |
| Label/PHI/REI/buffer gates | `work-order-label-checks.ts:283-320` (`BLOCKING_LABEL_REASONS`) called from `createSprayWorkOrder` (`registry-work-orders.ts:2325`) | source-verified |
| Calibration/setup gates | `createSprayWorkOrder` (`registry-work-orders.ts`) + `sprayEfficacyForField` | source-verified |
| 2,200¢/acre charge from state | `pestTreatmentChargeCents` via `weedCompletionCharges` (`agronomy.ts:804-862`) → `settleAgronomyCharges` (`agronomy-charges.ts:81-103`) | source-verified |
| Caller-supplied efficacy/cost absent | `spray_field` handler reads only product/rate/setup; `treatmentProfileForGuild` picks the profile | source-verified |

## Trace

- **Public tool/action:** `spray_field` (order 15, `field_work`, `M/A/E`), `scout_field` (17.5, `*`).
- **Schema:** `schemaWithExtraArgs('spray_field','field_work', ZONE_SCOPE_PROPERTIES)` and
  `REQUIRED_TOOL_ARGS` (`field_id`|`fieldId`, `product_id`|`productId`, `rate_l_ac`|`rateLPerAc`).
- **Availability:** domain `field_work`; no state predicate. `spray_field` is phase `M/A/E`.
- **Validation/normalization:** `invokeTool` → `normalizeToolArgKeys` →
  `projectile`/`validate` with `aliasExpandedSchema`.
- **Handler:** `field-work.ts:348` → `createSprayWorkOrder` (`registry-work-orders.ts:2001`).
- **Engine mutation:** spray completion in `crop-operations.ts` (status, REI, plant-back,
  sprayApplications, beneficial kill).
- **Night caller:** `weedCompletionCharges` in `createAgronomySystem` Night.
- **Persisted state:** `state.workOrders`, `field.rei`, `field.plantBackUntilDay`,
  `field.sprayApplications`, ledger posting.
- **Observation/alert:** `pestObservationAlerts` (enabling tool `spray_field`), scouting
  `epidemiology.treatment`.
- **Ledger/NAV:** `crop_protection` debit / `cash` credit in `agronomy-charges.ts`, deduped by
  `weedChargeOrderTag`.
- **Invariants:** work-order state and ledger balance invariants apply; `assertFieldChemicalState`
  bounds resistance.

## Notes / defects

- The economic threshold uses the catalog crop value (`pestCropValueCentsPerAcre` = 80,500¢/acre
  for soybean) with the profile 2,200¢/acre cost and 0.2 × 0.8 = 0.16 → ≈ 17.1 % pressure.
- The catalog insecticide purchase is charged separately at `order_input` (3,400¢/L), so the
  ledger cost is higher than the threshold's 2,200¢/acre (F-05).
- `pestTreatmentDecision` does not disclose `stageSusceptible` back to the agent (F-04).
