# Findings and fixes: `fertilizer-p2o5` / `fertilizer-k2o`

Counts: **Critical 0 · High 1 · Medium 2 · Low 7**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

| ID | Severity | Title |
|---|---|---|
| PK-1 | Medium | P/K runoff gated to "managed" fields |
| PK-2 | Low | Field-status runoff bypasses the managed-field gate |
| PK-3 | Low | P/K burn thresholds effectively unreachable in a year |
| PK-4 | Low | P stratification always booked as surface; no K analogue |
| PK-5 | Low | No P/K stage window or duplicate-application guard |
| PK-6 | Low | Alert is a pool threshold, not a runoff/sufficiency projection |
| PK-7 | Medium | Economics not evidenced |
| PK-8 | Low | P/K maximum rate enforced but not published |
| PK-9 | Low | `fertilise_field` fallback schema over-advertises keys |
| PK-10 | High | `RATE_ABOVE_MAX` rejection is an unregistered code → HARNESS_ERROR |

## PK-1 (Medium) P/K runoff gated to "managed" fields

- **Evidence:** `runoffForField` returns `{0,0}` unless the field has a crop stand, residue or an erosion record (`src/farmbench/engine/soil.ts:1392-1397`); agronomy only computes runoff when `managedField` (`src/farmbench/engine/agronomy-field-weather.ts:157-160, 357-367`).
- **Why it matters:** the most likely P/K application window is pre-plant on a bare field, where the documented runoff loss cannot occur even with high P/K and heavy rain.
- **Exact fix:** treat a non-zero P/K pool or a recent P/K application record as managed, or compute runoff whenever the pool exceeds the agronomic band.
- **Positive regression:** bare field, P above 12 kg/ha, 25 mm rain → non-zero P runoff applied to the pool.
- **Negative regression:** bare field below the band → zero runoff.

## PK-2 (Low) Field-status runoff bypasses the managed-field gate

- **Evidence:** `src/farmbench/engine/observe-views.ts:2997-3006` calls `phosphorusPotassiumRunoffKgHa` directly; `src/farmbench/tools/registry/observability.ts:2538-2555` uses gated `runoffForField`.
- **Why it matters:** two agent-facing readouts can disagree on a bare field; the status view can show a loss the tick never applies.
- **Exact fix:** use `runoffForField` in `observe-views.ts` so displayed and settled runoff share one authority.
- **Positive regression:** bare high-P field → status runoff 0, equal to settlement.
- **Negative regression:** cropped high-P field after heavy rain → status equals applied loss.

## PK-3 (Low) P/K burn thresholds effectively unreachable in a year

- **Evidence:** `phosphorusBurn`/`potassiumBurn` require soil P/K > `PK_BURN_MIN_SOIL_KGHA` (1500) and ratio > `PK_BURN_RATIO_TRIGGER` (25) (`src/farmbench/engine/spatial-nutrients-spray-health.ts:88-98, 276-299`); opening pools are 10-20 (P) and 90-150 (K) (`src/farmbench/engine/soil.ts:172-186`); the per-order cap is 300 lb/ac (`src/farmbench/engine/nutrient-timing.ts:458-475`).
- **Why it matters:** the documented burn/waste penalty for P/K over-application cannot be observed in the scored horizon; excess is penalised only through runoff and erosion.
- **Exact fix:** recalibrate the P/K burn trigger to the reachable pool band (or state explicitly that burn is multi-season only), and add a bounded salt-index/antagonism term at high single-season rates.
- **Positive regression:** 300 lb/ac P₂O₅ on a low-test field reduces quality versus a 100 lb/ac band.
- **Negative regression:** 100 lb/ac → no burn.

## PK-4 (Low) P stratification always booked as surface; no K analogue

- **Evidence:** only `fertilizer-p2o5` updates stratification, with `surfaceApplied: true, tillage: false` unconditionally (`src/farmbench/engine/crop-operations.ts:668-677`; `src/farmbench/engine/soil.ts:1342-1352`); no K update exists.
- **Why it matters:** an incorporated P application is recorded as surface placement, and K placement memory is absent, so `soilMemoryYieldFactor` cannot distinguish placement.
- **Exact fix:** derive `surfaceApplied`/`tillage` from the order's implement/tillage context and add a K stratification field or document the omission.
- **Positive regression:** incorporated P lowers stratification versus surface P.
- **Negative regression:** surface P unchanged from today.

