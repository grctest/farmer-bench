# Observation and memory tool arguments

Domain coverage: `observe` (84), `memory` (2), `clock` (3), `competitors` (3),
`climate` (1), `human_baseline` (1), `management_zones` (2), `supply_shocks` (1),
`runner` (1), `season` (1), `chains` (2) — **101 provider-visible entries**.

Evidence: `source-verified` against `src/farmbench/tools/registry/observe.ts`,
`.../observability.ts`, `.../memory.ts`, `.../clock.ts`, `.../grid.ts`,
`.../foundation.ts`; `runtime-probed` with seed `1`, no provider.

Relevant docs: `lat.md/tool-catalog.md#Observation and memory`,
`lat.md/tool-domains.md#Dry run`, `lat.md/public-api.md#Tool envelopes`.

## Accepted and rejected inputs

| Call (seed 1 session) | Envelope code | Status | Assessment |
|---|---|---|---|
| `get_fields {}` | `OK` | `ok` | Optional paging accepted |
| `get_fields {limit: 1000}` | `VALIDATION_ERROR` | `rejected` | Expected; `/limit must be <= 25` |
| `get_fields {limit: "abc"}` | `VALIDATION_ERROR` | `rejected` | Expected; `/limit must be integer` |
| `get_fields {__fuzz: true}` | `VALIDATION_ERROR` | `rejected` | Expected; closed read schema |
| `get_fields {query: <70,000 chars>}` | `PAYLOAD_TOO_LARGE` | `rejected` | Expected; 64 KiB cap |
| `get_observation {}` | `OK` | `ok` | Read accepted |
| `get_observation {unsupported: true}` | `VALIDATION_ERROR` | `rejected` | Closed `observe` schema |
| `get_field_status {dry_run: true}` | `VALIDATION_ERROR` | `rejected` | Expected; `/dry_run` rejected on read-only tool |
| `get_field_status {fieldId: "F-NOPE"}` | `NOT_FOUND` (`rawCode: UNKNOWN_ID`) | `rejected` | Opaque failure data (finding F-06) |
| `get_inventory {lot_id: "L-NOPE"}` | `VALIDATION_ERROR` | `rejected` | Provider advertises `lot_id`; alias injection rejects it (F-02) |
| `get_food_safety_status {lot_id: "x"}` | `VALIDATION_ERROR` | `rejected` | Same `lot_id`/`inventoryLotId` injection issue |
| `get_shared_market {service: "bogus"}` | `VALIDATION_ERROR` | `rejected` | Expected; `/service` enum |
| `get_herd_status {detail: "bogus"}` | `VALIDATION_ERROR` | `rejected` | Expected; `/detail` enum |
| `get_herd_status {madeUpKey: "x"}` | `OK` | `ok` | **Silent acceptance**; schema is not closed (F-04) |
| `get_reputation {counterpartyId: "N-DOES-NOT-EXIST"}` | `OK` | `ok` | Neutral default score returned; no failure |

## Schema notes

- `get_fields`, `get_inventory`, `get_work_orders`, `get_notices` are capped at
  `limit <= 25`; out-of-range and wrong-type inputs are rejected before handlers.
- `get_field_status` has an alias-expanded validation schema, but its provider
  schema advertises only canonical spellings after `canonicalArgKeys`; a caller
  sending the non-advertised alias can still be rejected.
- `get_herd_status` is a hand-written TypeBox `Type.Object` without
  `additionalProperties: false`, so unknown keys reach the handler.
- `get_fields` with a 70,000-character string reached `PAYLOAD_TOO_LARGE`, not
  `VALIDATION_ERROR`; this is the expected dispatcher-level defence.
- `get_fields {cursor: 1e12}` was accepted; there is no upper cursor bound.

## References

- `lat.md/tool-catalog.md#Observation and memory`
- `lat.md/tool-domains.md#Dry run`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
- `src/farmbench/tools/registry/observability.ts#getFieldStatus`
- `src/farmbench/tools/registry/memory.ts#memoryToolEntries`
- `src/farmbench/tools/registry/clock.ts#clockToolEntries`
- `src/farmbench/tools/registry/foundation.ts#get_herd_status`
- `src/farmbench/tools/registry/grid.ts#gridToolEntries`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`