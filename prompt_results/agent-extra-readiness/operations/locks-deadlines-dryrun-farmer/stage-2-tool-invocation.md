# Stage 2 - Tool invocation

`src/farmbench/runner/dispatcher.ts#invokeTool` (`dispatcher.ts:924`).

## Live callers

Provider rounds (`src/farmbench/providers/session.ts:1166`, `:1183`), play (`runner/play.ts:247`, `:260`, `:281`, `:288`), delegation (`runner/delegation.ts:302`), scripted drivers (`runner/scripted.ts:274`, `dispatcher-scripted.ts:87`), personas (`runner/personas.ts:778`), lifecycle drivers (`runner/lifecycle-drivers.ts:1386`), replay CLI (`cli/commands/replay.ts:246`) and validity probes (`validity/engine-exploits.ts:74`). Not a dead surface.

## Blocked / locked result codes (verified)

- Unknown tool: `UNKNOWN_TOOL`, escalating to `LIMIT_REACHED` on the third identical call (`dispatcher.ts:1071-1089`).
- Three-strike lock: `LIMIT_REACHED` with `reason: 'third identical failing call locked for this phase'` (`dispatcher.ts:1250-1266`).
- Phase gate: `PHASE_NOT_ALLOWED` / `NO_CREW` (`dispatcher.ts:1229-1247`).
- Round budget: `ROUND_BUDGET_EXHAUSTED` (`dispatcher.ts:1017-1030`).
- Horizon: `LIMIT_REACHED` with `horizonEndAbsoluteDay` and `enablingTool` (`dispatcher.ts:1334-1346`, `:1384-1396`).
- Bankruptcy and terminated-call gates run before handlers (`isTerminatedCallBlocked`, `runner/invoke-guards.ts:18`).

Codes are registered in `src/farmbench/tools/tool-codes.ts` and mapped to statuses by `src/farmbench/tools/registry-types.ts#toolStatusForCode`, matching `lat.md/error-model.md#Tool result codes`.

## What works

Rejections are structured envelopes with an enabling tool where one applies, never thrown errors, so a blocked call is retriable within the round budget.

## What is missing

- Boundary rejections (validation, phase gate, budget) return before the failure counter at `dispatcher.ts:1612-1617`, so only handler failures and unknown tools feed the three-strike lock - finding F3.