## PK-5 (Low) No P/K stage window or duplicate-application guard

- **Evidence:** `createFertilizerWorkOrder` has no idempotency key (`src/farmbench/tools/registry-work-orders.ts:1190-1674`); `isTopDressPastCutoff` covers N crops only (`src/farmbench/engine/nutrient-timing.ts:269-293`).
- **Why it matters:** a retried call doubles the application when inventory allows; there is no documented P/K timing window.
- **Exact fix:** reject an identical open order or accept an idempotency key; document the deliberate absence of a P/K window.
- **Positive regression:** identical second call → `DUPLICATE_ORDER`.
- **Negative regression:** intentional second pass → accepted.

## PK-6 (Low) Alert is a pool threshold, not a runoff/sufficiency projection

- **Evidence:** `nutrient:status` fires on erosion or P > 12 / K > 90 (`src/farmbench/engine/observe-alerts.ts:1183-1192`); no alert consumes `runoffPKgHa` or Liebig sufficiency.
- **Why it matters:** actual runoff and deficiency are only visible by polling `get_nutrient_status`.
- **Exact fix:** emit an alert when computed runoff > 0 or P/K sufficiency projects below a threshold, naming `fertilise_field`.
- **Positive regression:** high-P field after heavy rain raises the alert.
- **Negative regression:** balanced field stays quiet.

## PK-7 (Medium) Economics not evidenced

- **Evidence:** provisional sufficiency (`src/farmbench/engine/crop-nutrients.ts:158-188`); no committed fixed-seed P/K response benchmark.
- **Why it matters:** profitability cannot be claimed from source.
- **Exact fix:** add a committed fixed-seed P/K response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** the committed report reproduces the same net return for seed 42.
- **Negative regression:** an unfertilized control returns less by a documented margin.

## PK-8 (Low) P/K maximum rate enforced but not published

- **Evidence:** `FERTILIZER_MAX_RATE_LB_PER_ACRE['fertilizer-p2o5'|'fertilizer-k2o']` (`src/farmbench/engine/nutrient-timing.ts:458-475`), `RATE_ABOVE_MAX` (`src/farmbench/tools/registry-work-orders.ts:1304-1320`), no schema/observation field.
- **Why it matters:** the agent learns the cap only by rejection (F-I2 caveat partially stale).
- **Exact fix:** publish the cap in `get_crop_guide` or the `fertilise_field` description.
- **Positive regression:** 301 lb/ac → `RATE_ABOVE_MAX`; negative: 300 accepted.

## PK-9 (Low) `fertilise_field` fallback schema over-advertises keys

- **Evidence:** `schemaWithExtraArgs` merges `fallbackArgKeysFor` including `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry/schema-extras.ts:20-46`).
- **Why it matters:** the model sees keys the handler never reads (F-I4).
- **Exact fix:** add an explicit `fertilise_field` key list to `TOOL_ARG_KEYS_BY_NAME`.
- **Positive regression:** schema keys equal the handler surface (`tests/unit/tool-schema-parity.test.ts`).
- **Negative regression:** legacy camelCase aliases still validate.

## PK-10 (High) `RATE_ABOVE_MAX` rejection is an unregistered code → HARNESS_ERROR

- **Evidence:** the shared fertilizer handler returns `code: 'RATE_ABOVE_MAX'` above the P₂O₅/K₂O cap (`src/farmbench/tools/registry-work-orders.ts:1304-1320`), but the literal is absent from the result-code union (`src/farmbench/tools/tool-codes.ts`); the dispatcher converts unregistered codes into `HARNESS_ERROR` and records them in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **Why it matters:** a 301 lb/ac order is an agent mistake, not a harness fault, yet it is scored as one. The cap works; only its code is unregistered.
- **Exact fix:** register `RATE_ABOVE_MAX` in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (`src/farmbench/tools/tool-codes.ts`), or return the registered `VALIDATION_ERROR` with the same data.
- **Positive regression:** 301 lb/ac → status `rejected`, code `RATE_ABOVE_MAX`, `harness: false`.
- **Negative regression:** 300 lb/ac → accepted, no harness error.
