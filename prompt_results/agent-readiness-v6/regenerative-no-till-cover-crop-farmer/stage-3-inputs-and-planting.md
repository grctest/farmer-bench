# Stage 3 — Inputs and planting

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed) |

## Scope

`order_input`, `plant_field`, `plant_intercrop`, and `apply_soil_amendment`; verify seed/cover/amendment catalog IDs, delivery timing, costs, field eligibility, work-order activation, and amendment caps.

## Verdict for this stage

**Partially functional (source-verified).** Cash-crop seed ordering, planting work-order creation/activation, companion-cover planting, and amendment purchase/application all exist and settle cash. Three friction points remain: the amendment cap counts expired history forever and can lock a repeat year (F22-04), companion profiles are engine-only ids with no catalog products (F22-07), and the engine `amend` replan path is not exposed (F22-02, stage 2).

## End-to-end trace

| Step | Public tool / action & schema | Handler / engine | Persisted state, ledger & invariants | Evidence |
|---|---|---|---|---|
| Seed order | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`, phase `M/A/E`, closed schema from `inputActionSchema`; `product`/`item`, `quantity`/`qty`, optional `variety`) | Reads catalog product from the loaded bundle; `placeInputOrder` in `src/farmbench/engine/input-market.ts`; supplier `coop_standard` delivers next morning | Cash debit at order time (`cash`/expense), `dueDay`/`dueYearIndex` and `etaTick`; inventory arrives on the morning delivery tick; a shortage in `runScheduler` leaves the planting order queued and reports `order_input` as recovery (`src/farmbench/engine/scheduler/index.ts` seed-settlement path; `lat.md/scheduler.md`) | source-verified |
| Cash-crop planting | `plant_field` (`src/farmbench/tools/registry/field-work.ts:255`, phase `*`; generated closed schema, zone scope `zoneId`/`zones[]`, `cropId`, `seedUnits`, machine/operator, etc.) | `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:668`) → `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:833`) → `activateOperationWorkOrder` / scheduler tick (`src/farmbench/engine/scheduler/index.ts:662`); completion via `applyCropWorkOrderCompletion` or zone fan-out `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:1089`) | Refuses perennial blocks (`BLOCK_FIELD_OCCUPIED`), ponds (`FIELD_UNAVAILABLE`), pasture (`FIELD_OCCUPIED`), energy sites, prevented planting, residual herbicide carryover (`PLANT_BACK_RESIDUE`), cold seedbed zero yield (`COLD_SEEDBED_ZERO_YIELD`), frost risk (`FROST_RISK`), and a post-root plow obligation (`PLOW_REQUIRED`). Seed shortage queues; `runScheduler` consumes the seed lot and posts the expense once; planting writes `cropStand` and a field-history row (`withFieldHistoryOncePerCropYear` via `applyPlantCompletion`, `crop-completion.ts:1621`). | source-verified |
| Companion cover | `plant_intercrop` (`src/farmbench/tools/registry/intercropping.ts:26`, phase `M/A/E`, closed schema includes `fieldId`/`field_id`, `companionId`/`companion_id`) | `plantIntercrop` (`src/farmbench/engine/intercropping.ts:157`) validates field, pond exclusion, known profile, and that no unterminated companion already exists; then records `field.intercrop` and adds `profile.forageKgHa` to `field.forageKgHa`. | Charges `round(acres × seedCostCentsPerAcre)` ≥ 1 via ledger debit `seed` / credit `cash` (direct synchronous purchase; no work order, no delivery lag, no seed-inventory consumption). Seed costs: `clover` 3,200 c/ac / 0.93 comp / 55 kg N / 2,400 kg forage; `vetch` 2,600 / 0.95 / 70 / 2,100; `cereal_rye` 1,900 / 0.97 / 25 / 3,000; `oats_nurse` 2,200 / 0.90 / 20 / 1,800; `cover_mix` 4,600 / 0.60 / 43 / 6,178 kg/ha (`COVER_MIX_FULL_BIOMASS_KG_HA`, `src/farmbench/engine/phenology.ts:580`). | source-verified |
| Amendment purchase | `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:46`, phase `M/A/E`, schema includes `fieldId`/`field_id`, `amendmentId`/`amendment_id`, echoes unmodelled args in `ignoredArgs`) | `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:222`); profiles at `soil-amendments.ts:28`: compost 4,200 c/ac (+4% uptake, +8% water, 18 kg N/ha, 365 d), biochar 9,800 c/ac (+7%, +12%, 730 d), mycorrhizal 2,600 c/ac (+12%, 120 d), seed_treatment 1,500 c/ac (+5%, 60 d). Catalog prices are in `src/farmbench/catalog/data/products/soil_amendment.json`. | Rejects unknown field/profile (`UNKNOWN_FIELD`/`UNKNOWN_PRODUCT`), out-of-window stages (`flowering`/`grain_fill`/`mature` → `OUT_OF_WINDOW`), cap (`RECORD_CAP_EXCEEDED`), insufficient cash. Consumes matching `acre` inventory if present (otherwise cash); posts `fertilizer`/debit against `cash` or `inventory` credit; writes a dated `AmendmentRecord` with `durationDays` + `untilYearIndex`; over-application over the 2-active cap adds 900 c/ac penalty. | source-verified |
| Field eligibility | Planting checks cover field existence, occupancy, trafficability/harvest windows; no-till policy does not block planting (it only forbids `till`/`plow`). `plant_intercrop` blocks ponds and an active companion. Amendments require an in-window crop stage or bare fallow. | | source-verified |
| Observable | `get_amendment_status` returns records, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa` (`soil-amendments.ts:85`); `get_intercrop_status` returns companion state; observation alerts name the enabling tool for amendment expiry, over-application, and standing cover (`soil-amendments.ts` amendmentAlerts; `intercropping.ts` intercropAlerts). | | source-verified |
| Invariants | `assertExpansionState` bounds amendments to `MAX_AMENDMENTS_PER_FIELD = 6`, checks `isAmendmentId`, `1 ≤ appliedDay ≤ 365`, `untilDay ≤ 730`; intercrop checks valid id, planting day, grazing cap and finite consumed biomass (`src/farmbench/engine/state/invariants-extra.ts:566-615`). | | source-verified |

