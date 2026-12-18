# Findings and fixes - argument / schema fuzz farmer

Ranked by severity. Source-verified in this checkout; runtime evidence from
`/tmp/opencode/probe-fuzz*.ts` (Bun 1.4.5, seed 1).

## F-1 (Medium) - Four hand-written tool schemas are not closed

- **Evidence class:** runtime-probed + source-verified.
- **Where:** `src/farmbench/tools/registry/machinery.ts` (`repair_machine`),
  `src/farmbench/tools/registry/observability.ts` (`recalibrate_sensor`),
  `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`buy_livestock`),
  `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`) - the only 4 of 517
  `inputSchema`s without `additionalProperties: false`.
- **What:** Ajv defaults to allowing extra properties, and `unsupportedToolArgs` only
  examines keys the schema declares. A typo or stray key (`{machineId:'M-1', condtionGain:20}`)
  is therefore silently ignored by these tools, while the other 513 refuse it.
- **Why it matters:** `src/farmbench/tools/registry.ts` asserts "Every non-placeholder
  tool now has a closed schema", and the ignored-argument policy promises no argument is
  silently ignored. These four are the exception, and `buy_livestock`/`repair_machine`
  move money.
- **Fix:** add `additionalProperties: false` (keeping every honoured alias as an explicit
  property) to those four schemas, then add a gate test that iterates `TOOL_REGISTRY` and
  asserts every `inputSchema.additionalProperties === false`.
- **Positive regression:** `repair_machine {machineId, condtionGain}` is rejected with an
  `unsupportedArgs`/additional-property issue.
- **Negative regression:** the correctly spelled call still validates and the tool still
  works.

## F-2 (Low) - 34 engine `*_CODE` constants are outside the registered tool result-code union

- **Evidence class:** runtime-probed static scan + source-verified.
- **Where:** `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` versus exported
  `*_CODE` constants under `src/farmbench/engine` (e.g. `NON_BUSHEL_LOT` from
  `market-sale-paths.ts`, `CROP_QUALITY_REFUSED`, `COOLER_FULL`/`COOLING_REQUIRED` from
  `infrastructure-assets.ts`, `FLOWER_BUNCH_ONLY` from `perennial-blocks.ts`,
  `TRUCK_ALREADY_BOUND` from `scheduler/capacity.ts`, `INSURANCE_CLAIM_DENIED`,
  `MACHINE_FIRE`, `STORAGE_*`, `WATER_RIGHT_EXPIRED`, ...).
- **What:** `requireToolResultCode` throws on an unregistered code and the dispatcher turns
  that into `HARNESS_ERROR`. Many of the 34 are notice/alert codes carried in `data` (safe);
  the scan cannot prove all of them are data-only.
- **Why it matters:** a future wiring that returns one as a top-level `code` would turn a
  domain refusal into a harness fault. `NON_BUSHEL_LOT` and `CROP_QUALITY_REFUSED` already
  appear in structured refusal objects.
- **Fix:** register the constants that can be top-level codes (or wrap them as
  `data.reason` under `PRECONDITION_FAILED`), and add a static gate: for every exported
  `*_CODE` constant under `engine`, assert either `isKnownToolCode(code)` or an explicit
  `data-only` allowlist entry with a justification.
- **Positive regression:** a tool returning `NON_BUSHEL_LOT` yields `status: rejected`,
  not `HARNESS_ERROR`.
- **Negative regression:** a truly unknown literal still yields `HARNESS_ERROR`.

## F-3 (Low) - The three-strike lock does not count schema-validation failures

- **Evidence class:** runtime-probed + source-verified.
- **Where:** `src/farmbench/runner/dispatcher.ts` - validation rejection returns at line
  1379; the failure counter and lock are updated only at lines 1699-1707 (lock check at
  1328).
- **What:** five identical malformed `order_input` calls all return `VALIDATION_ERROR`
  and `session.failureCounts` stays empty. Identical handler-level failures do lock
  (runtime: `NOT_FOUND, NOT_FOUND, LIMIT_REACHED, LIMIT_REACHED`).
- **Why it matters:** `lat.md/tools.md#Dispatcher sessions` describes a three-strike lock
  on "identical failing calls" without qualifying the failure class; a client can repeat a
  malformed call indefinitely (each still consumes a round).
