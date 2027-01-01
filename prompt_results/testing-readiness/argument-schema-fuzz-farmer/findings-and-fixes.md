# Findings and fixes

Re-derived on 2026-12-28 from current source and fixed-seed (`--seed 1`)
provider-free probes for `prompts/testing_prompts/15-argument-schema-fuzz-farmer.md`.

Severity order: **High** = documented provider/dispatch contract is broken for a
material set of tools; **Medium** = predictable validation gap or silent
acceptance; **Low** = hygiene or documentation drift.

## F-01 (High) — Provider-advertised arguments are rejected by dispatch

**Observed:** 497 provider-declared keys across 136 tools fail dispatch validation
with `must NOT have additional properties`.

Examples:

- `terminate_crop` advertises `scheduledDay`, `windowDays`, `event`,
  `guardianHerdId`, `guardian_herd_id`, `inputProductId`, `outputProductId`,
  `sourceLotId`; dispatch rejects all of them.
- `haul_load` advertises `scheduledDay`; rejected.
- `get_elevator_matrix` advertises `quantity`; rejected after normalization.
- `get_food_safety_status` and `get_advice` advertise `lot_id`; rejected.

**Root cause:**

- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` merges
  `COMMON_TOOL_ARG_KEYS` into provider-facing fallback schemas.
- `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS` (line 676) builds the
  dispatch property table from `ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME`,
  required groups and a small literal set, but **omits `COMMON_TOOL_ARG_KEYS`**.
- Generated mutation tools get
  `validationInputSchema = validationSchemaFor(domain, true)` (line ~261), so
  the advertised provider property is missing from dispatch validation.

**Fix:**

- In `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS`, include
  `...COMMON_TOOL_ARG_KEYS`, both spellings from `TOOL_ARG_ALIASES`, and every
  key reachable from `fallbackArgKeysFor`.
- Better: derive the generated `validationInputSchema` properties from the
  provider-facing `inputSchema` properties (plus declared alias spellings) so
  there is one property authority.
- Add a regression test in `tests/unit/tool-schema-parity.test.ts` that iterates
  every `exportToolSchemas()` property and asserts
  `validateToolArgs(tool, { [key]: sampleFor(property) })` does not fail with
  `additionalProperties`.

## F-02 (High) — Alias normalization injects keys that closed schemas reject

**Observed:** `normalizeToolArgKeys` mirrors aliases and keeps the original
snake key. It also injects `inventoryLotId` for `lot_id` and `quantityKg`/
`quantityL` for `quantity`. If the destination key is absent from the closed
validation schema, a valid PROVIDER-ADVERTISED snake spelling fails:

- `get_inventory {"lot_id": "L-NOPE"}` → `VALIDATION_ERROR`
- `get_food_safety_status {"lot_id": "x"}` → `VALIDATION_ERROR`
- `get_advice {"lot_id": "x"}` → `VALIDATION_ERROR`
- `get_elevator_matrix {"quantity": 10}` → `VALIDATION_ERROR`
- `settle_crop_share {"lease_id": "L-NOPE", "quantity": 10}` →
  `VALIDATION_ERROR`
- 30 tools advertise `application_id` and 30 advertise `bin_id`; normalization
  adds `applicationId`/`binId` which then fail closed validation.

**Root cause:**

- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (line 354;
  legacy lot/quantity branches lines 379-398) always mirrors and never deletes.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` (line 252) receives
  the mirrored object and validates every key against the closed schema.

**Fix:**

- Make normalization schema-aware or make validation schema alias-complete:
  - In `validateToolArgs`, validate against a schema whose properties include
    every mirrored alias target, or filter synthetic mirror keys to those the
    tool's schema declares before calling AJV.
  - In `normalizeToolArgKeys`, do not inject `inventoryLotId` when the tool
    schema does not declare it (and similarly for `quantityKg`/`quantityL`), or
    add those keys to the generated validation schema.
- Add per-tool regression tests for every `TOOL_ARG_ALIASES` pair exercised
  against a closed schema.

## F-03 (High) — Alternate snake/camel spellings of advertised keys are rejected

