# Findings and fixes: `fertilizer-n`

Counts: **Critical 0 · High 1 · Medium 4 · Low 6**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

| ID | Severity | Title |
|---|---|---|
| N-1 | Medium | Worn-spreader metered rate recorded but never settled |
| N-2 | Medium | Rain-driven urea volatilisation unreachable from the live application |
| N-3 | Medium | Wet-spring retention is caller-driven |
| N-4 | Low | All applied N booked as nitrate |
| N-5 | Low | No duplicate-application guard |
| N-6 | Low | Maximum N rate enforced but not published to the agent |
| N-7 | Low | No N-sufficiency/deficiency alert |
| N-8 | Medium | Economics not evidenced |
| N-9 | Low | `EXPIRED_PRODUCT` is not engine-backed; dead `expiredOverride` |
| N-10 | Low | `fertilise_field` fallback schema over-advertises keys |
| N-11 | High | `RATE_ABOVE_MAX` rejection is an unregistered code → HARNESS_ERROR |

## N-1 (Medium) Worn-spreader metered rate recorded but never settled

- **Evidence:** `spreaderUniformityOutcome` computes `actualRateLbPerAcre` (`src/farmbench/engine/nutrient-timing.ts:358-402`); it is echoed in the order result and audit note (`src/farmbench/tools/registry-work-orders.ts:1729-1737, 1760-1764`), but completion consumes and applies `effectData.rateLbPerAcre` (`src/farmbench/engine/crop-operations.ts:557-581`).
- **Why it matters:** a worn spreader (62 % uniformity) warns the agent that only ~62 % of the planned rate was metered, yet the soil receives 100 % and inventory is consumed at 100 %. The recorded "actual" rate is misleading and the wear has no physical consequence.
- **Exact fix:** persist `actualRateLbPerAcre` into `fertilize_soil` effect data at booking and use it for both `fertilizerNutrientApplication` and `consumeFertilizerInventory` in `applyFertilizerWorkOrder`, or derive the uniformity factor from the bound machine at completion.
- **Positive regression:** `wornSpreader: true`, rate 200 → applied N and consumed lb both reflect 0.62× and the result warns.
- **Negative regression:** calibrated spreader → identical soil delta and consumption to today.

## N-2 (Medium) Rain-driven urea volatilisation unreachable from the live application

- **Evidence:** `applyFertilizerWorkOrder` passes `rainMmBeforeIncorporation: 0` (`src/farmbench/engine/crop-operations.ts:513-520`); the 0.55 branch needs ≥15 mm (`src/farmbench/engine/nutrient-timing.ts:316-331`).
- **Why it matters:** the tool description advertises that unincorporated surface urea loses efficacy, but the documented worst case is dead code.
- **Exact fix:** call `ureaIncorporationEfficacyFromHistory` (`src/farmbench/engine/nutrient-timing.ts:106-126`) with the field weather history and completion day instead of the literal 0.
- **Positive regression:** unincorporated urea completed after 20 mm rain → retention includes 0.55 and the volatilisation warning.
- **Negative regression:** incorporated urea, or <15 mm rain → 1 or 0.8 as today.

## N-3 (Medium) Wet-spring retention is caller-driven

- **Evidence:** `fallNitrogenOrderCheck` reads optional caller `springPrecipMm` and defaults it to 0 (`src/farmbench/tools/work-order-planning.ts:388-423`); the order handler forwards only caller input (`src/farmbench/tools/registry-work-orders.ts:1631-1645`). `wetSpringRetentionFromHistory` exists but is unused here (`src/farmbench/engine/nutrient-timing.ts:90-100`).
- **Why it matters:** an agent that omits the argument always gets the maximum retention (0.875 fall / 0.96 non-fall), so the wet-spring loss is self-reported rather than state-derived.
- **Exact fix:** derive `springPrecipMm` from persisted weather history in `createFertilizerWorkOrder`; keep the caller value only as a fallback when no history exists.
- **Positive regression:** 250 mm observed spring rain → retention ≈ 0.67 for fall N.
- **Negative regression:** dry spring → 0.875 unchanged.

## N-4 (Low) All applied N booked as nitrate

- **Evidence:** `applyNutrientFlux` sets `nitrateAvailable = soil.nitrateNitrogenKgHa + applied.nitrogenKgHa` and `ammoniumRemoved = removed - nitrateRemoved` (`src/farmbench/engine/soil.ts:777-786`).
- **Why it matters:** urea/ammonium is immediately leachable and the ammonium pool is only ever drawn down, so N-form timing cannot be represented.
- **Exact fix:** split applied N between ammonium and nitrate by form/nitrification rate and nitrify over time.
- **Positive regression:** a fall anhydrous application shows a larger ammonium share and less immediate leaching.
- **Negative regression:** total mineral N after application is unchanged.

## N-5 (Low) No duplicate-application guard

- **Evidence:** `createFertilizerWorkOrder` has no idempotency key or identical-order rejection (`src/farmbench/tools/registry-work-orders.ts:1190-1674`); reservations only bound the total (`:1603-1629`).
- **Why it matters:** a retried call silently doubles the application when inventory allows.
- **Exact fix:** reject an identical open order on the same field/product/day/rate with `DUPLICATE_ORDER`, or accept an idempotency key.
- **Positive regression:** a second identical call → `DUPLICATE_ORDER`.
- **Negative regression:** a deliberate split at a different stage → accepted.

