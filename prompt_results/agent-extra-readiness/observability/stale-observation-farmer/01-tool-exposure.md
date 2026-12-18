# Stage 1 - Tool exposure

**Verdict: BROKEN.** The three imagery tools are registered, phase-routed and
dispatcher-callable, but the assembled provider schema cannot express the
arguments the handlers require, and the product catalog the purchase needs is
never published to the agent.

**Evidence:** source-verified; schema-probe (`exportToolSchemas()`); no runtime run.
**Design references:** `lat.md/crops.md#Precision imagery and decision support`
(crops.md:181-185), `lat.md/tool-domains.md#Schema fallbacks`,
`lat.md/tool-catalog.md#Provider schema surface` (tool-catalog.md:164-168).

## What works

- `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` registers
  `order_imagery` (order 155, phase `M/A/E`), `apply_imagery_prescription`
  (156, `M/A/E`) and `get_imagery_status` (157, phase `*`, `readOnly: true`).
  They are spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  (registry.ts:161), so `findTool` and `availableToolsForState` resolve them;
  none carries an `available` predicate or prerequisite domain, so they are
  admitted on the opening farm.
- The dispatcher validates against `tool.validationInputSchema ?? tool.inputSchema`
  (`src/farmbench/runner/tool-validation.ts#validateToolArgs`, tool-validation.ts:290).
  For these generated tools the validation schema is the broad `field_work`
  migration schema, which contains `product_id`, `order_id`, `field_id` and
  their camelCase aliases (`src/farmbench/tools/registry.ts#validationSchemaFor`,
  registry.ts:260-279). A call that does send those keys reaches the handler.
- `scripts/check-enabling-tools.ts` sees the registry and the imagery file is
  present in the baseline (`scripts/enabling-tools-baseline.json:155`).

## What is broken or missing

### `order_imagery` cannot name a product

The schema-export probe for `order_imagery` exposes exactly:

```
action, advisoryOnly, field_id, order_id, payForSandbags, verb, work_order_id, dry_run
```

There is no `product_id`/`productId`. The handler requires one:
`src/farmbench/tools/registry/imagery.ts#imageryToolEntries` reads
`stringArgAny(input, 'productId', 'product_id')` (registry/imagery.ts:35) and
rejects anything not in the closed vocabulary before calling the engine
(registry/imagery.ts:36-38). `src/farmbench/engine/imagery.ts#orderImagery`
then reads `IMAGERY_PRODUCTS[productId]` (imagery.ts:151-152) and returns
`UNKNOWN_PRODUCT` for the empty string.

The key exists upstream:
`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` returns the
generated per-tool table entry for `order_imagery`, which does contain
`productId`/`product_id` (`src/farmbench/tools/input-schema-fallbacks.json`,
`tools.order_imagery`). It is removed by the provider-surface narrowing:
`src/farmbench/tools/registry.ts#mutationToolArgKeys` (registry.ts:392-413)
keeps only keys whose words appear in the tool description/name/action, and
"product" never appears in the `order_imagery` description
(registry/imagery.ts:30-31). `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`
(registry.ts:491-608) has no `order_imagery` entry, so nothing puts it back.

The committed contract test `tests/unit/tools/reference-drift.test.ts:84`
(`expectKeys('order_imagery', ['fieldId', 'productId'])`) expects both keys on
the exported provider schema, so the current assembly does not satisfy its own
registry-drift contract.

### No product catalog is ever published

`src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS` (imagery.ts:24-46) is
referenced only inside `imagery.ts` (grep of `src/`): no tool or observation
lists the product ids, labels, costs, revisit days or noise. `get_imagery_status`
(registry/imagery.ts:82-107) reports only existing orders and alerts. A text-only
agent has no way to learn that `satellite_ndvi`, `drone_thermal` or `drone_rgb`
exist, even if it can pass a key.

### `apply_imagery_prescription` cannot name the order

The probe properties are:

```
action, benchmarkRevenueCentsPerAcre, bunkCmPerHead, bunk_cm_per_head, capacityBuPerHour,
creep_zone_warmed, dose_ml_per_head, drydownRatePctPerDay, exchangeRatePerHour,
feeCentsPerUnit, field_id, fuelLitresPerBu, hailRiskMultiplier, priceCentsPerBu,
rateLbPerAc, reserveCentsPerHead, strikeCentsPerUnit, verb, wage_cents_per_hour,
yardageCentsPerHead, zone_id, dry_run
```

Neither `orderId` nor `order_id` is present. The handler reads
`stringArgAny(asRecord(args), 'orderId', 'order_id')` (registry/imagery.ts:64)
and `applyImageryPrescription` looks the order up by id, returning `UNKNOWN_ID`
when the empty string misses (imagery.ts:269-272). The description
(registry/imagery.ts:61-62) does not contain the word "order", so the same
`mutationToolArgKeys` filter drops it; the fallback table
(`tools.apply_imagery_prescription`) and `TOOL_ARG_ALIASES` both know
`orderId`/`order_id`.

The same filter admits a large set of unrelated keys because short words such as
`per` appear in "per-zone" and every key containing `per` matches - for example
`priceCentsPerBu`, `capacityBuPerHour`, `feeCentsPerUnit`,
`wage_cents_per_hour`, `bunk_cm_per_head`, `reserveCentsPerHead` and
`yardageCentsPerHead`. The provider schema is therefore simultaneously missing
the one required key and advertising a dozen keys the handler never reads.

### Discovery in the text prompt

Registry order places the three tools at indices 510, 511 and 512 of 524
(schema probe). The text prompt lists at most 200 tool names
(`src/farmbench/providers/prompt.ts#visibleToolNames`, prompt.ts:222, 321-370,
644-648), ordered actionable alerts first, then a priority set
(`EXPANSION_TOOL_NAMES` + `INFORMATION_DOMAIN_TOOL_NAMES` + tools of visible
profit opportunities, prompt.ts:353-362), then registry order.
`src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES`
(registry.ts:221-229) builds from the `info-*` modules and does not include the
imagery group (it lives in `field_work`). Only `order_imagery` is rescued, via
the `precision` profit opportunity (`src/farmbench/engine/profit-opportunities.ts`,
profit-opportunities.ts:111-116 and 1036-1060). `get_imagery_status` and
`apply_imagery_prescription` are in no priority set and land past the 200-name
cap for text-only providers.

## Fix

1. Add a required-argument entry (or a hand-written closed schema):
   `order_imagery: [['fieldId','field_id'], ['productId','product_id']]` and
   `apply_imagery_prescription: [['orderId','order_id']]` in
   `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, with `product_id`
   typed as an enum of the `IMAGERY_PRODUCTS` ids.
2. Publish `IMAGERY_PRODUCTS` (id, label, costCents, revisitDays, baseNoise,
   cloudRisk) and `MAX_IMAGERY_ORDERS` from `get_imagery_status`.
3. Add the imagery tool names to
   `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (or to
   `EXPANSION_TOOL_NAMES`) so text-only prompts can discover status and apply.
4. Tighten `mutationToolArgKeys` (or give these tools hand-written schemas) so
   the schema stops advertising unread keys such as `payForSandbags`.