**Observed:** 1,717 alternate spellings across 260 tools fail validation when the
advertised spelling succeeds.

Examples:

- `activate_work_order` advertises `attachmentId`; `attachment_id` →
  `VALIDATION_ERROR` (`must NOT have additional properties`).
- `start_work_order` advertises `donor_id`; `donorId` →
  `VALIDATION_ERROR`.
- `arm_disaster_campaign` advertises `daysLate`; `days_late` →
  `VALIDATION_ERROR`.

**Root cause:** `aliasExpandedSchema` is applied to hand-written and read-only
schemas, but generated mutation tools use `validationSchemaFor(domain, true)`
whose property table contains only the keys in `VALIDATION_ARG_KEYS` and not the
alias-expanded spellings from `TOOL_ARG_ALIASES`.

**Fix:**

- In `src/farmbench/tools/registry.ts` TOOL_REGISTRY wrapping (generated branch
  around lines 903-945), pass `validationSchemaFor(domain, true)` through
  `aliasExpandedSchema`, or include all `TOOL_ARG_ALIASES` keys/values in
  `VALIDATION_ARG_KEYS`.
- Keep the provider projection canonical (`canonicalArgKeys`) but make dispatch
  accept both spellings as documented in
  `lat.md/tool-domains.md#Argument normalization`.
- Add a parity test for each alias pair (`validateToolArgs(tool, {snake: v})` and
  `{camel: v}` both accepted when the concept is declared).

## F-04 (Medium) — Three hand-written schemas are not closed; unknown keys are silently accepted

**Observed:**

- `get_herd_status {madeUpKey: "x"}` → `OK` (`status: ok`)
- `recalibrate_sensor {madeUpKey: "x"}` → reached handler (`NOT_FOUND`)
- `repair_machine {machineId: "M1", madeUpKey: "x"}` → `validateToolArgs` `ok`

**Root cause:** the following hand-written schemas lack
`additionalProperties: false`:

- `src/farmbench/tools/registry/machinery-repair.ts`:
  - `repair_machine` (line 57)
  - `recalibrate_sensor` (line 652)
- `src/farmbench/tools/registry/foundation.ts`:
  - `get_herd_status` (line 148)

`unsupportedToolArgs` only inspects declared schema keys, so undeclared keys pass
through open schemas without an `unsupportedArgs` issue.

**Fix:**

- Add `additionalProperties: false` to the TypeBox object options for these
  three entries (or wrap hand-written `Type.Object` schemas in the registry
  `canonicalizeProviderSchema`/closure path with `additionalProperties: false`).
- Add a test that every exported provider-visible `inputSchema` has
  `additionalProperties: false`.

## F-05 (Medium) — Untyped schema keys accept wrong types and oversized values

**Observed:** 5,080 wrong-type property probes were accepted; 5,077 came from
the fallback `UNTYPED_TOOL_ARG_SCHEMA` (`{ not: { type: 'null' } }`). This affects
426 tools. Only 83 of 1,194 array properties declare `maxItems`, and 0 string
properties declare `maxLength`.

Representative:

- `plant_field {..., zones: <300 items>}` passes schema validation.
- `get_fields {limit: "abc"}` is rejected (typed read schema), while the same
  wrong type on an untyped common mutation key is accepted.
- A 200,000-character string passes `validateToolArgs`; only the dispatcher's
  64 KiB `MAX_ARGS_BYTES` guard rejects it with `PAYLOAD_TOO_LARGE`.