- **Fix:** either increment the same failure counter on the early validation return, or
  state in the docs that the lock covers post-validation failures only.
- **Positive regression:** the fourth identical schema-invalid call returns
  `LIMIT_REACHED` (if the lock is intended to cover it).
- **Negative regression:** one malformed call followed by a valid call is unaffected.

## F-4 (Info) - String arguments have no per-argument length bound

- **Evidence class:** runtime-probed.
- **Where:** generated schemas from `input-schema-fallbacks.ts#toolArgSchema` and many
  hand-written schemas.
- **What:** `validateToolArgs` accepted a 70,000-character string on 168 tools. Through
  the dispatcher the 64 KiB `MAX_ARGS_BYTES` cap still rejects that payload
  (`PAYLOAD_TOO_LARGE`), and a 1,000-character id reached `get_storage_status` and returned
  `OK` (it simply matched no lot).
- **Why it matters:** low - the payload cap is a real bound and handlers resolve ids
  against state. But a long string can waste handler work and bloat transcripts.
- **Fix:** add `maxLength` to id-like properties, or document `MAX_ARGS_BYTES` as the
  intended bound.

## F-5 (Info) - Raw `TypeError`/`RangeError` from a handler classify as harness faults

- **Evidence class:** runtime-probed.
- **Where:** `tool-codes.ts#classifyToolError`.
- **What:** a raw `RangeError`/`TypeError` -> `HARNESS_ERROR` with `harness: true`. This
  matches the dispatcher contract (guards return structured rejections; unexpected throws
  are faults) but conflicts with the `error-model.md` taxonomy sentence that presents
  those throw kinds as agent-side.
- **Fix:** none required in code; clarify the doc. Handler authors should keep returning
  `{ok:false, code}` rather than throwing.

## F-6 (Info) - Duplicate JSON keys resolve before dispatch

- **Evidence class:** source-verified.
- **What:** `JSON.parse` keeps the last duplicate key; the dispatcher never sees duplicates,
  so `{"acres":1,"acres":999999}` is 999999. This is standard JSON behavior.
- **Fix:** document it, or use a duplicate-detecting parser at the provider boundary if
  strictness is desired.

## F-7 (Info) - Schema-rejection failure data omits reason/message/harness

- **Evidence class:** runtime-probed.
- **Where:** `src/farmbench/runner/dispatcher.ts#ToolFailureData` (all fields optional) and
  the validation rejection at lines 1364-1377.
- **What:** a schema rejection carries `tool` and `issues[]` only. `lat.md/public-api.md`
  lists reason, message, tool, issues and harness flags together; they are optional, so
  this is a doc-reading nuance, not a contract breach.
- **Fix:** none; or add a stable `reason: 'SCHEMA_VALIDATION'` for uniformity.

## Checks that held

- 517 registry tools, unique names, 524 provider-visible names; no tool reduced to
  `['action']`; no permissive schema.
- Alias mirroring without deletion, camelCase precedence, mistyped-value replacement,
  `lot_id`/`quantity` special mappings (590 aliases).
- Wrong types and unknown enums rejected on every tool; 10k arrays rejected; no crash.
- Required alternatives produce named paths; phase gating agrees with `toolsForPhase`.
- Dry-run restricted to 11 domains and refused on `observe`.
- Envelopes narrow correctly; failed calls are atomic and leave the session usable.
- Three-strike lock and `lockedUntilPhase` work for handler-level failures.
- Every code literal emitted under `tools/**` is registered.
