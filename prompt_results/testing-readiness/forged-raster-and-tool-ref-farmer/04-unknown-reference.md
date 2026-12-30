# Unknown reference

## Scope

`validateRegisteredToolReference` must catch `UNKNOWN_TOOL` exactly once names
are installed.

## Documentation intent

- `lat.md/scoring.md#Schema, observation and NAV` — the validator checks
  notice, deadline, opportunity and alert tool references against
  provider-visible registry names, parses an embedded `action:` suffix,
  returns `EMPTY_REFERENCE` or `UNKNOWN_TOOL`, and passes references through
  before the registry is installed.
- `lat.md/error-model.md#Validation boundaries` — boundary failures become
  explicit rejections, never partial state.

## Source verification

- `src/farmbench/engine/enabling-tool-integrity.ts#validateToolReference`
  returns `{ok:false, reason:'EMPTY_REFERENCE'}` for empty input and
  `{ok:false, reason:'UNKNOWN_TOOL'}` when `toolSource.has(tool)` is false.
- `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`
  is lenient until `installRegisteredToolNames` runs; the strict wrapper
  `validateRegisteredToolReferenceStrict` fails closed.
- `src/farmbench/tools/registry.ts:1011` installs the 533 provider-visible
  names at module construction and `assertRegisteredToolsInstalled` guards
  session boot (`src/farmbench/runner/dispatcher.ts:422`).

## Runtime observation

- Before the registry module is imported:
  `validateRegisteredToolReference('totally_unknown_tool')` → `{ok:true}`
  (pass-through), and an empty string also returns `{ok:true}`.
- After registry import (533 names):
  - `'totally_unknown_tool'` → `{ok:false, reason:'UNKNOWN_TOOL'}`
  - `'   '` → `{ok:false, reason:'EMPTY_REFERENCE'}`
  - `'get_grid_status'` → `{ok:true}`
  - `'get_grid_status action:this_is_bogus'` → `{ok:true}` — the embedded
    `action:` suffix is parsed but never validated against the tool's actions.
- **Gap:** a state-injected notice
  `{code:'INJECTED_TEST', enablingTool:'totally_unknown_tool'}` is published
  verbatim by `get_observation`. `noticeEnablingTool`
  (`src/farmbench/engine/observe-alerts.ts:5932`) does not validate a
  `source.enablingTool`; `src/farmbench/engine/observe-views.ts:7749` reads
  `noticeEnablingTool(notice).enablingTool` without wrapping in
  `finalizeAlert`. `get_notices` filters it, but `get_observation` does not.
- An alert that reaches `finalizeAlert`
  (`src/farmbench/engine/observe-alerts.ts:6020`) is correctly stripped of an
  unknown `enablingTool`.

## Status

- Evidence class: `runtime-probed`, `source-verified`
- Outcome: **Pass for the validator itself, Fail for one observation path** —
  `validateRegisteredToolReference` catches `UNKNOWN_TOOL` once names are
  installed, but an unvalidated state reference escapes through
  `get_observation`.
- Gaps recorded as F-40-3 (state-published enablingTool) and F-40-7 (embedded
  action suffix / empty reference before install).