**Root cause:** `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
(line 2034) returns `UNTYPED_TOOL_ARG_SCHEMA` (line 2029) whenever a key is not
in `TYPED_TOOL_ARGS`, `BOOLEAN_TOOL_ARGS`, `STRING_TOOL_ARGS`,
`NUMERIC_TOOL_ARGS`, or a suffix heuristic.

**Fix:**

- Extend `toolArgSchema` typing for the remaining identifier/string arrays and
  numeric keys; add conservative `maxLength`/`maxItems` limits to string and
  array properties (mirroring the dispatcher 64 KiB ceiling).
- Add a boundary test per declared property that supplies a wrong-typed sample
  and expects `ok: false`, except explicitly documented union properties.

## F-06 (Medium) — Opaque unknown-action and unknown-id failures omit discovery hints

**Observed:**

- `manage_livestock {action: "bogus"}` → `NOT_FOUND` with
  `{herdId: "", rawCode: "UNKNOWN_ID"}`. The invalid action is indistinguishable
  from a missing herd and no allowed-action list is returned.
- `get_field_status {fieldId: "F-NOPE"}` → `NOT_FOUND` with
  `{fields: [], rawCode: "UNKNOWN_ID"}`; no `message`, `tool` or
  `enablingTool: "get_fields"`.
- `plant_field` / `harvest_field` unknown field → `UNKNOWN_FIELD` with only
  `{fieldId}`.
- `buy_livestock` unknown species → `UNKNOWN_SPECIES` with only `{speciesId}`.

**Root cause:**

- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` does not
  validate the action against `MANAGE_LIVESTOCK_ACTIONS` (line 3660) before
  resolving the herd.
- `src/farmbench/tools/registry/observability.ts:539` returns
  `{ state, code: 'UNKNOWN_ID', data: { fields: [] } }`.
- Multiple work-order and livestock handlers return
  `code: 'UNKNOWN_FIELD'` / `'UNKNOWN_SPECIES'` with only the id.

**Fix:**

- In `manageLivestock`, reject an unknown action with `VALIDATION_ERROR` and
  data `{ tool: 'manage_livestock', allowedActions: MANAGE_LIVESTOCK_ACTIONS }`
  before herd lookup.
- Update `get_field_status` unknown-id data to include
  `{ message: 'unknown field', tool: 'get_field_status', enablingTool: 'get_fields', fieldId }`.
- At the shared work-order field lookup sites (for example
  `src/farmbench/tools/registry-work-order-planting.ts:683`,
  `registry-work-order-harvest.ts:183`, `registry-work-orders.ts` UNKNOWN_FIELD
  returns), attach `message` and `enablingTool: 'get_fields'`.
- Add a test that unknown-id rejections carry a discoverable `enablingTool` or
  list.

## F-07 (Low) — Bogus inventory identifiers accepted as dispatch keys

**Observed:** Generated dispatch schemas accept keys sourced from
`input-schema-fallbacks.json` `all`, including `NaN`, `POSITIVE_INFINITY`,
`MIXED_FIELD_USE_ZONE_TOOL`, `ScoutingObservationState`, `SensorState`,
`StripTrialState`, `Answers`, `PPE`, and `VRI`.

Example: `create_lease {parcel_id: "P1", NaN: 1}` and
`create_lease {parcel_id: "P1", MIXED_FIELD_USE_ZONE_TOOL: true}` both pass
`validateToolArgs` with `ok: true`.

**Root cause:** `src/farmbench/tools/input-schema-fallbacks.json` / `raw.all`
contains non-argument identifiers from the static inventory, and
`src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` feeds them into
`VALIDATION_ARG_KEYS`.

**Fix:** filter the generated inventory to valid argument identifiers (or
regenerate it from handler argument reads); remove the bogus entries from
`raw.all` / `ALL_TOOL_ARG_KEYS`; add a test that a random unknown key fails on
generated mutation tools.

## F-08 (Low) — Documentation contradicts dispatcher code canonicalization

**Observed:** `lat.md/tool-domains.md#Result codes` says `canonicalToolCode` is
opt-in and that the dispatcher leaves legacy codes on the wire for stability. In
the current tree, `src/farmbench/runner/dispatcher.ts:730` calls
`canonicalToolCode(code)` unconditionally and attaches `data.rawCode`; a call to
an unknown tool returns `code: "NOT_FOUND"` with `rawCode: "UNKNOWN_TOOL"`.

**Fix:** either update the doc to state that envelopes are canonicalized and
`rawCode` preserves the legacy value, or change `envelope()` to keep legacy
codes on the wire. The prompt's error-stability contract expects canonical
codes, so the doc update is the lower-risk fix.

