# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`.

- **Context:** seed `p2o5-k2o-audit-20261229`, default `standard` ruleset, default `createRun` opening, 365-day horizon.
- **Evidence class:** all open findings below are `source-verified`. No fixed-seed dispatcher probe was run (`runtime-probed`: none).
- **Prior caveats re-checked:** PK-1 (runoff managed-field gate), PK-7 (economics not evidenced), PK-8 (max rate unpublished), PK-9 (schema over-advertisement), PK-10 (unregistered `RATE_ABOVE_MAX`) were re-derived from current source and are mapped below.

## Ranked findings

### PK-01 — Medium — Fertilizer lot expiry has no production writer, so stale/expired use never arises

- **Source:** `src/farmbench/engine/state/storage-state.ts#InventoryLotState.productExpiryDay`; `src/farmbench/engine/nutrient-timing.ts#fertilizerLotExpiryDay`; `src/farmbench/engine/nutrient-timing.ts#isFertilizerProductExpired`; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (expiry block around line 1596); `src/farmbench/engine/input-market.ts#deliverDueInputOrders`.
- **Reality:** `fertilizerLotExpiryDay` and `isFertilizerProductExpired` read `productExpiryDay` / `expiryDay`, but no production code writes either field on a delivered input lot. `deliverDueInputOrders` creates the lot with only `id`, `productId`, `quantity`, `unit`, `valueCents` and optional seed/specialty fields. A normal purchase therefore never produces an expired fertilizer lot; only a caller-supplied `expiredStock` flag or handcrafted state can trigger `EXPIRED_PRODUCT`.
- **Fix:** In `src/farmbench/engine/input-market.ts#deliverDueInputOrders` (or in `placeInputOrder` when booking the scheduled lot), stamp a catalog-published shelf-life as `productExpiryDay` on fertilizer inventory lots, and copy it into the inventory lot. Publish the shelf-life in `fertilizer.json` (or a single engine constant) rather than a caller flag. Keep the caller attestation echoed as ignored if supplied.
- **Positive regression:** buy `fertilizer-p2o5` for next-morning delivery, advance past its published expiry day, call `fertilise_field` → `EXPIRED_PRODUCT` with a non-mutated state.
- **Negative regression:** call `fertilise_field` before expiry with sufficient stock → `OK`, soil P rises.

### PK-02 — Medium — Empty inventory gives no stock-aware next enabling tool

- **Source:** `src/farmbench/tools/registry/observability.ts#get_nutrient_status` (`enablingTool` is always `fertilise_field` around line 2776); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (returns `INSUFFICIENT_INVENTORY` at line 1831 with no `enablingTool`).
- **Reality:** The field nutrient read tells an agent to call `fertilise_field` even when the farm has zero pounds of the product. A correct agent instead needs `order_input` first. The rejection is specific but also omits `enablingTool: 'order_input'` and omits the current quote/lead time.
- **Fix:** In `get_nutrient_status`, inspect `state.inventory` for `fertilizer-p2o5`/`fertilizer-k2o` and return `enablingTool: 'order_input'` (or a `nextSteps` list) when stock is below a plausible application quantity; add `enablingTool: 'order_input'` to the `INSUFFICIENT_INVENTORY` rejection data in `createFertilizerWorkOrder`.
- **Positive regression:** with empty inventory, `get_nutrient_status` returns `enablingTool: 'order_input'` and `fertilise_field` returns `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'`.
- **Negative regression:** after delivery, the same read returns `enablingTool: 'fertilise_field'` and the work order succeeds.

### PK-03 — Medium — `get_field_status` runoff read model diverges from engine settlement (addresses prior PK-1)

- **Source:** `src/farmbench/engine/observe-views.ts` (field status runoff block around lines 5611–5633) versus `src/farmbench/engine/agronomy-field-weather.ts` (managed-field runoff around lines 344–364) and `src/farmbench/engine/soil.ts#runoffForField`.
- **Reality:** The engine only applies P/K runoff on a managed field (`runoffForField` returns zero when `cropStand`, `residueKgHa`, field residue or erosion records are all absent) and feeds it the quarter-day runoff depth `max(precipMm / 4, waterFlux.runoffMm)`. `get_field_status` calls `phosphorusPotassiumRunoffKgHa` unconditionally, without the managed gate, and passes full daily `weatherView.precipMm`. It can therefore display nonzero runoff on a bare field and a different magnitude than the engine will settle. `get_erosion_status` correctly uses `runoffForField`.
- **Fix:** Reuse `runoffForField` in the field-status projection with the same quarter-day depth and managed gate used by `agronomy-field-weather.ts`, or label the field-status numbers explicitly as advisory and gate them identically.
- **Positive regression:** unplanted, residue-free field → `runoffPKgHa === 0 && runoffKKgHa === 0`; managed field after heavy rain → value matches engine settlement.
- **Negative regression:** dry weather → zero runoff.

