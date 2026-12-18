# Stage 2 — Set conditions: does `setResumeConditions` record inspectable gates?

**Verdict: persistence WORKS; the provider-facing encoding is BROKEN.** Once a gate is set it
survives in state, is read back by observation and reads, and is re-checked before resume. But
the schema advertised to the agent lists camelCase aliases the handler rejects and omits two of
the six valid gates.

## Design intent

`lat.md/scheduler.md#Carry-over and resume` documents `ResumeConditions` as a **closed set** —
`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`,
`lightning_clear` — with unknown keys rejected. `lat.md/tool-domains.md#Schema fallbacks` says
generated schemas expose one key per alias pair and are checked against handler reads.

## What works (source-verified)

- `carry-over.ts#setResumeConditions` (201–206) calls `parseResumeConditions` (154–198) and writes
  `order.resumeConditions`; `clearResumeConditions` (209–214) removes them.
- `parseResumeConditions` validates the six closed keys, enforces agronomic ranges
  (`min_soil_temp` −50..50, `max_soil_moisture` 0..1000, `wind_below` 0..100,
  `no_rain_next_ticks` 0..365, `smoke_index_max` 0..100) and requires `lightning_clear` to be a
  boolean. Unknown keys throw rather than being silently ignored.
- Live caller: `tools/registry/scheduler.ts#set_resume_conditions` (1250–1307) resolves the order
  by id, calls `setResumeConditions` / `clearResumeConditions` (1286–1288), catches errors into
  `VALIDATION_ERROR` (1284–1295), commits a replacement `state` (1296–1305) and returns
  `resumeConditions` for read-back. `tools/input-schema-fallbacks.json` registers the tool's keys
  `["action","conditions","workOrderId","work_order_id"]`.
- Persistence chain: `WorkOrderState.resumeConditions` (`work-orders.ts:521–522`) →
  `resumeWorkOrder` (837–862) does *not* clear gates → `observe-views.ts:4849–4851` and
  `get_work_orders` project them back to the agent.

## What is broken or missing

- **F3 (medium):** `input-schema-fallbacks.ts#toolArgSchema.conditions` (1744–1757) publishes
  `minSoilTemp`, `maxSoilMoisture`, `windBelow`, `noRainNextTicks` as valid properties, but
  `parseResumeConditions` rejects every camelCase key with `RangeError('unsupported resume
  condition: …')` (carry-over.ts:159–162). The tool returns `VALIDATION_ERROR` even though the
  agent followed its own schema.
- The same schema omits `smoke_index_max` and `lightning_clear`, and the tool description at
  `registry/scheduler.ts:1254–1255` lists only four gates. An agent cannot discover two of the
  six documented gates through the public surface (it could guess the exact snake_case key,
  since `additionalProperties: true`).
- There is no per-order `resumeConditions` view that explains *why* a gate is currently unmet;
  `get_action_capacity#pausedOrders` only emits `predictedClearTick` (registry/scheduler.ts:256).

## How to fix

- Make `input-schema-fallbacks.ts#toolArgSchema.conditions.properties` mirror
  `carry-over.ts#RESUME_CONDITION_KEYS` exactly (six snake_case keys), remove the camelCase
  aliases or normalize nested `conditions` keys in `normalizeToolArgKeys`.
- Update the `set_resume_conditions` description to name all six gates; keep the handler's
  `VALIDATION_ERROR` catch as a defense (it is the fix for the prior harness-error finding).

## Evidence labels

source-verified (handler, parser, schema, call chain); committed-artifact for the generated
schema JSON; no runtime probe.