## F-09 (Low) — Documentation references a tool that does not exist

**Observed:** `lat.md/tool-domains.md#Dry run` and
`lat.md/tool-catalog.md#Machinery, repair, and auctions` refer to
`rest_until_fit`; `findTool("rest_until_fit")` returns `undefined` and no
registry entry exists.

**Fix:** remove the stale references or register the tool. If the dispatcher-owned
clock advance was removed by design, update both docs and any tool table.

## Observed non-findings

- Expected validation rejections are not findings: out-of-range numbers (0
  accepted), unknown enum values on typed fields (for example
  `get_shared_market.service`, `get_herd_status.detail`), required-argument
  blanks, wrong-typed typed fields, malformed non-object shapes, and `dry_run` on
  non-preview tools all returned predictable rejections.
- No `validateToolArgs` throw occurred in 58,165 fuzz calls.
- No session crash or half-applied state mutation was observed: state hashes were
  unchanged after every probe, including over-limit payloads and malformed calls.
- `isFailedEnvelope`/`isSuccessfulEnvelope` narrowed observed envelopes correctly.
- Phase/availability gating is consistent with `isToolAvailableInPhase` across all
  five phases.
- `get_shared_market` refuses an unknown `service` before the handler; `attend_event`
  returns its `available` event list on unknown ids; `get_safety_status` exposes
  its `enablingTool`.

## References

- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/error-model.md`
- `lat.md/public-api.md`
- `lat.md/runner-internals.md`
- `lat.md/tool-catalog.md`
- `src/farmbench/tools/registry.ts#exportToolSchemas`
- `src/farmbench/tools/registry.ts#validationSchemaFor`
- `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`
- `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`
- `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeToolCore`
- `src/farmbench/runner/dispatcher.ts#ToolFailureData`

## Implementation status (2026-12-30)

All nine findings are **Implemented and verified**; no items are blocked.

### F-01 (High) — Provider-advertised arguments rejected by dispatch

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`,
  `aliasExpandedSchema`; removed the separate broad `validationSchemaFor` /
  `VALIDATION_ARG_KEYS` authority. Generated and hand-written tools now derive
  `validationInputSchema` from the provider-facing `inputSchema` plus declared
  aliases and legacy mirrors.
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `every provider-declared argument passes dispatch validation` (all provider
  schemas, zero `additionalProperties` rejections); `verification.md` probe
  `parity-probe.ts` reported `provider keys additionalProperties failures 0`.
- **Intentional behaviour change:** dispatch now accepts the provider-advertised
  property table instead of the broad all-keys table; unadvertised per-tool keys
  are rejected.

### F-02 (High) — Alias normalization injects keys closed schemas reject

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry.ts#aliasExpandedSchema` —
  adds `lot_id`/`lotId`/`inventoryLotId` as one family and
  `quantityKg`/`quantityL` whenever `quantity` is advertised.
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `legacy lot and quantity shorthands are accepted with generated mirrors`;
  `f-individual-probe.ts` showed `settle_crop_share`, `get_elevator_matrix`,
  `get_food_safety_status`, and `get_advice` accepted. Note: current
  `get_inventory` advertises only `cursor`/`limit` (the audited `lot_id` surface
  was already narrowed in the current tree); all 225 tools that advertise
  `lot_id` now pass alias parity.
- **Intentional behaviour change:** legacy mirror keys are accepted only when a
  source key in their family is advertised.

### F-03 (High) — Alternate snake/camel spellings rejected

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry.ts#aliasExpandedSchema` now
  computes the transitive alias family (`aliasFamilyFor`); consultation alias
  entries are canonicalized and alias-expanded in `ALIAS_TOOL_ENTRIES`.
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `every advertised alias pair is accepted at dispatch`; `parity-probe.ts`
  reported `alias additionalProperties failures 0`.
- **Intentional behaviour change:** alternate spellings are accepted at the
  boundary while the provider projection stays canonical.