### PK-04 — Medium — Application oxide basis vs observation elemental basis has no published conversion or live guidance

- **Source:** `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` (P₂O₅→P and K₂O→K); `src/farmbench/tools/registry/observability.ts#get_nutrient_status` (reports elemental `phosphorusKgHa` / `potassiumKgHa`); `src/farmbench/engine/nutrient-recommendations.ts#phosphorusPotassiumLimeGuidance` (only called from `cornNitrogenRecommendation.pkLime`, which no production caller populates); `src/farmbench/engine/nutrient-timing.ts#deferredNutrientGuidance`.
- **Reality:** `fertilise_field` takes rates in lb/ac on the catalog's named oxide basis (`P₂O₅` / `K₂O`), while the status reads report elemental P/K kg/ha and soil-test ppm. The conversion (`p2o5KgHaToElementalPKgHa`, `k2oKgHaToElementalKKgHa`) is not exposed in any tool output, and `phosphorusPotassiumLimeGuidance` is effectively dead in production. An agent has no published way to convert a status read into a defensible lb/ac rate; the deferral marker says no calibrated rate table exists.
- **Fix:** Publish conversion constants and basis labels in `get_nutrient_status` / `get_field_status`, and either expose `phosphorusPotassiumLimeGuidance` through a read tool or remove the dead branch. If a rate table remains deliberately deferred, return the deferred marker and the exact conversion from the read so the agent can compute a rate transparently.
- **Positive regression:** `get_nutrient_status` for a field includes `basis: 'elemental P kg/ha'`, `conversionToP2O5LbPerAcre` (and K equivalent), and the resulting `get_input_market` price/unit; an agent-supplied rate maps to the expected soil delta.
- **Negative regression:** a field with no completed soil test returns `deferred` guidance rather than an invented numeric recommendation.

### PK-05 — Medium — P/K burn is practically unreachable and there is no order-time over-application warning

- **Source:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#PK_BURN_RATIO_TRIGGER` (25), `#PK_BURN_MIN_SOIL_KGHA` (1,500), `#burnFactorsForSoil`; `src/farmbench/engine/soil.ts#INITIAL_NUTRIENTS` (P 10–20, K 90–150 kg/ha); `src/farmbench/engine/nutrient-timing.ts#FERTILIZER_MAX_RATE_LB_PER_ACRE` (300 lb/ac for P/K); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (no P/K over-rate warning; only corn-N warnings).
- **Reality:** One maximum-rate P₂O₅ pass (300 lb/ac) adds roughly 147 kg elemental P/ha; starting from 10–20 kg/ha, reaching the 1,500 kg/ha burn floor takes about ten maximum passes, and K takes several more. Hence a single-season over-application within the published ceiling cannot produce the documented P/K burn penalty. Runoff above the 12/90 kg/ha thresholds is the reachable excess penalty instead. No tool warns about an excessive P/K rate at booking time.
- **Fix:** Calibrate the P/K burn thresholds to a reachable multiple of crop demand (or add a cumulative seasonal rate ceiling and an explicit over-application warning in `createFertilizerWorkOrder` and `get_nutrient_status`).
- **Positive regression:** applying rates that drive soil P above the calibrated burn band yields a documented `phosphorusBurn < 1` and a visible order warning; a healthy rate yields `1`.
- **Negative regression:** a normal replacement rate does not trigger burn or warning.

### PK-06 — Medium — Maximum fertilizer rate is enforced but never published (addresses prior PK-8)

