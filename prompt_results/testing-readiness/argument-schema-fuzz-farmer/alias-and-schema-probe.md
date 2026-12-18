# Alias and schema probe

Docs basis: `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/error-model.md`,
`lat.md/public-api.md`, `lat.md/runner-internals.md`, `lat.md/tool-catalog.md`.
Source: `src/farmbench/tools/registry.ts`, `registry-types.ts`, `input-schema-fallbacks.ts`,
`input-schema-fallbacks.json`, `src/farmbench/runner/tool-validation.ts`.
Runtime: `/tmp/opencode/probe-fuzz.ts`, `probe-fuzz2.ts`, `probe-fuzz3.ts` (Bun 1.4.5).

## Registry census (runtime)

| Measure | Value |
|---|---|
| `TOOL_REGISTRY` entries (`listTools`) | 517 |
| provider-visible names (`providerVisibleTools`, `exportToolSchemas`) | 524 (7 aliases: `request_consultation`, `get_field_weather`, `get_planting_thermal_advice`, `get_rain_exposure`, `pause_spray`, `resume_spray`, `set_field_layout`) |
| tools whose provider schema is only `['action']` | **0** |
| schema rollout | hand-written 85, generated 432, permissive 0, unknown 0 |
| tools with `properties` in `inputSchema` | 517/517 |
| tools with `additionalProperties: false` | 513/517 (see F-1) |

`exportToolSchemas` is the provider-facing projection; `validateToolArgs` uses
`tool.validationInputSchema ?? tool.inputSchema` at dispatch. The two agree on instance
shapes because generated schemas are built from the same key inventory.

## Alias normalization

`TOOL_ARG_ALIASES` has 590 entries (snake -> camel, plus generated ones). Runtime:

- every alias mirrors to its camelCase key and the original snake key is retained
  (0 failures over the whole table);
- an explicit camelCase value wins (`{field_id:'A', fieldId:'B'}` -> `fieldId:'B'`);
- a mistyped camel value (`noiseMultiplier: NaN`) is replaced by the finite alias (0.5);
- `lot_id` also maps to `inventoryLotId`; a bare `quantity` maps to `quantityKg`
  (or `quantityL` for the `water` action).

`normalizeToolArgKeys` is applied in `validateToolArgs` and again in `invokeToolCore`
immediately before the handler. With correctly typed values, a legacy snake alias is
**not** rejected by any tool's own closed schema (0 of 390 checked pairs), so the
documented "aliases do not become validation failures" contract holds.

## Per-tool fuzz sweep (517 tools)

Args sent to `validateToolArgs` per tool: `{}`, `undefined`, `null`, `[1,2]`, a bare
string, a wrong-typed value on the first declared property, an unknown enum member, a
70,000-character string, and a 10,000-element array.

| Outcome | Result |
|---|---|
| crashes / thrown errors | 0 |
| empty args accepted / rejected | 451 / 66 |
| declared property with wrong type accepted | 0 |
| unknown enum member accepted | 0 |
| 10,000-element array accepted | 0 |
| 70,000-char string accepted by schema | 168 (F-4: dispatcher payload cap rejects at 64 KiB) |

Required-argument alternatives produce named paths instead of a bare failure, e.g.
`buy_water_right {}` reports `must have required property 'fieldId'`,
`... 'field_id'`, `must match a schema in anyOf`, `... 'sourceId'`;
`test_well` and `release_beneficials` behave the same. `retire_enterprise {}` passes its
hand-written schema and is refused in the handler.

`hasValidArgShape` (`tool-validation.ts:330`) accepts only objects, `null`/`undefined`; the
dispatcher rejects an array argument with `VALIDATION_ERROR` (runtime).

## Schema fallbacks

`fallbackArgKeysFor(name)` merges the generated `TOOL_ARG_KEYS_BY_NAME` table with
`COMMON_TOOL_ARG_KEYS` and per-tool handler aliases, filters rejected price keys except
those a tool genuinely reads, and sorts the result. `toolArgSchema(key)` types known keys
(integer 2-3 for `timesPerDay`, 0.5-2 for `noiseMultiplier`, at most 6 VRI `rates`).
`toolSchemaStatus`/`schemaRolloutReport` report the migration state above - no tool is
`permissive` any more, so `FARMBENCH_STRICT_SCHEMAS=1`'s schema-presence rejection has
nothing left to reject; it still narrows the accepted handler surface for generated tools.
