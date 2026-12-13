# Stage 1 - Tool exposure

Are the imagery order and prescription tools registered, routed and callable?

## Contract

`lat.md/crops.md#Precision imagery and decision support` names the tools:
`order_imagery`, `apply_imagery_prescription`, `get_imagery_status`.

## What the source shows (verified)

- Definitions: `src/farmbench/tools/registry/imagery.ts:22-104`
  (`order_imagery` `:26`, `apply_imagery_prescription` `:57`,
  `get_imagery_status` `:75`).
- Registration: `imageryToolEntries` is imported at
  `src/farmbench/tools/registry.ts:54` and spread into the registry at `:161`.
- Inventory pins: `tests/unit/tools/registry-inventory.test.ts:30,192,355`.
- Argument surfaces exist in the generated fallback table
  (`src/farmbench/tools/input-schema-fallbacks.json`, entries for
  `order_imagery`, `apply_imagery_prescription`, `get_imagery_status`), and
  `fieldId`/`field_id`, `productId`/`product_id`, `orderId`/`order_id` are in
  `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:1216-1251`).
- Phases: order and apply are `M/A/E`; status is `*`
  (`src/farmbench/tools/registry/imagery.ts:29,60,78`), so the tools are usable
  in a normal season loop.

## Verdict

**Exposed and routed.** No finding in this stage. Reachability is
source-verified, not re-probed.
