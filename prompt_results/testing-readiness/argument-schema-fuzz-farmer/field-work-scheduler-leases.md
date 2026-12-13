# Field work, scheduler, leases and inputs

Mutation-heavy tools where a wrong argument can move cash, seed, acres or a work order. Result: **functional with type-coercion risk** (`FZ-02`, `FZ-08`); no crash path found in the sampled handlers.

Docs: [[tool-domains#Tool domains#Work-order tools]], [[tool-domains#Tool domains#Variable-rate application tool]], [[scheduler#Work scheduling#Work orders]], [[scheduler#Work scheduling#Work-order planning helpers]], [[error-model#Error model#Validation boundaries]].

## Sampled tools

| Tool | Registry | Argument reads |
| --- | --- | --- |
| `plant_field` | `src/farmbench/tools/registry/field-work.ts` | required alternatives `field_id/fieldId`, `crop/cropId/crop_id`, `seed_units/seedUnits` (`registry.ts:450-454`) |
| `spray_field` | `field-work.ts` | `field_id/fieldId`, `product_id/productId`, `rate_l_ac/rateLPerAc` (455-459) |
| `harvest_field` | `field-work.ts` | `field_id/fieldId` (469); audited `header` alias (`input-schema-fallbacks.ts:388-395`) |
| `fertilise_field`, `apply_lime`, `irrigate_field`, `terminate_crop` | `field-work.ts`, work-order siblings | required alternatives in `registry.ts:460-478`; zone-scope keys audited honoured for `irrigate_field` (`input-schema-fallbacks.ts:380-387`) |
| `variable_rate` | `observability-variable-rate.ts` | `zoneRates`/`zone_rates`/`items` non-empty array, max 25; per-entry zone/product/rate checks (documented [[tool-domains#Tool domains#variable_rate_apply entry]]) |
| `manage_work_windows` | `work-windows.ts:18-66` | `action`/`verb`; optional `fieldId`/`field_id` |
| `manage_harvest` | `harvest-logistics.ts:22-138` | per-action `orderId`, `cartId`, `cartCapacityBu`, `crewId`, `startDay`, `days`, `cropId`, `acres`, `fieldId`, `fate` |
| `verify_field` | `scheduler.ts` | audited `check` alias (`input-schema-fallbacks.ts:404-410`) |
| lease tools | `leases.ts` | `create_lease` requires `parcelId/parcel_id`; pasture/notice/termination require lease ids (`registry.ts:479-496`) |
| VRA work-order creation | `registry-work-order-lime.ts#createLimeVraWorkOrders` | state-derived zone pH, priced spreader-gated orders |

## Outcomes by input class (source-determined)

- **Missing required alternative**: for a tool in `REQUIRED_TOOL_ARGS`, the provider schema's `allOf` rejects the call before the handler with `VALIDATION_ERROR` naming the alternatives. For tools not listed, the handler decides (often a domain `UNKNOWN_*`).
- **Empty string for a required id**: passes the boundary (`FZ-03`); e.g. `plant_field {field_id: "", crop: "corn", seed_units: 10}` reaches the handler with `fieldId = ''` and returns a handler-level rejection instead of a named boundary path.
- **Wrong type on a defaulted key**: `manage_harvest action=cart {cartCapacityBu: "big"}` → `numberArg(...,250)` returns 250 and the cart is assigned with the default; `action=crew {days: "two"}` → 1 day, `acres: "10"` → 1 acre, `startDay` → today. No rejection (`FZ-02`).
- **Unknown action**: every sampled multi-action handler returns `VALIDATION_ERROR` with `data.action` (e.g. `harvest-logistics.ts:132-134`, `work-windows.ts:60-62`).
- **Unknown id**: handlers return `UNKNOWN_FIELD`/`UNKNOWN_ID`/`UNKNOWN_WORK_ORDER` (e.g. `documents.ts:68-73`, `harvest-logistics.ts` result codes) rather than throwing.
- **Negative/absurd numeric**: generated keys are `{type:'number'}` only; the handler must bound them (`FZ-08`). When a handler validates, the rejection is a domain code or `VALIDATION_ERROR`; when a raw `RangeError` escapes, `classifyToolError` labels it `HARNESS_ERROR` (`tool-codes.ts:955-957`), so handlers should throw `ToolInputError` for caller values.

## Notes

- `manage_work_windows {action:'read', fieldId: 123}` silently falls back to the farm-wide window: `stringArgAny` ignores the number (`work-windows.ts:43-48`). A wrong type changes scope instead of failing.
- VRA is the best-behaved sampled mutation: it validates a bounded batch, reports per-entry outcomes before any mutation and creates lime orders only from state-derived pH.
- The `inputs` domain (`inputs.ts`) is small; its purchase path shares the `order_input` refuge checks documented in [[tools#Agent tools#Tool contracts and perception]].
