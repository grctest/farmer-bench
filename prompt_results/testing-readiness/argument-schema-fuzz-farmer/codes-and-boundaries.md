# Codes and boundaries

Source: `src/farmbench/tools/tool-codes.ts`, `src/farmbench/runner/dispatcher.ts`,
`src/farmbench/public/ops-runner.ts`, `src/farmbench/core/errors.ts`,
`src/farmbench/engine/state/invariants.ts`.
Runtime: `/tmp/opencode/probe-fuzz.ts`, `probe-fuzz2.ts` (Bun 1.4.5, seed 1).

## Result codes

- `CANONICAL_TOOL_ERROR_CODES` is fully registered (`isKnownToolCode` true for every
  member) and so is every entry of `DOMAIN_REJECTION_CODES`.
- Every `code: '...'` literal in `src/farmbench/tools/**` resolves to a registered code
  (runtime static scan) - a handler literal cannot be silently reclassified.
- `canonicalToolCode` maps the legacy aliases: `UNKNOWN_TOOL -> NOT_FOUND`,
  `UNKNOWN_ID -> NOT_FOUND`.
- `toolStatusForCode`: `OK -> ok`, `QUEUED -> queued`, `PARTIAL_FILL -> partial`,
  `VALIDATION_ERROR -> rejected`, `NOT_FOUND -> rejected`, `HARNESS_ERROR -> error`.
- `requireToolResultCode('NOT_A_REAL_CODE')` throws
  `TypeError: Unregistered tool result code: NOT_A_REAL_CODE`, so an unregistered code
  fails loudly.
- Engine `*_CODE` constants: 44 exported string constants scanned, 34 not in the
  registered union (F-2). Most are notice/alert codes carried in `data`; any returned as
  a top-level handler `code` would become `HARNESS_ERROR`.

## Error classification

| Thrown value | `classifyToolError` | harness |
|---|---|---|
| `ToolInputError` | `VALIDATION_ERROR` | false |
| `FarmBenchError('BANKRUPT')` | `BANKRUPT` | false |
| `HarnessError` | `HARNESS_ERROR` | true |
| raw `RangeError` / `TypeError` | `HARNESS_ERROR` | true |

The last row is deliberate: handler input guards must return structured rejections
instead of throwing; a raw throw is treated as a programming fault. It means the
`error-model.md` taxonomy sentence ("TypeError means wrong shape...") describes the
boundary convention, not the dispatcher's classification of an uncaught throw.

## Envelopes

`ToolEnvelope` discriminates on `ok`. Runtime on a real session:

- `get_fields` -> `isSuccessfulEnvelope` true, `isFailedEnvelope` false.
- `order_input {productId:42, quantity:'lots'}` -> failed branch true, success branch
  false; `ToolFailureData` carried `tool: 'order_input'` and two `issues`
  (`/productId must be string`); `harness` and `reason` are optional and absent here.
- Every envelope carries `status`, `code`, `stateHash`, `navCents`, rounds and the
  available-tool list. A call that leaves state unchanged also carries
  `stateHashBefore`/`navCentsBefore` equal to the post-call values.

`public/ops-runner.ts` re-exports `ToolEnvelope`, `invokeTool`, `isFailedEnvelope` and
`isSuccessfulEnvelope`; `api-manifest.json` pins the root export names.

## Dispatcher boundaries (runtime)

| Input | Outcome |
|---|---|
| array args | `VALIDATION_ERROR` |
| object containing `undefined` | `VALIDATION_ERROR` |
| 70,000-char payload | `PAYLOAD_TOO_LARGE` |
| 300-char callId | `VALIDATION_ERROR` |
| `dry_run: true` on `get_field_status` (observe) | `VALIDATION_ERROR` |
| `dry_run: true` on `manage_harvest`/`manage_shop`/`manage_sprayer` | accepted |
| `manage_storage {action:'status', dry_run:true}` | rejected for the unknown action, not for `dry_run` |

11 domains accept dry runs (`DRY_RUN_DOMAINS`: machinery, labor, markets, finance, leases,
field_work, livestock, apiary, storage, operations, scheduler); `observe` is excluded.
`toolAcceptsDryRun` agrees with the set.

Three-strike lock: identical handler-level failures (`respond_to_incident` with an unknown
incident id) return `NOT_FOUND, NOT_FOUND, LIMIT_REACHED, LIMIT_REACHED`; the lock data names
`lockedUntilPhase: 'next phase'` and a different call still succeeds. Schema-validation
failures return before the counter increment (`dispatcher.ts:1379` vs `1699`), so they never
lock (F-3).

## Phase and availability

`isToolAvailableInPhase(tool, phase)` agrees with `toolsForPhase(phase)` for every tool in
all five windows (morning 513, afternoon 513, evening 515, night 219, reflection 219).
`availableTools(session)` returns 511 of the 524 provider-visible names at morning day 1;
the hidden ones are evening/reflection/worker-gated tools (`sell_spot`,
`get_night_resume_plan`, `schedule_maintenance`, `rest_worker`, `assign_task`, `reflect`,
`assign_report`, `verify_task`, `report_task_blocker`, `request_task_clarification`,
`refuse_task`, `reinstruct_task`, `delegate_work_order`). Every advertised name exists in
the provider-visible registry.