## Gaps and caps

- **F22-04 (Medium):** `applySoilAmendment` refuses when `records.length >= MAX_AMENDMENTS_PER_FIELD` before considering active-vs-expired status and never prunes expired records. Four amendments in year 1 + two in year 2 locks the field for the rest of its life.
- **F22-07 (Low):** `INTERCROP_PROFILES` ids `clover`, `vetch`, `cereal_rye`, `oats_nurse` have no `products/*.json` row; `order_input` can only buy `seed-cover_mix` (for the whole-field `plant_field` `cover_mix` path). The companion path therefore bypasses the delivery/inventory model.
- **Seed vs. companion cost parity:** the direct `plant_intercrop` cost is engine-defined (`INTERCROP_PROFILES`), while a whole-field `cover_mix` crop is planted from a `seed-cover_mix` lot ordered via `order_input` and also pays the 5,000 c/ac soil-service credit on termination (`src/farmbench/engine/crop-operations.ts:1577-1620`) that the `cover_mix` companion path does not.
- **Activation:** `plant_intercrop` and `apply_soil_amendment` mutate synchronously with no work order; only `plant_field` has the propose → activate/queue → scheduler lifecycle. That matches the documented surface but means the persona's cover/amendment steps consume no capacity.

## Findings touched

- F22-02 (Low, stage 2): replan flag unreachable.
- F22-04 (Medium): amendment lifetime cap.
- F22-07 (Low): companion ids not catalog products.

## Regression scenarios

- Positive: order `seed-corn` on day 1; on the delivery day plant `F-001` with `plant_field`, activate, tick, and observe a `cropStand` and a consumed seed lot. Then `plant_intercrop {fieldId:'F-001', companionId:'vetch'}` charges `2,600 × 40 = 104,000 c` and records the companion.
- Negative: `apply_soil_amendment` with an unknown `amendmentId` returns `UNKNOWN_PRODUCT` and posts nothing; an amendment during `grain_fill` returns `OUT_OF_WINDOW`; a second unterminated `plant_intercrop` returns `PRECONDITION_FAILED`.
