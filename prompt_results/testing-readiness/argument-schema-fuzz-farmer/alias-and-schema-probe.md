# Alias and schema probe

Re-derived on 2026-12-28 with a fixed-seed (`--seed 1`) provider-free probe.

## Schema coverage

| Metric | Result |
|---|---|
| Provider-visible tools | 533 (`526` registry + `7` aliases) |
| Exported schemas (`exportToolSchemas`) | 533 |
| Hand-written schemas | 111 |
| Generated fallback schemas | 415 |
| Permissive / schema-less tools | 0 |
| Placeholder tools | 0 |
| Provider schemas closed (`additionalProperties: false`) | 530 / 533 |
| Schemas exposing `dry_run` | 355 (matches `toolAcceptsDryRun` = 355) |
| Tools reduced to `['action']` only | 0 |
| Smallest meaningful schema | 1 property (`horizon_days`, `session_id`, `sensor_id`, `asset_id`, `lot_id`, `machine_id`, `field_id`, `focus`) |

References: `lat.md/tool-domains.md#Schema fallbacks`,
`lat.md/tools.md`, `src/farmbench/tools/registry.ts#exportToolSchemas`,
`src/farmbench/tools/registry.ts#fallbackInputSchema`,
`src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`.

No tool is still reduced to an action-only schema, so requirement 1 (schema
coverage) is satisfied at the coarse level. The remaining gaps are schema
quality and parity, not absence of schemas.

### Property-count distribution

| Statistic | Value |
|---|---|
| Minimum properties per provider schema | 1 |
| Median | 14 |
| Mean | 74.2 |
| Maximum | 493 |
| One-key schemas | 15 |
| Schemas with ≤ 2 keys | 28 |

The large maximum comes from fallback schemas that merge the broad
`COMMON_TOOL_ARG_KEYS` inventory into every mutation tool.

## Alias normalization

`normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts`) is applied at
the invoke boundary (`src/farmbench/runner/dispatcher.ts:1401`) and again inside
`validateToolArgs` (`src/farmbench/runner/tool-validation.ts:252`).

### What works

- Explicit camelCase wins over a conflicting snake_case value (`field_id: "A", fieldId: "B"` keeps `fieldId: "B"`).
- Snake keys are mirrored to camel keys for valid strings and finite numbers.
- Required alternatives in `REQUIRED_TOOL_ARGS` accept their documented spellings
  (for example `plant_field` accepts `field_id`/`fieldId`, `crop`/`cropId`/`crop_id`,
  `seed_units`/`seedUnits`).
- `dry_run: true` is rejected with `VALIDATION_ERROR` at `/dry_run` on read-only
  tools such as `get_field_status` and `get_crop_guide`.

### What fails

- **No validation after alias injection.** `normalizeToolArgKeys` keeps the
  original snake key and injects a second canonical key; closed dispatch schemas
  then reject the extra key with `must NOT have additional properties`.
- **Concrete failures observed:**
  - `get_inventory {"lot_id": "L-NOPE"}` → `VALIDATION_ERROR` (additional properties)
  - `get_food_safety_status {"lot_id": "x"}` → `VALIDATION_ERROR`
  - `get_elevator_matrix {"quantity": 10}` → `VALIDATION_ERROR`
  - `settle_crop_share {"lease_id": "L-NOPE", "quantity": 10}` → `VALIDATION_ERROR`
- **Alternate spelling rejected:** 1,717 snake/camel alternates across 260 tools
  failed when the advertised spelling succeeded. Examples:
  - `activate_work_order` advertises `attachmentId`; `attachment_id` → `VALIDATION_ERROR`
  - `start_work_order` advertises `donor_id`; `donorId` → `VALIDATION_ERROR`
  - `arm_disaster_campaign` advertises `daysLate`; `days_late` → `VALIDATION_ERROR`

## Provider schema vs dispatch acceptance