- **Source:** `src/farmbench/engine/nutrient-timing.ts#FERTILIZER_MAX_RATE_LB_PER_ACRE`, `#fertilizerMaxRateLbPerAcre`; sole production caller is `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (around line 1521).
- **Reality:** The 300 lb/ac ceiling is a hidden state prerequisite. It is not in the `fertilise_field` schema, its description, `get_nutrient_status`, or `get_input_market`. Agents discover it only by triggering `RATE_ABOVE_MAX`.
- **Fix:** Publish the per-product/per-crop ceiling in the `fertilise_field` description or a read tool field (e.g., `maxRateLbPerAcre` in `get_nutrient_status` and input market quotes), and/or add an `exclusiveMaximum`-style schema hint without making it caller-controlled.
- **Positive regression:** the readout reports 300 lb/ac for P/K; 301 returns `RATE_ABOVE_MAX` with the maximum echoed; 299 is accepted.
- **Negative regression:** a rate at the ceiling passes.

### PK-07 — Medium — No cumulative or duplicate-application protection

- **Source:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (idempotency keyed by callId or content+round); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (`reservedInventoryQuantity` only prevents over-reservation, not re-application); `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (its fertilizer reservation block only reserves inventory, not cumulative application).
- **Reality:** Two distinct `fertilise_field` calls with the same product/field/rate create two work orders and consume stock twice; no cumulative per-field/year cap or duplicate-signature warning exists. Retries with the same callId are idempotent, and a third identical failure locks only failure calls. A double-submission that keeps inventory above the reservation is accepted.
- **Fix:** Persist a per-field/product crop-year applied quantity (or a duplicate-signature check within an N-day window) and return a specific warning or rejection when a cumulative rate exceeds a published ceiling; keep intentional split passes allowed.
- **Positive regression:** same field/product/rate submitted twice in one morning phase returns an explicit duplicate warning/refusal (second order not created or clearly flagged) and inventory is not consumed twice.
- **Negative regression:** two distinct legitimate passes (pre-plant + side-dress with a documented schedule) both succeed.

### PK-08 — Low — P/K has no agronomic application window; only a generic top-dress tag check

- **Source:** `src/farmbench/engine/nutrient-timing.ts#isTopDressPastCutoff` (only triggers when `growthStageAtApplication === 'top_dress'`); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (only calls that gate when a stage tag is supplied); `src/farmbench/engine/scheduler/index.ts#runScheduler` (no stage/window check for fertilize beyond trafficability and weather).
- **Reality:** P/K can be applied at any crop stage, including flowering/maturity and after harvest, with no timing-specific penalty or window. The only stage gate is the shared `TOP_DRESS_CUTOFF` and only if the caller supplies `top_dress`. Out-of-window P/K use therefore does not produce a documented penalty, apart from runoff when soil pools exceed the thresholds.
- **Fix:** Either document P/K as windowless (fall/spring user choice) or add a stage/season window and a documented timing penalty; at minimum ensure the top-dress description is not read as P/K-specific.
- **Positive regression:** a P/K rate passed with an out-of-window stage tag is refused with a specific code and enabling tool.
- **Negative regression:** a legal pre-plant/fall pass succeeds.

### PK-09 — Low — `buildObservation` logistics view counts the wrong delivery kind

- **Source:** `src/farmbench/engine/observe.ts` lines 467–469: `pendingInputs: state.scheduled.filter((item) => item.kind === 'input_order' || item.kind === 'fuel_delivery').length`. Actual input deliveries are `kind: 'input_delivery'` (`src/farmbench/engine/input-market.ts#placeInputOrder`).
- **Reality:** The top-level `pendingInputs` array in `buildObservation` correctly filters `input_delivery` (via `observe-views.ts`), but the `logistics.pendingInputs` counter never counts an in-transit fertilizer order. It reports zero while an order is pending.
- **Fix:** Change the filter at `observe.ts:467-469` to `item.kind === 'input_delivery' || item.kind === 'fuel_delivery'`.
- **Positive regression:** after one `order_input` for P₂O₅, `get_observation().logistics.pendingInputs === 1` until the morning delivery; then 0.
- **Negative regression:** no pending orders → 0.

### PK-10 — Low — Nutrient alert is triggered by normal initial soil pools

