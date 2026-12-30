# Stage 7 — Failure modes and recovery

## Scope

Enumerate insufficient inventory or cash, an out-of-window application, a wrong crop or unit, a caller-forged rate and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

## Verdict

**Partially functional.** Most rejections return a specific code, a reason and an enabling tool with no state mutation. Two gaps: `relicense_seed` cannot be called by a schema-following provider (F-S5), and the unlicensed-trait `plant_field` refusal already posts a fine before returning (F-S12).

## Evidence matrix

| Failure | Code | Specificity | State effect | Recovery | Evidence class |
|---|---|---|---|---|---|
| Unknown product | `UNKNOWN_ID` | `productId` echoed | none | list via `get_input_market` | source-verified |
| Non-positive / non-integer quantity | `VALIDATION_ERROR` | `quantity must be a positive safe integer` | none | resend integer | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `requiredCents`, `availableCents` | none | `borrow_operating_line` (or reduce quantity) | source-verified |
| Supplier stock exhausted / rationed | `STOCK_OUT` / `PARTIAL_FILL` | `productId`, `reason`, `rationingPct` | none / partial schedule | reduce quantity or later day | source-verified |
| Seed order without refuge (trait programmes) | `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` | required pct, acres, `enablingTool: order_input` | none | persist refuge fields with `order_input` | source-verified |
| Variety crop mismatch on order | `VALIDATION_ERROR` | `reason: variety crop does not match the seed product` | none | pick the matching crop variety | source-verified |
| Variety not registered for crop | `UNKNOWN_VARIETY` | `cropId`, `varietyId`, `available[]` | none | list from `get_variety_ranking` | source-verified |
| No seed in inventory at planting | `INSUFFICIENT_INVENTORY` | required/available qty, `enablingTool: order_input` | none (order not created) | `order_input` then wait for morning delivery | source-verified |
| Wrong seed lot for crop | `VALIDATION_ERROR` | `seedLotId`, `productId`, expected `seed-N` | none | pass matching lot id or omit | source-verified |
| Seed rate below 20% of target | `VALIDATION_ERROR` | `seedUnits`, `minimumSeedUnits` | none | raise `seedUnits` or drop `seedUnits` | source-verified |
| Out-of-window planting | warning `outside_catalog_window` + late slope; `COLD_SEEDBED_ZERO_YIELD` if quality 0; `FROST_RISK` if frozen | window days, `minGerminationTempC`, `forecastMinC`, `enablingTool: plant_field` | none on refusal | wait / `get_replant_advice` / `frostOverride` | source-verified |
| Wrong plate/meter | `PLATE_MISMATCH` / `METER_MISMATCH` | expected crop + population, `enablingTool: configure_machine` | none | configure machine | source-verified |
| Duplicate planting | `FIELD_OCCUPIED` (stand) / `FIELD_CROP_WORK_PENDING` (zoned pending order) | field/crop ids | none | harvest/terminate first or use `replant` on a failed stand | source-verified |
| Duplicate seed consumption | `ALREADY_CONSUMED` | workOrderId, productId | none | ignore (idempotent) | source-verified |
| Caller-forged population rate | `populationFactor` echoed in zoned `ignoredArgs`; silently ignored on legacy path | — | none | use `seedUnits` | source-verified (F-S7) |
| Licence breach on saved trait seed | `LICENSE_REQUIRED` | `seedLotId`, `fineCents`, `enablingTool: relicense_seed` | **posts a fine** | `relicense_seed` (which posts another fine) | source-verified (F-S12) |
| `relicense_seed` via provider | — | provider schema omits `seedLotId` | none | **blocked at validation** | source-verified (F-S5) |

## Trace

- Order path: every `order_input` guard returns before `placeInputOrder`'s `postLedgerEntry`; a rejected purchase leaves `cash`, `ledger`, `scheduled` and `inventory` untouched.
- Planting path: `createPlantingWorkOrder` checks field/crop/variety/lot/rate/window/frost/rotation/plow before calling `createOperationWorkOrder`; a rejected proposal returns the original `state` (the `flagged` violation staging is only applied on success).
- Duplicate protection: `FIELD_OCCUPIED` for an existing stand, `FIELD_CROP_WORK_PENDING` for non-terminal zoned orders, `ALREADY_CONSUMED` for the same work order id, `deliverDueInputOrders` throws on an existing `inventoryLotId` (invariant-style assertion rather than a path an agent can trigger twice).
- Recovery pointers: almost every refusal carries `enablingTool` (`order_input`, `plant_field`, `borrow_operating_line`, `configure_machine`, `get_replant_advice`, `relicense_seed`).
- Two defects break the "non-destructive / recoverable" rule:
  1. `plant_field` with `seedLot.traitLicensed === false` calls `postStewardshipFine` and returns the fined state with `LICENSE_REQUIRED`; a retry posts another fine and `relicense_seed` posts the fine again.
  2. `relicense_seed`'s provider-visible schema has no `seedLotId`/`seed_lot_id` property (the generated fallback table has no entry for the tool and `COMMON_TOOL_ARG_KEYS` does not contain those keys), so a schema-following provider cannot call the named recovery tool.

## Findings touching this stage

- F-S5 (Medium) — `relicense_seed` schema omits `seedLotId`.
- F-S12 (Medium) — `plant_field` licence refusal posts the stewardship fine; `relicense_seed` posts it again.
- F-S7 (Low) — unzoned `plant_field` silently ignores `populationFactor`.

