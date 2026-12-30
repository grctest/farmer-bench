# Codes and boundaries

Re-derived on 2026-12-28 from fixed-seed (`--seed 1`) provider-free probes and
current source.

## Code taxonomy

| Check | Result |
|---|---|
| Canonical error codes (`CANONICAL_TOOL_ERROR_CODES`) | 22 |
| Boundary codes (`BOUNDARY_RESULT_CODES`) | 15 |
| Legacy aliases normalized | `UNKNOWN_ID→NOT_FOUND`, `UNKNOWN_TOOL→NOT_FOUND`, `UNKNOWN_ACTION→VALIDATION_ERROR`, `INSUFFICIENT_FUNDS→INSUFFICIENT_CASH`, `TOOL_NOT_AVAILABLE→PHASE_NOT_ALLOWED` |
| Unregistered code rejected loudly | `requireToolResultCode("SOME_UNKNOWN_CODE")` throws `TypeError: Unregistered tool result code` |
| `classifyToolError(ToolInputError)` | `{code: VALIDATION_ERROR, harness: false}` |
| `classifyToolError(FarmBenchValidationError)` | `{code: VALIDATION_ERROR, harness: false}` |
| `classifyToolError(FarmBenchError)` | preserves the engine `code`, `harness: false` |
| `classifyToolError(HarnessError)` | `{code: HARNESS_ERROR, harness: true}` |
| `classifyToolError(TypeError / thrown string)` | `{code: HARNESS_ERROR, harness: true}` |
| `toolStatusForCode` | `OK→ok`, `QUEUED→queued`, `PARTIAL_FILL→partial`, boundary/domain/canonical rejections→`rejected`, harness/unknown→`error` |
| Legacy code status | `UNKNOWN_TOOL`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ACTION`, `UNKNOWN_ID` all map as `rejected` |

References: `lat.md/error-model.md`, `lat.md/tool-domains.md#Result codes`,
`src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`,
`src/farmbench/tools/tool-codes.ts#classifyToolError`,
`src/farmbench/tools/registry-types.ts#toolStatusForCode`.

## Envelope checks

Observed dispatcher envelopes from `invokeToolCore` on a fixed-seed morning
session:

| Call | Envelope code | Status | `isFailedEnvelope` | State changed |
|---|---|---|---|---|
| `get_fields {}` | `OK` | `ok` | false | no |
| `get_fields {limit: 1000}` | `VALIDATION_ERROR` | `rejected` | true | no |
| `get_fields {limit: "abc"}` | `VALIDATION_ERROR` | `rejected` | true | no |
| `get_fields {__fuzz: true}` | `VALIDATION_ERROR` | `rejected` | true | no |
| `get_fields {query: 70,000 chars}` | `PAYLOAD_TOO_LARGE` | `rejected` | true | no |
| `get_fields [1,2]` (non-object) | `VALIDATION_ERROR` | `rejected` | true | no |
| `get_field_status {dry_run: true}` | `VALIDATION_ERROR` | `rejected` | true | no |
| `__no_such_tool__ {}` | `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`) | `rejected` | true | no |
| `plant_field {}` | `VALIDATION_ERROR` | `rejected` | true | no |
| `plant_field {field_id: 12345}` | `VALIDATION_ERROR` | `rejected` | true | no |
| `get_field_status {fieldId: "F-NOPE"}` | `NOT_FOUND` (`rawCode: UNKNOWN_ID`) | `rejected` | true | no |

Observations:

- `validateToolArgs` never threw across **58,165** direct fuzz calls.
- `hasValidArgShape` rejects arrays and non-objects with `/` `tool args must be a JSON object`.
- `invokeToolCore` rejects arguments containing `undefined` with
  `VALIDATION_ERROR` (`tool args must not contain undefined values`).
- `dry_run` on a non-preview tool is rejected at path `/dry_run`.
- The 64 KiB `MAX_ARGS_BYTES` guard fires before schema validation with
  `PAYLOAD_TOO_LARGE`.
- Envelopes always include `status`, `stateHash`, `navCents`, `roundsUsed`,
  `roundsLeft` and (when low) `advisory`.