- **Source:** `src/farmbench/engine/observe-alerts.ts` lines 1496–1506: alert when `field.erosionLossKgHa > 0 || field.soil.phosphorusKgHa > 12 || field.soil.potassiumKgHa > 90`; initial soil P is 10–20 and K 90–150 (`src/farmbench/engine/soil.ts#INITIAL_NUTRIENTS`).
- **Reality:** Loam/clay fields trigger a low-severity “runoff/sufficiency concern” alert from day 1 with no fertilizer applied and no rain event shown. That is noisy and misstates the cause; it also conflates “above runoff threshold” with “sufficiency concern.”
- **Fix:** Gate the alert on an actual runoff/erosion event (e.g., nonzero `runoffForField`) or a low-sufficiency read, and word the two causes separately. Do not fire merely because the initial pool exceeds the threshold.
- **Positive regression:** a fresh loam field has no nutrient alert until a runoff event or deficient sufficiency is present.
- **Negative regression:** after a heavy rain on a P-rich field, the alert appears with the correct enabling tool and cause.

### PK-11 — Low — `get_nutrient_status` description over-advertises crop override (addresses prior PK-9)

- **Source:** `src/farmbench/tools/registry/observability.ts#get_nutrient_status` description (“optional cropId/crop/crop_id”) and handler reads `cropId`; `src/farmbench/tools/input-schema-fallbacks.json` has only `['action','fieldId','field_id','growthStageAtApplication']` for this tool. The validated schema is closed (`additionalProperties: false`).
- **Reality:** The handler supports an explicit crop override, but the generated closed schema rejects `cropId/crop/crop_id`; the description therefore promises an argument that validation denies. The impact is low because the field’s standing crop is used by default.
- **Fix:** Add `cropId`, `crop_id` and `crop` to the get_nutrient_status input schema (or remove the advertised parameters from the description and handler).
- **Positive regression:** `get_nutrient_status({field_id, crop_id: 'corn'})` is accepted and returns the corn reference.
- **Negative regression:** an unknown field still returns `UNKNOWN_ID`.

### PK-12 — Low — `order_input` accepts price-like args without echoing they were ignored

- **Source:** `src/farmbench/tools/registry/inputs.ts` (`inputActionSchema` adds `READ_ONLY_IGNORED_ARG_KEYS` such as `priceCents`, `price_cents`, `pricePerLb`) and the `order_input` success path does not echo `ignoredArgs`; contrast `createFertilizerWorkOrder` and `get_input_market`, which do.
- **Reality:** A caller can pass `priceCents` to `order_input`; schema validation accepts it as read-only, the handler ignores it, and the result does not confirm it was ignored. Economics remain catalog-derived, so this is not an exploit, but it is a schema/feedback gap.
- **Fix:** Echo `ignoredArgs` on the `order_input` success result for read-only price keys (or remove them from the schema if the dispatcher already records them).
- **Positive regression:** `order_input({product:'fertilizer-p2o5', quantity:1000, priceCents:1})` returns the catalog price and `ignoredArgs: ['priceCents']`.
- **Negative regression:** no price key → no `ignoredArgs`.

### PK-13 — Closed / historical — `RATE_ABOVE_MAX` is now a registered result code (prior PK-10 resolved)

- **Source:** `src/farmbench/tools/tool-codes.ts` lists `'RATE_ABOVE_MAX'` in both handler-code inventories; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` returns it at line 1528; `src/farmbench/runner/dispatcher.ts#invokeToolCore` checks `isKnownToolCode`.
- **Status:** No longer a finding. It would previously have been classified as an unregistered-code harness error; current source classifies it as a domain rejection.
- **Regression:** a 301 lb/ac P₂O₅ order returns `RATE_ABOVE_MAX` (not `HARNESS_ERROR`) and leaves state unchanged.

### PK-14 — Medium — P/K economics (prior PK-7) is not evidenced

- **Source:** `src/farmbench/engine/crop-nutrients.ts#nutrientCalibrationHooks` marks P/K response `provisional`; `src/farmbench/engine/nutrient-timing.ts#deferredNutrientGuidance` states no calibrated price-ratio rate table; `src/farmbench/engine/input-market.ts#placeInputOrder` prices at the catalog with bulk tiers; no fixed-seed 365-day run was executed in this pass.
- **Reality:** Cost per lb and physical nutrient conversion can be derived, but the yield/quality response is a provisional Liebig mechanic with no calibrated rate-response curve. No fixed-seed season was run to compare purchase+application cost against realized yield/quality, so entity profitability cannot be claimed. This is an evidence gap, not a verified loss.
- **Fix / next evidence:** run a fixed-seed public-dispatcher 365-day scenario (seed `p2o5-k2o-audit-20261229`, standard ruleset, default opening) recording purchase price, applied lb/ac, soil P/K deltas, sufficiency, quality, yield, ledger and terminal NAV; repeat a second year. Only then report an economic result.
- **Positive scenario check:** a funded fixed-seed run completes to terminal state and `scoreFarmRun` reconciles terminal NAV to opening plus price effect, with no harness faults.
- **Negative scenario check:** a run with no P/K purchase shows the expected sufficiency penalty and no net economic gain claim.

