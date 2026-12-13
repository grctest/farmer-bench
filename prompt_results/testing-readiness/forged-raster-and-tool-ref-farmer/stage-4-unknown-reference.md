# Stage 4 - Unknown reference

Authority path: `installRegisteredToolNames` -> `validateRegisteredToolReference`
-> `noticeEnablingTool`.

Design intent: [[lat.md/error-model.md#Validation boundaries]] and
[[lat.md/tools.md#Tool contracts and perception]] - a bad reference resolves to
`EMPTY_REFERENCE` or `UNKNOWN_TOOL`, and session paths fail closed.

## Source verification

- [[src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames]]
  (enabling-tool-integrity.ts:100-104) stores one module-level name set; the
  registry installs provider-visible names at construction
  (tools/registry.ts:873-875) and the dispatcher asserts installation at
  session boot (runner/dispatcher.ts:395).
- [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference]]
  (enabling-tool-integrity.ts:158-171) passes every reference through
  unchanged while the set is undefined, otherwise delegates to
  [[src/farmbench/engine/enabling-tool-integrity.ts#validateToolReference]]
  (:58-85), which returns `EMPTY_REFERENCE` for a blank tool and
  `UNKNOWN_TOOL` when the name is absent.
- [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]]
  (:139-146) fails closed via `assertRegisteredToolsInstalled` (:122-131).
- [[src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference]]
  (:32-43) splits `tool action: <value>`; the action is carried but not checked
  against the tool's advertised actions.

## State effect (source-derived)

Once the registry is installed, an unknown tool name resolves to
`UNKNOWN_TOOL` and a notice hint carrying it is dropped by
`noticeEnablingTool`. Before install, bare fixtures keep the legacy pass-through
so observation output stays comparable.

## Findings (Low)

- The embedded `action` is never validated, so `manage_bees action: nonsense`
  is "ok" even though dispatch would reject it. The doc says the helper
  validates `tool + optional action`.
- The pre-install pass-through also accepts an empty tool string
  (`isRegisteredToolReference('')` is true before install, false after),
  although `EMPTY_REFERENCE` is computable without a registry.

## Verdict

Effective. Runtime not re-probed.
