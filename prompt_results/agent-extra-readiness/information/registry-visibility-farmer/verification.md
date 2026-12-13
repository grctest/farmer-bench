# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- `get_info_network`, `scout_field_visit` and `get_observation` are `phase: '*'` registry
  entries with real handlers (`tools/registry/observe.ts:315-345`, `1516-1531`;
  `tools/registry/info-economy.ts:591-...`).
- `availableToolsForState` (`tools/registry.ts:955-978`) and the dispatcher admission set
  (`runner/dispatcher.ts:523-540`, `1220-1248`) are the same set for registered tools.
- `visibleToolNames` (`providers/prompt.ts:324-368`) and `providerToolsForSession`
  (`providers/prompt.ts:1062-1081`) both derive from `availableTools(session)`
  (`runner/dispatcher.ts:1632-1659`).
- `exportToolSchemas` includes seven alias names absent from `TOOL_REGISTRY`
  (`tools/registry.ts:1052-1068`; `input-schema-fallbacks.ts:16-23`;
  `registry/consultation.ts:30-32`), while `providerVisibleTools` does not
  (`registry.ts:981-988`).
- `measureToolBoundary` requires exact set equality
  (`validity/capabilities.ts:283-296`), and `createProductionVerifiers` feeds it those two
  sets (`validity/production-verifiers.ts:107-130`).
- No registry entry sets `placeholder: true` or `agentSafe: false` (source scan).

## Not verified

- **Runtime behavior: not re-probed.** No dispatcher probe, phase walk, or model provider
  was run (batch rules forbid runtime probes and the full check chain). Statements about
  what is admitted or listed at a given phase are derived from the shared
  `availableTools(session)` code path, not from an executed session.
- The exact `security.pass: false` consequence was derived from the set comparison, not
  executed.
- No 365-day season was played.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
