# Stage 1 - Tool exposure

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none (operator constraint: no tests or season runs).
**Contracts:** `lat.md/tool-plumbing.md` (clock group), `lat.md/simulation.md#Sleep and multi-day advance`, `lat.md/runner-internals.md#Phase control and reflection`.

## What works

- `end_phase` is registered by `src/farmbench/tools/registry/clock.ts#clockToolEntries` (order 78, `phase: '*'`) beside `end_day` (79) and `reflect` (80). `src/farmbench/tools/registry.ts` spreads `clockToolEntries` into `orderedTools`, so it is part of `TOOL_REGISTRY`.
- `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` treats `phase: '*'` as available in every phase, so the tool is callable in morning, afternoon, evening and night. In a reflection window `src/farmbench/runner/dispatcher.ts#availableToolsForSession` filters it out (only memory tools, `end_day`, `reflect` and read-only tools survive), which matches the prompt line "Reflection blocks end_phase".
- The provider-facing surface is generated because the clock tool has no hand-written `inputSchema`: `src/farmbench/tools/registry.ts#fallbackInputSchema` reads `fallbackArgKeysFor('end_phase')`. The committed table `src/farmbench/tools/input-schema-fallbacks.json` contains `wake_in_days`, `wakeInDays`, `interrupt` and `reflect` for `end_phase`, and `mutationToolArgKeys` keeps them because the description names all three concepts.
- Dispatch is live: `src/farmbench/runner/dispatcher.ts#invokeToolCore` finds the tool, applies guards, calls the pure `end_phase` handler (which validates and returns a preview), and then - for `wake_in_days > 1` - routes to `parseSleepRequest` and `advanceSleepDays` (dispatcher.ts 1651-1680).
- The handler accepts both `wake_in_days` and `wakeInDays` (clock.ts 36-50), matching `parseSleepRequest`, and rejects out-of-range values before any clock movement.
- The sleep surface is visible to the agent in the tool description: "wake_in_days=1-30 requests a multi-day sleep (engine simulates skipped days); interrupt=critical|none controls early wake."

## What is broken or missing

- **F11 - `wake_in_days: 1` is advertised as a sleep but is not one.** The handler accepts 1 (clock.ts 38-50) and even returns a `sleep` preview with `days: 1` and `wouldWakeNow: false` (clock.ts 71-98), but `parseSleepRequest` returns `null` for `<= 1` (phase-controller.ts 44-52), so the dispatcher performs an ordinary single-phase advance. The agent sees a sleep record that did not sleep.
- **F16 - The description promises a "2-round quiet-day floor preserved" that does not exist.** A search of the source for quiet-day round logic finds only `quietDayHint`; `PHASE_WINDOWS` gives every interactive phase a flat 10 rounds (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`), and no code raises or floors rounds on a quiet day.
- Minor schema looseness (not separately numbered): the generated schema types `wake_in_days` only as a generic number through the `_days` suffix heuristic (`toolArgSchema`), while `interrupt` and `reflect` fall through to `{ not: { type: 'null' } }`. The handler is the real validator, so this is a defense-in-depth gap rather than a live failure.
- Alias asymmetry: the provider-facing schema canonicalizes to `wake_in_days` (camel `wakeInDays` is dropped by `canonicalArgKeys`), while the dispatcher validation schema still accepts both spellings through `VALIDATION_ARG_KEYS`. A model that emits `wakeInDays` against the exported schema would be rejected by a strict provider, even though the dispatcher would accept it.

## Fixes

- Reject `wake_in_days: 1` (or document that it is a plain phase advance and omit the sleep preview).
- Either implement a quiet-day round floor or delete the claim from the `end_phase` description.
- Give `interrupt` a closed enum and `reflect` a boolean type in the generated schema (add both to `TYPED_TOOL_ARGS`/`BOOLEAN_TOOL_ARGS` in `input-schema-fallbacks.ts`).
- Export both spellings, or drop `wakeInDays` from the fallback table so the schema and the parser agree.
