# Stage 2 — Filing

**Intended behavior.** `file_log_entry` should append a bounded, dated, identity-stable entry with actor, action, target, and note; it is the agent-filed evidence that inspections sample. Design intent is in `lat.md/compliance-trade.md#Records and logbooks` and the schema/argument contract in `lat.md/tool-domains.md#Tool domains#Schema fallbacks`.

## What works now

- `file_log_entry` (`src/farmbench/tools/registry/records.ts:20`) is registered in all interactive phases (`M/A/E`) and calls `fileOperationsLog` (`src/farmbench/engine/operations-log.ts:76`). A seed-1 probe with `{action:'plant', actor:'owner', targetId:'F-001', note:'seed-1 test'}` returned `OK` with entry `{id:'LOG-0-1-1', yearIndex:0, day:1, phase:'afternoon', actor:'owner', action:'plant', targetId:'F-001', note:'seed-1 test', filedByAgent:true}`, and `get_records_status` immediately listed it.
- Argument normalization is real: the tool accepts `targetId`, `target_id`, or `fieldId` (`src/farmbench/tools/registry/records.ts:29-34`), defaults an empty actor to `'owner'` (`src/farmbench/engine/operations-log.ts:98`), truncates notes to 200 characters (`:101`), and rejects an empty or >64-character action with `VALIDATION_ERROR` (`:80-82`).
- Entry identity is deduplicated within a day: ids are `LOG-<year>-<day>-<suffix>` with a collision loop (`src/farmbench/engine/operations-log.ts:86-92`). A second filing on the same day produced `LOG-0-2-2` in the gap-closure probe.
- Bounded retention is verified: 130 engine-level filings left exactly `MAX_OPERATIONS_LOG_ENTRIES = 120` entries, first `LOG-0-1-11`, last `LOG-0-1-130` (`:13`, `appendOperationsLogEntry` at `:54-64`).
- The invariant `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts:1372`) checks array bound, unique ids, day/year ranges, action and note lengths, and `filedByAgent` on every validated tick and snapshot read.
- The provider-facing schema actually exposes `actor`, `action`, `targetId`, `target_id`, and `note` for this tool (`src/farmbench/tools/input-schema-fallbacks.json`, `TOOL_ARG_KEYS_BY_NAME['file_log_entry']`), so a native tool caller can send real arguments rather than only `action`.

## What is broken or missing now

- **Entry identity is not bound to the work it evidences.** An `OperationsLogEntryState` carries only `id`, clock fields, `actor`, `action`, `targetId`, `note`, and `filedByAgent` (`src/farmbench/engine/operations-log.ts:26-36`); there is no `workOrderId` and no required relationship between entry date and the completed work. This is exploited by the gap matcher described in stage 3: one `plant`/`F-001` entry closes every present and future plant order on that field.
- Filing has no fee, labour cost, or time cost, and no positive settlement effect. The only money path is indirect (avoiding a verification finding or a late-filing penalty); see stage 7.
- `filedByAgent` is set only by `fileOperationsLog` (`:102`) and only by `executeCommand` as `false` (`src/farmbench/engine/commands.ts:72-80`); there is no third "auto-recorded by work-order completion" producer, so an agent cannot distinguish a machine-generated record from a manually filed one — because neither is generated (RL-1).
- `actor` is a free string with no validation against `W-owner` or an employed worker id; the tool will happily store `actor: 'anyone'`.

## Exact fixes

1. Add `workOrderId?: string` and `source: 'agent' | 'command' | 'work_order'` to `OperationsLogEntryState` (`src/farmbench/engine/operations-log.ts:26`) and thread it through `FileLogInput` (`:46`) and `fileOperationsLog` (`:76`). Keep `filedByAgent` as the evidence flag but derive it from `source`.
2. Validate `actor` against the owner id (`W-owner`) and employed worker ids from `state.labour`, returning `VALIDATION_ERROR` otherwise; keep a safe default of `'owner'`.
3. Extend `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts:1372`) to check that a `workOrderId`, when present, is a safe non-empty string and that `source` is one of the three literals.