### F-04 (Medium) — Three hand-written schemas are not closed

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/machinery-repair.ts`
  (`repair_machine`, `recalibrate_sensor`), `src/farmbench/tools/registry/foundation.ts`
  (`get_herd_status`) — added `additionalProperties: false`.
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `every provider-visible schema is closed` and `three previously open schemas
  reject unknown keys`.

### F-05 (Medium) — Untyped schema keys accept wrong types and oversized values

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/input-schema-fallbacks.ts` —
  `toolArgSchema`, `EXTRA_BOOLEAN_TOOL_ARGS`, `EXTRA_NUMERIC_TOOL_ARGS`,
  `ARRAY_TOOL_ARGS`, `OBJECT_TOOL_ARGS`, expanded `NUMERIC_KEY_SUFFIX`;
  `src/farmbench/tools/registry.ts#withArgBounds` bounds hand-written schemas;
  string `maxLength = 65536`, array `maxItems = 256`.
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `every typed property rejects a wrong-typed value at its path` and
  `declared string and array properties carry defensive bounds`; probes:
  `wrong-type-probe.ts` checked 45,584 typed properties with 0 failures;
  `limits-probe.ts` checked 18,987 string and 1,603 array properties with 0
  accepted oversize values.
- **Intentional behaviour change:** `toolArgSchema` now returns concrete types
  and bounds; tests that asserted the old unbounded fragments were updated.

### F-06 (Medium) — Opaque unknown-action and unknown-id failures omit hints

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/livestock/registry-livestock.ts`
  (`manageLivestock`, `ALL_MANAGE_LIVESTOCK_ACTIONS`),
  `registry-livestock-followups.ts`, `registry-livestock-husbandry.ts`,
  `registry-livestock-depth.ts` (handler action lists),
  `src/farmbench/tools/registry/observability.ts` (`get_field_status`
  `UNKNOWN_ID`), all `UNKNOWN_FIELD` returns, and
  `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`UNKNOWN_SPECIES`).
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `unknown actions and ids carry discovery hints`; `f-individual-probe.ts`
  returned `VALIDATION_ERROR` with `allowedActions` for a bogus
  `manage_livestock` action, and `message`/`enablingTool` for field and species
  failures.
- **Intentional behaviour change:** unknown `manage_livestock` actions are now
  rejected before herd lookup with `VALIDATION_ERROR`; unknown ids carry
  `enablingTool: "get_fields"` (or `get_livestock_guide`).

### F-07 (Low) — Bogus inventory identifiers accepted as dispatch keys

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/input-schema-fallbacks.ts` —
  `validArgumentKey` filters `ALL_TOOL_ARG_KEYS`, `COMMON_TOOL_ARG_KEYS` and
  `fallbackArgKeysFor`; removed `PPE`/`VRI` from `V6_HANDLER_ARG_KEYS` and
  `priceCentsPerBu` from `V3_HANDLER_ARG_KEYS`; registry dispatch derives from
  the per-tool provider schema.
- **Evidence:** `tests/unit/argument-schema-fuzz-readiness.test.ts` —
  `bogus inventory identifiers are rejected on generated mutation tools`;
  `parity-probe.ts` rejected every listed bogus key on `create_lease`.

### F-08 (Low) — Documentation contradicts dispatcher code canonicalization

- **Status:** Implemented and verified.
- **Files/symbols:** `lat.md/tool-domains.md` `Result codes` paragraph now
  states that envelopes are canonicalized and `data.rawCode` preserves the
  legacy value.
- **Evidence:** `rg -n "canonicalToolCode" lat.md/tool-domains.md` and
  `lat check` (repo-wide pre-existing errors remain; the edited paragraph is
  consistent with `dispatcher.ts#envelope`).

### F-09 (Low) — Documentation references a tool that does not exist

- **Status:** Implemented and verified.
- **Files/symbols:** removed stale `rest_until_fit` references from
  `lat.md/tool-domains.md` (`Dry run`) and `lat.md/tool-catalog.md`
  (`Machinery, repair, and auctions`).
- **Evidence:** `rg -n "rest_until_fit" lat.md src tests` returns no matches;
  `findTool("rest_until_fit") === undefined` was the recorded audit evidence.