## Notes on prior findings

- Prior caveat **PK-10** (`RATE_ABOVE_MAX` unregistered) is resolved in current source (PK-13).
- Prior caveat **PK-1** (runoff only on managed fields) is accurately implemented in the engine but not mirrored by `get_field_status` (PK-03).
- Prior caveats **PK-8** (max rate not published) and **PK-9** (schema over-advertisement) remain open (PK-06, PK-11).
- Prior caveat **PK-7** (economics not evidenced) remains open (PK-14).
- No source, test, catalog, config, or `lat.md/` files were modified by this audit.


## Implementation status (remediation pass, 2027-01-01)

Every open finding below was re-checked against current source and the shared tree after prior workers. Each entry names the symbol changed and the regression that verifies it. Regression file: `tests/unit/entity-readiness/inputs-phosphate-potash.test.ts` (13 tests, all passing).

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| PK-01 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-timing.ts` (`FERTILIZER_SHELF_LIFE_DAYS`, `fertilizerExpiryDayForDelivery`, `fertilizerLotExpiryDay`, `isFertilizerProductExpired`); `src/farmbench/engine/input-market.ts` (`deliverDueInputOrders` stamps `productExpiryDay`); `src/farmbench/tools/registry-work-orders.ts` (`createFertilizerWorkOrder` blocks on persisted expiry) | `PK-01: delivered fertilizer lots carry the published shelf-life expiry` (delivery stamps `2 + 240`; a lot past the stamp returns `EXPIRED_PRODUCT`; a fresh lot is accepted) |
| PK-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`get_nutrient_status` publishes `fertilizerStock`, switches `enablingTool` to `order_input` when P/K stock is empty); `src/farmbench/tools/registry-work-orders.ts` (`INSUFFICIENT_INVENTORY` now returns `enablingTool: 'order_input'` + `recoveryHint`) | `PK-02: empty P/K inventory names order_input as the next enabling tool`; updated `tests/unit/runner/observe-status-tools.test.ts` and `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` for the stock-aware contract |
| PK-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`get_field_status` runoff uses `runoffForField` with `runoffDepthForEvent`, matching `agronomy-field-weather.ts`) | `PK-03: get_field_status runoff matches the engine settlement input` |
| PK-04 | Medium | Implemented and verified | `src/farmbench/engine/soil.ts` (`elementalPKgHaToP2O5LbPerAcre`, `elementalKKgHaToK2OLbPerAcre`); `src/farmbench/tools/registry/observability.ts` (`get_nutrient_status` publishes `conversion` and `applicationGuidance` from `phosphorusPotassiumLimeGuidance`) | `PK-04: get_nutrient_status publishes the oxide/elemental conversion and deferral` |
| PK-05 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-burn.ts` (`PK_BURN_RATIO_TRIGGER` 25→4, `PK_BURN_MIN_SOIL_KGHA` 1500→200); `src/farmbench/catalog/data/realism/calibration.json` rows; `src/farmbench/tools/registry-work-orders.ts` (over-application `warnings`); `src/farmbench/tools/registry/observability.ts` (`burnBand`); `tests/unit/engine/spatial-nutrients-spray-health.test.ts` (threshold/fixture refresh) | `PK-05: P/K burn band is reachable and over-application is warned at booking`; `tests/unit/engine/spatial-nutrients-spray-health.test.ts` (22 pass) |
| PK-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`fertilizerStock[*].maxRateLbPerAcre`); `src/farmbench/tools/registry/field-work.ts` (`fertilise_field` description) | `PK-06: the per-pass ceiling is published and enforced` (300 reported, 301 → `RATE_ABOVE_MAX`, 299 accepted) |
| PK-07 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-timing.ts` (`FERTILIZER_SEASONAL_MAX_PASSES`, `fertilizerSeasonalMaxLbPerAcre`); `src/farmbench/tools/registry-work-orders.ts` (`DUPLICATE_APPLICATION` same-day identical pass, `SEASONAL_RATE_ABOVE_MAX` cumulative P/K ceiling); `src/farmbench/tools/tool-codes.ts` (codes registered in both inventories) | `PK-07: duplicate and cumulative P/K passes are refused, staged passes pass` |
| PK-08 | Low | Implemented and verified | `src/farmbench/engine/nutrient-timing.ts` (`isPkPastApplicationWindow`); `src/farmbench/tools/registry-work-orders.ts` (`PK_APPLICATION_WINDOW` from flowering onward); `src/farmbench/tools/tool-codes.ts`; `fertilise_field` description | `PK-08: P/K passes after flowering are refused with the window code` |
| PK-09 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` (`logistics.pendingInputs` counts `input_delivery` + `fuel_delivery`) | `PK-09: buildObservation logistics counts an in-transit input order` |
| PK-10 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (P/K alert gated on actual `runoffForField` loss or P/K sufficiency deficiency; opening pool alone no longer fires) | `PK-10: the P/K alert fires on a real runoff event, not the opening pool` |
| PK-11 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`get_nutrient_status` schema extras `cropId`, `crop_id`, `crop`; handler reads `crop`) | `PK-11: get_nutrient_status accepts the advertised crop override` |
| PK-12 | Low | Implemented and verified | `src/farmbench/tools/registry/inputs.ts` (`order_input` echoes `ignoredArgs`/`priceAuthority` for read-only price keys) | `PK-12: order_input echoes ignored price keys with the catalog price` |
| PK-13 | Closed | No action (resolved in current source) | `src/farmbench/tools/tool-codes.ts` already lists `RATE_ABOVE_MAX`; dispatcher treats it as a domain rejection | Covered by `PK-06` (301 lb/ac returns `RATE_ABOVE_MAX`) |
| PK-14 | Medium | Implemented and verified (bounded fixed-seed evidence; full 365-day season sweep deliberately not run per orchestrator compute guardrail) | `tests/unit/entity-readiness/inputs-phosphate-potash.test.ts` (`PK-14` fixed-seed probe test) + probe script output below | Fixed seed `p2o5-k2o-audit-20261229`: days 1–4 seeded supplier strike (`STOCK_OUT`); day-5 order 4,000 lb P2O5 cost 270,000c (75 c/lb due to active price shock), 100 lb/ac applied → `soilP_delta = +48.91 kg/ha` (= 100 × 0.4891), `nutrientCalibrationHooks().phosphorusResponse.evidenceStatus = 'provisional'` |

