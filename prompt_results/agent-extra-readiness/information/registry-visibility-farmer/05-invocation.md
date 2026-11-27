# Stage 5 — Invocation

## Question

Does a listed info tool reach `invokeTool` and return a real `ok` envelope, and does any listed tool return a phase-lock rejection instead?

## Intended contract (docs)

`lat.md/public-api.md#Tool envelopes:15-17` states public tool responses are discriminated unions on `ok`, with `ToolFailureData` on the failed branch. `lat.md/tools.md#Dispatcher sessions:17` says `invokeTool` enforces round budgets, gates, validation and idempotency. `lat.md/error-model.md#Tool result codes:17` says `toolStatusForCode` maps a code to `ok`/`queued`/`partial`/`rejected`/`error`.

## What works

- `get_info_network` returns `ok:true`, `status:'ok'`, `code:'OK'` in all four phases, with a rich data payload (`rumours`, `knowledgeFlags`, `sensors`, `subscriptions`, `scouting`, `stripTrials`, `marketingPlan`, `forecastSubmissions`, `catalogue`).
- `scout_field_visit` returns `ok:true`, `status:'ok'`, `code:'OK'` in morning/afternoon/evening and performs real settlement: cash 10,000,000 → 9,997,500 and one field scouting record (probe).
- The envelope is the documented discriminated union: keys `[ok, status, code, data, stateHash, navCents, roundsUsed, roundsLeft, phaseClosing, availableTools]` (`dispatcher.ts#envelope:587-620`). Failures use `code: PHASE_NOT_ALLOWED`, `status: 'rejected'`.

## What is broken or missing for an AI agent

- **`scout_field_visit` is rejected at night while being listed as callable.** `invokeToolCore` (`src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022`) rejects any non-read-only, non-`get_` tool at night with `PHASE_NOT_ALLOWED` and reason `night is non-interactive; commit actions before end_phase`. The very same envelope carries `availableTools` containing `scout_field_visit` (`:618`), so the response simultaneously advertises the tool and reports it unusable. This is the clearest advertised-but-uncallable seam in the audit.
- **The night failure carries no `lockedUntilPhase` hint.** Unlike a 3-strike lock (`:942-950`, `:1132-1139`), the night rejection data is only `{tool, phase, reason}`. The prompt guidance for reads says phase-lock rejections report `lockedUntilPhase` so the agent knows a lock clears next phase (`lat.md/tools.md#Observations:25`); the night phase-lock is a different code path that omits it.
- **Reflection is internally consistent.** `availableToolsForSession` (`dispatcher.ts:485-497`) filters out `scout_field_visit` in reflection; invocation there returns `PHASE_NOT_ALLOWED` and the envelope's `availableTools` excludes it. `get_info_network` stays listed and `ok` in reflection. No defect here.

## Fix

1. Make night callability and discovery agree (Stage 2 fix): filter non-interactive-phase mutations from `availableToolsForState`/`availableTools`, or narrow `scout_field_visit`'s declared phases.
2. Add `lockedUntilPhase: 'next phase'` (or an explicit `enablingPhase: 'morning'`) to the night `PHASE_NOT_ALLOWED` rejection in `invokeToolCore` so the agent has a recovery path, matching the 3-strike lock payload.
3. Add a dispatcher parity test that every tool in `invokeTool`'s `availableTools` field for a phase can be called without a `PHASE_NOT_ALLOWED` code in that phase.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:881-1220` (night guard `:1001-1022`, gating check `:1098-1127`, envelope `:587-620`), `#invokeTool:803`; `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497`; `src/farmbench/tools/tool-codes.ts#toolStatusForCode` (via `registry-types.ts`); `--seed 1` probes `probes/out-visibility.json` field `invocations`, `probes/out-envelopes.json` fields `night.scout`, `morningAfterNight.scout`, `reflection.scout`.