| Check | Result |
|---|---|
| Provider-declared keys rejected at dispatch (`additionalProperties`) | **497 keys / 136 tools** |
| Provider key rejections caused by injected alias keys | 69 (7 `lot_id` → `inventoryLotId`; 30 `application_id`; 30 `bin_id`; 2 `quantity` → `quantityKg`) |
| Provider key rejections caused by missing dispatch properties | 428 (`scheduledDay` 78, `windowDays` 75, `guardianHerdId`/`guardian_herd_id` 55 each, `sourceLotId` 54, `inputProductId` 38, `event` 36, `outputProductId` 35, `seedUnit`/`seed_unit` 1 each) |
| Dispatch schema properties absent from provider schema | broad per-domain key tables (expected migration tolerance; see below) |
| Query of bogus JSON-inventory identifiers | `NaN`, `POSITIVE_INFINITY`, `MIXED_FIELD_USE_ZONE_TOOL`, etc. accepted on generated schemas such as `create_lease` |

### Representative rejected provider keys

- `terminate_crop` advertises `scheduledDay`, `windowDays`, `event`,
  `guardianHerdId`, `inputProductId`, `outputProductId`, `sourceLotId`; all are
  rejected by dispatch with `must NOT have additional properties`.
- `haul_load` advertises `scheduledDay`; dispatch rejects it.
- `get_elevator_matrix` advertises `quantity`; dispatch rejects it because
  normalization injects `quantityKg`.
- `get_food_safety_status` and `get_advice` advertise `lot_id`; dispatch rejects
  them because normalization injects `lotId` and `inventoryLotId`.

### Root cause

- `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:1594`)
  merges `COMMON_TOOL_ARG_KEYS` into provider schemas.
- `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts:676`) is built from
  `ALL_TOOL_ARG_KEYS` plus `TOOL_ARG_KEYS_BY_NAME` and required groups, but does
  **not** include `COMMON_TOOL_ARG_KEYS`. Generated mutation tools therefore get
  `validationInputSchema = validationSchemaFor(domain, true)` with a property
  table that omits keys their own provider schema advertises.
- `aliasExpandedSchema` is used for hand-written and read-only tools, but not for
  the generated mutation validation schema, so alternate alias spellings are
  absent there too.

## Schema typing gaps

| Check | Result |
|---|---|
| Wrong-type values accepted | 5,080 property probes; 5,077 came from untyped `not:null` properties (426 tools), 3 from an intentional boolean/string/number union |
| Out-of-range numeric values accepted | 0 (minimum/maximum bounds enforced where declared) |
| Oversized arrays accepted | 358 probes; only 83 of 1,194 array properties declare `maxItems` |
| Oversized strings accepted by `validateToolArgs` | 8,416 probes; 0 string properties declare `maxLength` (the dispatcher still enforces the 64 KiB payload cap) |

References: `src/farmbench/tools/input-schema-fallbacks.ts#UNTYPED_TOOL_ARG_SCHEMA`,
`src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`,
`src/farmbench/runner/limits.ts#MAX_ARGS_BYTES`.

## Registry surface note

`src/farmbench/tools/registry.ts#validationSchemaFor` creates a large
`VALIDATION_SCHEMA` table per domain; `TOOL_REGISTRY` then attaches that broad
schema to generated tools. The provider-facing schema is deliberately narrower.
The two views need a single authoritative property table (or an explicit parity
test) before this surface can be called stable.

## Supporting documents

- `lat.md/tool-domains.md` — registry groups, dry run, schema fallbacks, argument normalization
- `lat.md/tools.md` — registry and provider-facing schema view
- `lat.md/error-model.md` — validation boundaries
- `lat.md/runner-internals.md` — guards and validation
- `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`
- `src/farmbench/tools/registry.ts#exportToolSchemas`
- `src/farmbench/tools/registry.ts#providerVisibleTools`
- `src/farmbench/tools/registry.ts#toolAcceptsDryRun`
- `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`
