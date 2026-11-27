# Stage 6: Alerts — liquidity-manager-farmer

## Stage verdict

Partially functional (payable/deadline alerts live; truncation order source-verified, not runtime-tested)

## Scope

`buildObservation`, payable/deadline alerts, finance notices, credit denials and overdraft warnings to their next tool; truncation severity ordering.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | All observation reads plus warning-producing finance reads (`*`) | source-verified |
| Provider schema / fallback / aliases | Observation options include seed/rounds/transcript; `get_observation({mode:'delta'})` routed through the dispatcher | source-verified |
| Dispatcher validation | Dispatcher `observationModeFromArgs` and `withObservationRounds` bound the result; read-only reflection calls do not consume the exit budget | source-verified |
| Handler | `observe.ts#buildObservation`, `observe-views.ts`/`observe-alerts.ts` slice builders; `noticeEnablingTool` | source-verified |
| Engine mutation | Alerts are projections; no direct state mutation, but they name enabling tools that do mutate | source-verified |
| Scheduler / Night caller | Night notices are written by `statusNoticesNight` and distress/covenant nights; observations read persisted notices | source-verified |
| Persisted state / invariants | Notice ids deduplicated by `uniqueNoticeId`; `Observation.noticesDropped` and `actionableNotices` expose truncation | source-verified |
| Observation / alert | `buildObservation` publishes `cashFlow.critical`, alerts with `requires`/`enablingTool`, deadlines with `enablingTool`, and severity-first prompts | source-verified |
| Ledger / NAV / scoring | Alerts do not post cash themselves; downstream tool calls do, and are reconciled by ledger/NAV | source-verified |

## Positive path

An agent sees a high-severity `finance` alert when payables exceed cash, a credit-denial notice naming `record_credit_denial`/`government_direct`, and an overdraft-distress notice naming `borrow_operating_line` or `refinance_loan`.

## Negative / guard path

Reflection truncation keeps highest-severity alerts and reports dropped counts (per `buildDayPrompt`); a rejection such as `CREDIT_DENIED` preserves state and records the denial marker.

## Exact source citations

- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/observe-alerts.ts#noticeEnablingTool
- src/farmbench/engine/finance/compliance-night.ts#statusNoticesNight
- src/farmbench/providers/prompt.ts#buildDayPrompt

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