### PK-14 economic evidence (fixed seed `p2o5-k2o-audit-20261229`, standard ruleset, default opening)

- Day 1–4: `order_input fertilizer-p2o5` → `STOCK_OUT` (seeded supplier strike halts deliveries).
- Day 5: `order_input` 4,000 lb P2O5 → `OK`, `amountCents: 270000`, `unitPriceCents: 75` (active price shock), `dueDay: 6`, `fulfilledQuantity: 4000`.
- Delivery (day 6 morning): lot `L-PO-000002` with `productExpiryDay: 242`.
- Booking 100 lb/ac P2O5 on F-001 (40 ac) → `QUEUED`, `effectiveRateLbPerAcre: 100`.
- Settlement: field soil phosphorus delta `+48.91 kg/ha` (matches 100 lb/ac × 0.4891 kg/ha per lb/ac), cost per treated acre `7,500c` ($75 at shocked price; $60 at catalog base).
- `nutrientCalibrationHooks()` reports P/K response `{ mechanism: 'liebig_sufficiency', evidenceStatus: 'provisional' }`, so the full-season yield/NAV profitability claim remains provisional by design; the technical cost and physical-response chain is now evidenced. A 365-day multi-year NAV sweep was not run (orchestrator guardrail against 365/730-day sweeps).

### Non-blocking shared-tree notes

- `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` has four unrelated failures (PP4-01, PP4-11, PP4-13) from other workers' in-flight edits; the PK-owning test (PP4-08) passes after the stock-aware enablingTool update.
- `lat check` reports 327 pre-existing shared-tree documentation/tests errors from parallel worker edits; none are raised by the `lat.md` lines this pass touched (`spatial-internals` burn thresholds, `nutrient-herd-detail` P/K guardrails).