## N-6 (Low) Maximum N rate enforced but not published to the agent

- **Evidence:** `FERTILIZER_MAX_RATE_LB_PER_ACRE` and `fertilizerMaxRateLbPerAcre` exist (`src/farmbench/engine/nutrient-timing.ts:445-490`) and the order path returns `RATE_ABOVE_MAX` (`src/farmbench/tools/registry-work-orders.ts:1304-1320`); no observation or schema field publishes the cap.
- **Why it matters:** the prior caveat "no max application rate" is half-stale: the engine cap exists, but an agent learns it only by being rejected.
- **Exact fix:** publish the per-product/per-crop cap in `get_crop_guide` or the `fertilise_field` schema description.
- **Positive regression:** guide shows 250 lb N/ac for corn; 251 → `RATE_ABOVE_MAX`.
- **Negative regression:** 250 → accepted.

## N-7 (Low) No N-sufficiency/deficiency alert

- **Evidence:** the `nutrient:status` alert fires on erosion or P/K levels only (`src/farmbench/engine/observe-alerts.ts:1183-1192`); no alert names `fertilise_field` for a deficient stand.
- **Why it matters:** the deficiency readout exists only on demand (`get_nutrient_status`), so a stand can starve unnoticed.
- **Exact fix:** emit a field alert when projected N sufficiency is below a published threshold at the current stage, with `enablingTool: 'fertilise_field'`.
- **Positive regression:** N-starved corn raises the alert.
- **Negative regression:** adequately supplied field stays quiet.

## N-8 (Medium) Economics not evidenced

- **Evidence:** uptake/sufficiency and MRTN bands are provisional (`src/farmbench/engine/crop-nutrients.ts:158-188`; `src/farmbench/engine/nutrient-recommendations.ts#CORN_MRTN_BANDS`); no committed fixed-seed N-response reconciliation exists.
- **Why it matters:** entity profitability cannot be claimed from source, and one seed would not establish it anyway.
- **Exact fix:** add a committed fixed-seed N-response benchmark (cost vs realised yield) with a published band, or explicitly mark the entity non-evaluable economically.
- **Positive regression:** the committed report reproduces the same net return for seed 42.
- **Negative regression:** a zero-N control returns less by a documented margin.

## N-9 (Low) `EXPIRED_PRODUCT` is not engine-backed; dead `expiredOverride`

- **Evidence:** delivery creates lots without expiry metadata (`src/farmbench/engine/input-market.ts:1099-1111`); `fertilizerLotExpiryDay` reads `productExpiryDay`/`expiryDay` that no producer sets (`src/farmbench/engine/nutrient-timing.ts:426-442`); `isFertilizerProductExpired` declares `expiredOverride` and never reads it (`:406-423`); the caller only honours a true `expiredStock` flag or an `EXPIRED` lot id (`src/farmbench/tools/registry-work-orders.ts:1370-1397`).
- **Why it matters:** the guard cannot fire from lot age, and the dead parameter invites a false belief in an override.
- **Exact fix:** stamp a shelf-life expiry on delivered lots in `deliverDueInputOrders`, and remove or explicitly gate `expiredOverride`.
- **Positive regression:** an aged lot → `EXPIRED_PRODUCT`.
- **Negative regression:** fresh lot with caller `expiryDay` → accepted, caller value echoed as ignored.

## N-10 (Low) `fertilise_field` fallback schema over-advertises keys

- **Evidence:** no `fertilise_field` entry in `TOOL_ARG_KEYS_BY_NAME`; `schemaWithExtraArgs` merges `fallbackArgKeysFor(name)` (which adds `COMMON_TOOL_ARG_KEYS`) into the provider schema (`src/farmbench/tools/registry/schema-extras.ts:20-46`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`).
- **Why it matters:** the model sees argument keys the handler never reads (a migration tolerance, not an intended contract).
- **Exact fix:** add an explicit `fertilise_field` key list (field, product, rate, acres, stage, incorporation, machine, operator, zones) to `TOOL_ARG_KEYS_BY_NAME`.
- **Positive regression:** schema key set equals the handler surface (`tests/unit/tool-schema-parity.test.ts`).
- **Negative regression:** legacy camelCase aliases still validate.

## N-11 (High) `RATE_ABOVE_MAX` rejection is an unregistered code → HARNESS_ERROR

- **Evidence:** `createFertilizerWorkOrder` returns `code: 'RATE_ABOVE_MAX'` (`src/farmbench/tools/registry-work-orders.ts:1304-1320`), but that literal is absent from the tool result-code union (`src/farmbench/tools/tool-codes.ts`). The dispatcher converts any unregistered handler code into a `HARNESS_ERROR` and records it in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **Why it matters:** a simple agent mistake (e.g. 251 lb N/ac on corn) is scored as a harness fault rather than a clean domain rejection, so it can penalise the attempt and mislead failure attribution. The cap itself works; only the code is unregistered.
- **Exact fix:** register `RATE_ABOVE_MAX` in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts` (or return the registered `VALIDATION_ERROR` with the same structured data).
- **Positive regression:** rate 251 → status `rejected`, code `RATE_ABOVE_MAX`, `harness: false`.
- **Negative regression:** rate 250 → accepted and no harness error recorded.
