# Stage 1 — Tool exposure

## Question

Are the imagery order and prescription tools registered, routed and callable from a fixed `--seed 1` run, with arguments a native tool-caller can supply?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:69-73` publishes `IMAGERY_PRODUCTS`, `orderImagery`, `imageryAdvice`, `applyImageryPrescription`, `imageryAlerts`, and the tools `order_imagery`, `apply_imagery_prescription`, `get_imagery_status`. `lat.md/tool-catalog.md#Crop and animal expansion:45-49` says `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` registers them. `lat.md/tools.md#Tool registry:7-11` says `TOOL_REGISTRY` is built once, `findTool` resolves by name, and `exportToolSchemas` projects provider-facing schemas. `lat.md/tool-domains.md#Schema fallbacks:31-35` says generated fallback schemas expose real handler arguments.

## What works

- All three tools are live and callable. `--seed 1` probe: `imageryTools: ['order_imagery','apply_imagery_prescription','get_imagery_status']`, `imageryToolCount: 3`, `duplicateRegistrations: 0`. `invokeTool(session, 'order_imagery', {fieldId:'F-001', productId:'satellite_ndvi'})` returned `ok: true` with `orderId: 'IMG-F-001-0-1-1'`, `costCents: 90000`.
- `imageryInSchemas: ['order_imagery','apply_imagery_prescription','get_imagery_status']` — each appears in `exportToolSchemas()`.
- The generated fallback schema (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`) includes `fieldId`, `field_id`, `productId`, `product_id`, `orderId`, `order_id` (probe: all `true`). A native tool-caller can therefore name the field, product and order.
- `apply_imagery_prescription` and `get_imagery_status` are wired to the engine functions at `src/farmbench/tools/registry/imagery.ts:60` and `:87`; `get_imagery_status` is `readOnly: true` and phase `'*'`.

## What is broken or missing for an AI agent

- No exposure defect was found for the imagery tools themselves. The handler for `order_imagery` defaults `seed` to `'farmbench'` when `context.seed` is not a string (`registry/imagery.ts:34-35`), so a direct handler call outside a seeded session would silently use a fixed seed; the dispatcher path supplies the run seed.
- The schemas are generated fallbacks rather than closed hand-written schemas: `additionalProperties: false` with a large shared property bag and no `required` fields. A caller that omits `productId` gets `UNKNOWN_PRODUCT` at `registry/imagery.ts:31-33` rather than a schema-level validation error. This is a usability gap, not a reachability blocker.
- `get_imagery_status` returns only `stale: imageryAlerts(state).length` (`registry/imagery.ts:87`); it does not enumerate which orders are stale, their expiry dates, or a refresh tool (see stage 5).

## Fix

1. Add closed hand-written schemas for the three imagery tools that declare `required: ['fieldId','productId']` for `order_imagery` and `required: ['orderId']` for `apply_imagery_prescription`, so missing args fail at validation with an actionable message.
2. Have `get_imagery_status` return per-order freshness metadata (`orderedDay`, `validUntilDay`, `stale`, `enablingTool`) rather than a bare count.

## Evidence citations

`src/farmbench/tools/registry/imagery.ts#imageryToolEntries:17-92`, `#order_imagery:19-48`, `#apply_imagery_prescription:50-66`, `#get_imagery_status:68-91`; `src/farmbench/tools/registry.ts:42,135`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `--seed 1` probe fields `imageryTools`, `imageryInSchemas`, `duplicateRegistrations`, `fallbackKeysOrderImagery`, `orderImageryFirstCall`.