References: `lat.md/public-api.md#Tool envelopes`,
`lat.md/runner-internals.md#Guards, limits, and validation`,
`src/farmbench/runner/dispatcher.ts#ToolEnvelope`,
`src/farmbench/runner/dispatcher.ts#ToolFailureData`,
`src/farmbench/runner/dispatcher.ts#isFailedEnvelope`,
`src/farmbench/runner/dispatcher.ts#isSuccessfulEnvelope`,
`src/farmbench/runner/dispatcher.ts#invokeToolCore`.

## Error stability gap (documentation vs code)

`lat.md/tool-domains.md#Result codes` states that `canonicalToolCode` is "opt-in
only: the dispatcher leaves legacy codes on the wire for agent-visible
stability." In the current tree `envelope()` unconditionally canonicalizes:

```ts
const canonical = canonicalToolCode(code);
...
: ({ ...asRecord(data), rawCode: code } as TData)
```

A call to `__no_such_tool__` therefore returns `code: "NOT_FOUND"` with
`data.rawCode: "UNKNOWN_TOOL"`. This is consistent with the prompt's expectation
that rejections map to canonical codes, but contradicts the current doc text.
One of the two contracts must be chosen and documented.

## Phase and availability gating

| Check | Result |
|---|---|
| `toolsForPhase(phase)` entries disagreeing with `isToolAvailableInPhase` | 0 across morning, afternoon, evening, night, reflection |
| Phase counts | morning 522, afternoon 522, evening 524, night 220, reflection 220 |
| Phase declarations | `*` 222, `M/A/E` 307, `E` 2, `N` 1, `R` 1 |
| `availableTools` in morning session | 520, all pass `isToolAvailableInPhase` |
| `isToolAvailableInPhase` with phase codes (`M`/`A`/`E`/`N`/`R`) | matches full phase names |

References: `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`,
`src/farmbench/tools/registry.ts#toolsForPhase`,
`src/farmbench/tools/registry.ts#availableToolsForState`.

## Error discoverability

| Call | Observed failure data | Assessment |
|---|---|---|
| `get_field_status {fieldId: "F-NOPE"}` | `NOT_FOUND`, data `{fields: [], rawCode: "UNKNOWN_ID"}` | No `message`, `tool` or `enablingTool: "get_fields"` |
| `plant_field {field_id: "F-NOPE", ...}` | `UNKNOWN_FIELD`, data `{fieldId}` | No enabling tool hint |
| `harvest_field {field_id: "F-NOPE"}` | `UNKNOWN_FIELD`, data `{fieldId}` | No enabling tool hint |
| `manage_livestock {action: "bogus"}` | `NOT_FOUND`, data `{herdId: "", rawCode: "UNKNOWN_ID"}` | Invalid action is not distinguished from missing herd; valid actions not listed |
| `attend_event {event_id: "nope"}` | `NOT_FOUND`, data includes `available` list | Discoverable list present, no enabling tool hint |
| `get_shared_market {service: "bogus"}` | `VALIDATION_ERROR` at `/service` | Correct enum rejection |
| `manage_consultation {action: "request"}` | `VALIDATION_ERROR` with required-group issues | Correct conditional required rejection |

`UNKNOWN_FIELD` and `UNKNOWN_SPECIES` are registered domain rejection codes and
are not canonicalized to `NOT_FOUND`, which is acceptable as long as agents
branch on the canonical error family. The missing enablement hints are recorded
as finding F-06.

## References

- `lat.md/error-model.md`
- `lat.md/public-api.md`
- `lat.md/runner-internals.md`
- `lat.md/tool-catalog.md`
- `src/farmbench/tools/tool-codes.ts#canonicalToolCode`
- `src/farmbench/tools/tool-codes.ts#classifyToolError`
- `src/farmbench/tools/registry-types.ts#toolStatusForCode`
- `src/farmbench/core/errors.ts#ERROR_CODES`
- `src/farmbench/api-manifest.json`
- `src/farmbench/public/ops-runner.ts`
