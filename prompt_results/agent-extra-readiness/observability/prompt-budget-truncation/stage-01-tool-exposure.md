# Stage 1 - Tool exposure

Are the observe and enabling tools registered, routed, and callable?

## Contract

`lat.md/providers.md#Session loop`: the provider day loop assembles a prompt per
round and dispatches tool calls. `lat.md/tools.md#Observations`: the observation
carries alerts, deadlines and enabling tools.

## What the source shows (verified)

- `get_observation` is registered through `observeToolEntries`
  (`src/farmbench/tools/registry/observe.ts:312-320`,
  `src/farmbench/tools/registry.ts:134`).
- `buildDayPrompt` is the assembler, called by `runProviderDay`
  (`src/farmbench/providers/session.ts:616-639`) and by the play parity report
  (`src/farmbench/runner/play.ts:319`).
- Enabling tools attached to alerts, deadlines and notices are validated
  against the live registry (`zoneAlertGuidance`,
  `src/farmbench/engine/zone-observability.ts:522-533`;
  `validateRegisteredToolReference`,
  `src/farmbench/engine/enabling-tool-integrity.ts:151-168`; names installed at
  `src/farmbench/tools/registry.ts:873`).
- The deterministic adapters the prompt names exist: `ScriptedProvider`
  (`src/farmbench/providers/scripted.ts:52-83`) and `MockProvider`
  (`src/farmbench/providers/mock.ts:14-42`).

## Verdict

**Exposed and routed.** No finding in this stage.
