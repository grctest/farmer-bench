# Stage 2 — Read survival

Question: do observation and read tools still return state during Night?

## What works

- **source-verified** `src/farmbench/tools/registry-types.ts#isReadOnlyTool` returns true when
  `tool.readOnly === true` or the name starts with `get_` (registry-types.ts:131-134).
- **source-verified** the Night gate in `runner/dispatcher.ts#invokeToolCore` exempts
  `rejectionRead = isReadOnlyTool(tool)` (dispatcher.ts:1250-1270), so a read-only tool is not
  refused by the night check and reaches its handler.
- **source-verified** `end_phase`, `end_day` and reflection-phase calls are also exempted.

## Gaps

- The earlier declared-phase gate `isToolAvailableInPhase(tool, phase)`
  (`registry-types.ts:152-163`) runs before the Night read exemption: a read tool whose
  `phase` declaration omits `N` is still refused at Night with `PHASE_NOT_ALLOWED`, even
  though it is read-only.

## Fix

- In `invokeToolCore`, for `isReadOnlyTool(tool)` treat an omitted Night declaration as allowed (or require every read-only tool to declare `'*'`/`N`), and add a registry test that every `get_*` tool declares Night.
